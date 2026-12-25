import Dexie from 'dexie'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { database, SolsmartDatabase } from '../../src/services/database/database'
import { emptyHome } from '../../src/domain/economics/settings'
import { useHomeSettingsStore } from '../../src/stores/homeSettings'
import { defaultPreferences } from '../../src/stores/preferences'
import { fixtureSnapshot } from '../fixtures/prices'

describe('schema v3 and local settings', () => {
  it('upgrades v2 without changing existing preferences, prices or source metadata', async () => {
    const name = 'migration-home-settings'
    const legacy = new Dexie(name)
    legacy.version(2).stores({
      userSettings: '&id',
      spotPrices: '&id,[area+date],startTime',
      priceDays: '&id,[area+date]',
    })
    const { intervals, ...snapshot } = fixtureSnapshot()
    const row = { ...intervals[0], date: snapshot.date }
    const meta = { ...snapshot, id: `${snapshot.area}:${snapshot.date}` }
    await legacy.table('userSettings').put({ id: 'preferences', value: defaultPreferences })
    await legacy.table('spotPrices').put(row)
    await legacy.table('priceDays').put(meta)
    legacy.close()
    const upgraded = new SolsmartDatabase(name)
    await upgraded.open()
    expect(upgraded.verno).toBe(3)
    expect(await upgraded.userSettings.get('preferences')).toEqual({
      id: 'preferences',
      value: defaultPreferences,
    })
    expect(await upgraded.spotPrices.get(row.id!)).toEqual(row)
    expect(await upgraded.priceDays.get(meta.id)).toEqual(meta)
    expect(await upgraded.homeSettings.count()).toBe(0)
    await upgraded.delete()
  })

  it('persists guide progress and validated equipment in a fresh store', async () => {
    await database.homeSettings.clear()
    setActivePinia(createPinia())
    const store = useHomeSettingsStore()
    const data = emptyHome()
    data.guide.step = 4
    data.household.daily = { amount: 0, quality: 'estimated' }
    expect(await store.save(data)).toBe(true)
    setActivePinia(createPinia())
    const next = useHomeSettingsStore()
    await next.load()
    expect(next.settings.guide.step).toBe(4)
    expect(next.settings.household.daily?.amount).toBe(0)
    data.battery.minSoc = { amount: 80, quality: 'manual' }
    data.battery.maxSoc = { amount: 20, quality: 'manual' }
    expect(await next.save(data)).toBe(false)
    expect(next.settings.battery.minSoc).toBeNull()
  })
})
