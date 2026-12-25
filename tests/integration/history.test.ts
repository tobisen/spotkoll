import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { SolsmartDatabase } from '../../src/services/database/database'
import { measurementSchema } from '../../src/domain/history/models'
import { importRows } from '../../src/services/history/import'
import { saveMeasurements } from '../../src/services/history/storage'
import { defaultPreferences } from '../../src/stores/preferences'
import { fixtureSnapshot } from '../fixtures/prices'

describe('history storage and migration', () => {
  it('upgrades a v3 database while keeping preferences, home settings and prices', async () => {
    const legacy = new Dexie('m6-migration')
    legacy.version(1).stores({ userSettings: '&id' })
    legacy.version(2).stores({
      userSettings: '&id',
      spotPrices: '&id,[area+date],startTime',
      priceDays: '&id,[area+date]',
    })
    legacy.version(3).stores({ homeSettings: '&id' })
    const { intervals, ...snapshot } = fixtureSnapshot()
    const price = { ...intervals[0], date: snapshot.date }
    await legacy.table('userSettings').put({ id: 'preferences', value: defaultPreferences })
    await legacy.table('homeSettings').put({ id: 'home', value: { marker: 'preserved' } })
    await legacy.table('spotPrices').put(price)
    await legacy.table('priceDays').put({ ...snapshot, id: `${snapshot.area}:${snapshot.date}` })
    legacy.close()
    const db = new SolsmartDatabase('m6-migration')
    await db.open()
    expect(db.verno).toBe(6)
    expect((await db.homeSettings.get('home'))?.value).toEqual({ marker: 'preserved' })
    expect((await db.userSettings.get('preferences'))?.value).toEqual(defaultPreferences)
    expect(await db.spotPrices.get(price.id!)).toEqual(price)
    expect(await db.priceDays.count()).toBe(1)
    expect(await db.measurements.count()).toBe(0)
    await db.delete()
  })
  it('skips identical imports and atomically rejects conflicting overlapping rows', async () => {
    const db = new SolsmartDatabase('m6-import')
    const rows = importRows(
      [
        ['2026-10-15 01:00', '1', '0'],
        ['2026-10-15 02:00', '2', '0'],
      ],
      { time: 0, bought: 1, sold: 2 },
      60,
      'manual',
    )
    expect(await saveMeasurements(rows, db)).toEqual({ added: 2, duplicates: 0 })
    expect(await saveMeasurements(rows, db)).toEqual({ added: 0, duplicates: 2 })
    const conflicting = importRows(
      [
        ['2026-10-15 03:00', '3', '0'],
        ['2026-10-15 02:00', '9', '0'],
      ],
      { time: 0, bought: 1, sold: 2 },
      60,
      'manual',
    )
    await expect(saveMeasurements(conflicting, db)).rejects.toThrow(/överlapp/)
    expect(await db.measurements.count()).toBe(2)
    await db.delete()
  })
})

it('upgrades v4 without losing history or recommendations', async () => {
  const name = 'm7-migration'
  const legacy = new Dexie(name)
  legacy.version(1).stores({ userSettings: '&id' })
  legacy.version(2).stores({
    userSettings: '&id',
    spotPrices: '&id,[area+date],startTime',
    priceDays: '&id,[area+date]',
  })
  legacy.version(3).stores({ homeSettings: '&id' })
  legacy.version(4).stores({ measurements: '&id,start', recommendations: '&id,savedAt' })
  await legacy.table('measurements').put({ id: 'm1', start: '2026-01-01', value: 4 })
  await legacy.table('recommendations').put({ id: 'r1', savedAt: '2026-01-01', value: 5 })
  legacy.close()
  const db = new SolsmartDatabase(name)
  await db.open()
  expect(db.verno).toBe(6)
  expect(await db.measurements.get('m1')).toMatchObject({ value: 4 })
  expect(await db.recommendations.get('r1')).toMatchObject({ value: 5 })
  expect(await db.solarForecast.count()).toBe(0)
  await db.delete()
})

it('upgrades v5 without deleting measurements, recommendations or solar cache', async () => {
  const name = 'm8-migration'
  const legacy = new Dexie(name)
  legacy.version(1).stores({ userSettings: '&id' })
  legacy.version(2).stores({
    userSettings: '&id',
    spotPrices: '&id,[area+date],startTime',
    priceDays: '&id,[area+date]',
  })
  legacy.version(3).stores({ homeSettings: '&id' })
  legacy.version(4).stores({ measurements: '&id,start', recommendations: '&id,savedAt' })
  legacy.version(5).stores({ solarForecast: '&id' })
  const old = importRows(
    [['2026-10-15 01:00', '2', '1']],
    { time: 0, bought: 1, sold: 2 },
    60,
    'manual',
  )[0]!
  const {
    solar,
    consumption,
    batteryCharged,
    batteryDischarged,
    solarSelfUsed,
    solarExport,
    notes,
    ...v5
  } = old
  expect([
    solar,
    consumption,
    batteryCharged,
    batteryDischarged,
    solarSelfUsed,
    solarExport,
    notes,
  ]).toEqual([null, null, null, null, null, null, ''])
  await legacy.table('measurements').put(v5)
  await legacy.table('recommendations').put({ id: 'r', savedAt: '2026-01-01', value: 5 })
  await legacy.table('solarForecast').put({ id: 'vaxjo', value: { marker: true } })
  legacy.close()
  const db = new SolsmartDatabase(name)
  await db.open()
  expect(db.verno).toBe(6)
  expect(await db.measurements.get(v5.id)).toEqual(v5)
  expect(await db.recommendations.count()).toBe(1)
  expect(await db.solarForecast.get('vaxjo')).toEqual({ id: 'vaxjo', value: { marker: true } })
  expect(measurementSchema.parse(await db.measurements.get(v5.id))).toMatchObject({
    solar: null,
    notes: '',
    bought: 2,
  })
  await db.delete()
})

it('does not silently discard a new manual energy detail as a duplicate import', async () => {
  const db = new SolsmartDatabase('m8-overlap')
  const [row] = importRows(
    [['2026-10-15 01:00', '2', '1']],
    { time: 0, bought: 1, sold: 2 },
    60,
    'manual',
  )
  await saveMeasurements([row!], db)
  const enriched = { ...row!, source: 'manual' as const, solar: 5 }
  await expect(saveMeasurements([enriched], db)).rejects.toThrow(/Komplettera/)
  expect((await db.measurements.get(row!.id))?.solar).toBeNull()
  await db.delete()
})
