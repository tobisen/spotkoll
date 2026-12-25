import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { SolsmartDatabase } from '../../src/services/database/database'
import { IndexedDbPriceCache } from '../../src/services/database/spotPriceCache'
import { defaultPreferences } from '../../src/stores/preferences'
import { fixtureSnapshot } from '../fixtures/prices'
const databases: SolsmartDatabase[] = []
const open = () => {
  const db = new SolsmartDatabase(`spot-price-test-${crypto.randomUUID()}`)
  databases.push(db)
  return db
}
afterEach(async () => {
  for (const db of databases.splice(0)) await db.delete()
})
describe('IndexedDB price cache', () => {
  it('stores one interval per area/start and atomically replaces a date without duplicating data', async () => {
    const db = open(),
      cache = new IndexedDbPriceCache(db)
    const snapshot = fixtureSnapshot()
    await cache.write(snapshot)
    await cache.write(snapshot)
    expect(await db.spotPrices.count()).toBe(96)
    await cache.write(fixtureSnapshot('2026-12-25', 'SE1'))
    expect(await db.spotPrices.count()).toBe(192)
    expect((await cache.read('2026-12-25', 'SE4'))?.intervals).toHaveLength(96)
    expect(await cache.read('2026-12-26', 'SE4')).toBeNull()
    await cache.write({ ...snapshot, intervals: snapshot.intervals.slice(1) })
    expect((await cache.read('2026-12-25', 'SE4'))?.intervals).toHaveLength(95)
    expect((await cache.read('2026-12-25', 'SE1'))?.intervals).toHaveLength(96)
  })
  it('does not destroy a previous valid snapshot when a replacement is invalid', async () => {
    const db = open(),
      cache = new IndexedDbPriceCache(db)
    const snapshot = fixtureSnapshot()
    await cache.write(snapshot)
    await expect(
      cache.write({
        ...snapshot,
        intervals: [{ ...snapshot.intervals[0]!, priceSekPerKwh: Infinity }],
      }),
    ).rejects.toThrow()
    expect((await cache.read(snapshot.date, snapshot.area))?.intervals).toHaveLength(96)
  })
  it('migrates the existing v1 database without changing user preferences', async () => {
    const name = `migration-${crypto.randomUUID()}`
    const legacy = new Dexie(name)
    legacy.version(1).stores({ userSettings: '&id' })
    await legacy
      .table('userSettings')
      .put({ id: 'preferences', value: { ...defaultPreferences, plantName: 'Befintlig villa' } })
    legacy.close()
    const current = new SolsmartDatabase(name)
    databases.push(current)
    await current.open()
    expect(current.verno).toBe(4)
    expect((await current.userSettings.get('preferences'))?.value).toHaveProperty(
      'plantName',
      'Befintlig villa',
    )
    await new IndexedDbPriceCache(current).write(fixtureSnapshot())
    expect(await current.spotPrices.count()).toBe(96)
  })
})
