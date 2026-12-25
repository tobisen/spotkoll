import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { database } from '../../src/services/database/database'
import { defaultPreferences, usePreferencesStore } from '../../src/stores/preferences'

beforeEach(async () => {
  await database.userSettings.clear()
  setActivePinia(createPinia())
})

describe('local preference storage', () => {
  it('uses SE4, Växjö and system theme on first start', async () => {
    const store = usePreferencesStore()
    await store.load()
    expect(store.preferences).toEqual(defaultPreferences)
    expect(store.ready).toBe(true)
  })
  it('restores a validated preference after a new store is created', async () => {
    const first = usePreferencesStore()
    await first.save({
      ...defaultPreferences,
      city: 'Umeå',
      area: 'SE1',
      theme: 'dark',
      priceUnit: 'sek',
    })
    setActivePinia(createPinia())
    const next = usePreferencesStore()
    await next.load()
    expect(next.preferences.city).toBe('Umeå')
    expect(next.preferences.area).toBe('SE1')
    expect(next.preferences.theme).toBe('dark')
    expect(next.preferences.priceUnit).toBe('sek')
  })
  it('rejects corrupt or future schemas without deleting the original data', async () => {
    await database.userSettings.put({
      id: 'preferences',
      value: { ...defaultPreferences, schemaVersion: 999 },
    })
    const store = usePreferencesStore()
    await store.load()
    expect(store.preferences).toEqual(defaultPreferences)
    expect(store.storageError).toContain('kunde inte läsas')
    expect((await database.userSettings.get('preferences'))?.value).toHaveProperty(
      'schemaVersion',
      999,
    )
  })
  it('keeps the UI usable when IndexedDB is blocked', async () => {
    vi.spyOn(database.userSettings, 'get').mockRejectedValue(new Error('blocked'))
    const store = usePreferencesStore()
    await store.load()
    expect(store.ready).toBe(true)
    expect(store.storageError).toContain('inte tillgänglig')
  })
  it('reports a failed write and keeps the selected preference in memory', async () => {
    vi.spyOn(database.userSettings, 'put').mockRejectedValue(new Error('quota'))
    const store = usePreferencesStore()
    expect(await store.save({ ...defaultPreferences, theme: 'dark' })).toBe(false)
    expect(store.preferences.theme).toBe('dark')
    expect(store.storageError).toContain('kunde inte sparas')
  })
  it('validates user input before mutating state', async () => {
    const store = usePreferencesStore()
    expect(await store.save({ ...defaultPreferences, city: '   ' })).toBe(false)
    expect(store.preferences.city).toBe('Växjö')
    expect(await database.userSettings.count()).toBe(0)
  })
  it('persists rapid changes in order', async () => {
    const store = usePreferencesStore()
    await Promise.all([
      store.save({ ...defaultPreferences, theme: 'light' }),
      store.save({ ...defaultPreferences, theme: 'dark' }),
    ])
    expect((await database.userSettings.get('preferences'))?.value).toHaveProperty('theme', 'dark')
  })
})
