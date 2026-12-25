import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { computed, nextTick, ref, watchEffect } from 'vue'
import { createSpotPriceStore, PRICE_REFRESH_MS } from '../../src/stores/spotPrices'
import { usePreferencesStore } from '../../src/stores/preferences'
import { PriceError } from '../../src/services/api/http'
import { fixtureDay, fixtureSnapshot, TEST_NOW } from '../fixtures/prices'
import type { SpotPriceInterval } from '../../src/domain/models/energy'

beforeEach(() => setActivePinia(createPinia()))
function setup(cached = false) {
  let time = TEST_NOW
  const provider = {
    name: 'test provider',
    getPrices: vi.fn(async (date: string, area: 'SE1' | 'SE2' | 'SE3' | 'SE4') =>
      fixtureDay(date, area),
    ),
  }
  const cache = {
    read: vi.fn().mockResolvedValue(cached ? fixtureSnapshot() : null),
    write: vi.fn().mockResolvedValue(undefined),
  }
  const store = createSpotPriceStore(provider, cache, () => time)()
  return {
    store,
    provider,
    cache,
    advance: (ms: number) => {
      time += ms
      store.tick()
    },
  }
}
describe('cache-first store and source states', () => {
  it('updates the UI when a day is first created before the asynchronous load', async () => {
    const { store } = setup()
    const state = computed(() => store.day(store.today))
    const visibleCount = ref(-1)
    const stop = watchEffect(() => {
      visibleCount.value = state.value.intervals.length
    })
    expect(visibleCount.value).toBe(0)
    await store.load(store.today)
    await nextTick()
    expect(visibleCount.value).toBe(96)
    stop()
  })
  it('reads recent cache immediately and avoids a redundant network request', async () => {
    const { store, provider } = setup(true)
    await store.load('2026-12-25')
    expect(store.day('2026-12-25').intervals).toHaveLength(96)
    expect(store.day('2026-12-25').fromCache).toBe(true)
    expect(provider.getPrices).not.toHaveBeenCalled()
  })
  it('keeps cached values visible during background refresh and after a network failure', async () => {
    const { store, provider, advance } = setup(true)
    advance(PRICE_REFRESH_MS)
    let reject!: (reason: unknown) => void
    provider.getPrices.mockImplementationOnce(
      () =>
        new Promise((_resolve, r) => {
          reject = r
        }),
    )
    const pending = store.load('2026-12-25')
    await vi.waitFor(() => expect(store.day('2026-12-25').intervals).toHaveLength(96))
    expect(store.day('2026-12-25').loading).toBe(true)
    reject(new PriceError('network', 'Nätverksfel'))
    await pending
    expect(store.day('2026-12-25').intervals).toHaveLength(96)
    expect(store.day('2026-12-25').error).toBe('Nätverksfel')
    expect(store.stale(store.day('2026-12-25'))).toBe(true)
  })
  it('handles tomorrow missing independently of today and never inserts demo data', async () => {
    const { store, provider } = setup()
    provider.getPrices.mockRejectedValueOnce(new PriceError('missing', '404'))
    await store.load(store.tomorrow)
    expect(store.day(store.tomorrow).missing).toBe(true)
    expect(store.day(store.tomorrow).intervals).toEqual([])
    await store.load(store.today)
    expect(store.day(store.today).intervals).toHaveLength(96)
  })
  it('is useful offline with cache and explicit about offline without prices', async () => {
    const first = setup(true)
    first.store.online = false
    await first.store.load('2026-12-25')
    expect(first.store.day('2026-12-25').intervals).toHaveLength(96)
    expect(first.provider.getPrices).not.toHaveBeenCalled()
    setActivePinia(createPinia())
    const second = setup()
    second.store.online = false
    await second.store.load('2026-12-25')
    expect(second.store.day('2026-12-25').intervals).toEqual([])
    expect(second.store.day('2026-12-25').error).toContain('Ingen internetanslutning')
  })
  it('deduplicates concurrent requests, rechecks at 15 minutes and throttles rapid manual refresh', async () => {
    const { store, provider, advance } = setup()
    await Promise.all([store.load(store.today), store.load(store.today)])
    expect(provider.getPrices).toHaveBeenCalledTimes(1)
    await store.load(store.today, 'SE4', true)
    expect(provider.getPrices).toHaveBeenCalledTimes(1)
    advance(PRICE_REFRESH_MS - 1)
    await store.load(store.today)
    expect(provider.getPrices).toHaveBeenCalledTimes(1)
    advance(1)
    await store.load(store.today)
    expect(provider.getPrices).toHaveBeenCalledTimes(2)
  })
  it('does not show a late old-area response in the newly selected area', async () => {
    const { store, provider } = setup()
    let resolve!: (value: SpotPriceInterval[]) => void
    provider.getPrices.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const first = store.load(store.today, 'SE4')
    await vi.waitFor(() => expect(provider.getPrices).toHaveBeenCalledTimes(1))
    usePreferencesStore().preferences.area = 'SE1'
    await store.load(store.today)
    resolve(fixtureDay())
    await first
    expect(store.day(store.today).intervals[0]?.area).toBe('SE1')
    expect(store.day(store.today, 'SE4').intervals[0]?.area).toBe('SE4')
  })
  it('continues displaying validated prices when a cache write fails', async () => {
    const { store, cache } = setup()
    cache.write.mockRejectedValue(new Error('quota'))
    await store.load(store.today)
    expect(store.day(store.today).intervals).toHaveLength(96)
    expect(store.day(store.today).storageError).toContain('kunde inte sparas')
  })
})
