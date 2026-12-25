import { afterEach, describe, expect, it, vi } from 'vitest'
import { normalizePrices, validateSnapshot } from '../../src/services/api/spotPriceValidation'
import {
  ElprisetjustnuProvider,
  FallbackSpotPriceProvider,
  StaticSpotPriceProvider,
  priceEndpoint,
} from '../../src/services/api/spotPrices'
import { fetchJson, PriceError } from '../../src/services/api/http'
import { fixtureSnapshot, rawDay, rawIntervals } from '../fixtures/prices'

afterEach(() => vi.useRealTimers())
describe('verified provider contract', () => {
  it('rejects future-dated static metadata instead of presenting it as fresh', () => {
    const snapshot = fixtureSnapshot()
    const future = '2026-12-26T12:10:00.000Z'
    expect(() =>
      validateSnapshot(
        {
          ...snapshot,
          fetchedAt: future,
          intervals: snapshot.intervals.map((i) => ({ ...i, fetchedAt: future })),
        },
        snapshot.date,
        snapshot.area,
      ),
    ).toThrow('framtida')
  })
  it('builds the verified endpoint and rejects malformed dates and areas', () => {
    expect(priceEndpoint('2026-12-25', 'SE4')).toBe(
      'https://www.elprisetjustnu.se/api/v1/prices/2026/12-25_SE4.json',
    )
    expect(() => priceEndpoint('2026-02-30', 'SE4')).toThrow()
  })
  it.each([15, 60])('normalizes %s minute intervals with SEK/kWh unchanged', async (minutes) => {
    const provider = new ElprisetjustnuProvider(
      vi.fn().mockResolvedValue(rawDay('2026-12-25', minutes)),
    )
    const data = await provider.getPrices('2026-12-25', 'SE1')
    expect(data).toHaveLength((24 * 60) / minutes)
    expect(data[0]).toMatchObject({ area: 'SE1', priceSekPerKwh: -0.1, source: 'Elpriset just nu' })
    expect(data[1]?.priceSekPerKwh).toBe(0)
    expect(data[0]?.startTime).toBe('2026-12-24T23:00:00.000Z')
  })
  it('deduplicates equivalent timestamps but rejects conflicting duplicates', () => {
    const raw = rawDay()
    expect(normalizePrices([...raw, raw[0]], '2026-12-25', 'SE4')).toHaveLength(96)
    expect(() =>
      normalizePrices([...raw, { ...raw[0], SEK_per_kWh: 5 }], '2026-12-25', 'SE4'),
    ).toThrow('dubbletter')
  })
  it('accepts missing intervals but rejects overlaps and foreign days', () => {
    expect(normalizePrices(rawDay().slice(1), '2026-12-25', 'SE4')).toHaveLength(95)
    expect(() =>
      normalizePrices(
        [...rawDay(), ...rawIntervals('2026-12-25T00:05:00+01:00', 1)],
        '2026-12-25',
        'SE4',
      ),
    ).toThrow('Överlappande')
    expect(() => normalizePrices(rawDay('2026-12-24'), '2026-12-25', 'SE4')).toThrow('fel dygn')
  })
  it.each([
    { data: [] },
    { data: [{ SEK_per_kWh: '1,25', time_start: 'bad', time_end: 'bad' }] },
    { data: [{ SEK_per_kWh: NaN }] },
  ])('rejects invalid external data', ({ data }) => {
    expect(() => normalizePrices(data, '2026-12-25', 'SE4')).toThrow()
  })
  it('rejects inverted and zero-length intervals', () => {
    const raw = rawDay()[0]!
    expect(() =>
      normalizePrices([{ ...raw, time_end: raw.time_start }], '2026-12-25', 'SE4'),
    ).toThrow()
  })
  it('validates static metadata, preserves fetchedAt and explicitly identifies the fallback', async () => {
    const snapshot = fixtureSnapshot()
    const provider = new StaticSpotPriceProvider('/spotkoll/', vi.fn().mockResolvedValue(snapshot))
    const data = await provider.getPrices('2026-12-25', 'SE4')
    expect(data[0]?.fetchedAt).toBe(snapshot.fetchedAt)
    expect(data[0]?.source).toContain('publicerad prisfil')
    expect(() => validateSnapshot(snapshot, '2026-12-25', 'SE1')).toThrow()
  })
  it('falls back to static data, but preserves a meaningful primary error if both fail', async () => {
    const primary = {
      name: 'primary',
      getPrices: vi.fn().mockRejectedValue(new PriceError('missing', 'not published')),
    }
    const secondary = {
      name: 'secondary',
      getPrices: vi.fn().mockResolvedValue(fixtureSnapshot().intervals),
    }
    const provider = new FallbackSpotPriceProvider(primary, secondary)
    expect(await provider.getPrices('2026-12-25', 'SE4')).toHaveLength(96)
    secondary.getPrices.mockRejectedValue(new Error('static missing'))
    await expect(provider.getPrices('2026-12-26', 'SE4')).rejects.toMatchObject({ kind: 'missing' })
  })
})
describe('bounded network behavior', () => {
  it('does not retry unpublished prices or rate-limit responses', async () => {
    for (const status of [404, 429]) {
      const fetcher = vi.fn().mockResolvedValue(new Response('', { status }))
      await expect(fetchJson('https://example.test', { fetcher })).rejects.toBeInstanceOf(
        PriceError,
      )
      expect(fetcher).toHaveBeenCalledTimes(1)
    }
  })
  it('retries temporary failures twice, then stops', async () => {
    vi.useFakeTimers()
    const fetcher = vi.fn().mockRejectedValue(new TypeError('network'))
    const assertion = expect(fetchJson('https://example.test', { fetcher })).rejects.toMatchObject({
      kind: 'network',
    })
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
  it('aborts on timeout rather than waiting indefinitely', async () => {
    vi.useFakeTimers()
    const fetcher: typeof fetch = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    const assertion = expect(
      fetchJson('https://example.test', { fetcher, timeoutMs: 100, retries: 0 }),
    ).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(101)
    await assertion
  })
  it('does not retry invalid JSON and supports caller cancellation', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('not json'))
    await expect(fetchJson('https://example.test', { fetcher })).rejects.toMatchObject({
      kind: 'invalid',
    })
    expect(fetcher).toHaveBeenCalledTimes(1)
    const controller = new AbortController()
    controller.abort()
    await expect(
      fetchJson('https://example.test', { fetcher, signal: controller.signal }),
    ).rejects.toMatchObject({ kind: 'aborted' })
  })
})
