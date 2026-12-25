import { afterEach, describe, expect, it } from 'vitest'
import { SolsmartDatabase } from '../../src/services/database/database'
import { exportBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { defaultPreferences } from '../../src/stores/preferences'
import { installation } from '../../src/config/installation'
import { importRows } from '../../src/services/history/import'
import { fixtureSnapshot } from '../fixtures/prices'

const databases: SolsmartDatabase[] = []
function db() {
  const instance = new SolsmartDatabase(`backup-${crypto.randomUUID()}`)
  databases.push(instance)
  return instance
}
afterEach(async () => {
  for (const instance of databases.splice(0)) await instance.delete()
})

describe('local backup', () => {
  it('round-trips all local tables and preserves blank settings and existing history', async () => {
    const source = db()
    const destination = db()
    const { intervals, ...meta } = fixtureSnapshot()
    await source.userSettings.put({
      id: 'preferences',
      value: { ...defaultPreferences, plantName: 'Testhuset' },
    })
    const home = structuredClone(installation.home)
    home.inverter.manufacturer = ''
    await source.homeSettings.put({ id: 'home', value: home })
    await source.priceDays.put({ ...meta, id: `${meta.area}:${meta.date}` })
    await source.spotPrices.bulkPut(intervals.map((i) => ({ ...i, date: meta.date })))
    const rows = importRows(
      [['2026-12-25 01:00', '2', '1']],
      { time: 0, bought: 1, sold: 2 },
      60,
      'manual',
    )
    await source.measurements.bulkPut(rows)
    await source.recommendations.put({
      id: 'scenario',
      savedAt: '2026-12-25T10:00:00.000Z',
      area: 'SE4',
      destination: 'home',
      startSoc: 30,
      endSoc: 30,
      dailyKwh: 20,
      beforeWear: 5,
      afterWear: null,
      rows: [
        { start: 10, end: 20, buy: 1, sell: 0.5, activity: 'idle', soc: 30, input: 0, output: 0 },
      ],
    })
    await source.solarForecast.put({
      id: 'vaxjo',
      value: {
        id: 'vaxjo',
        signature: 'fixture',
        fetchedAt: '2026-12-25T10:00:00.000Z',
        hours: [{ start: 1, end: 2, kwh: 0 }],
      },
    })
    await destination.userSettings.put({ id: 'preferences', value: defaultPreferences })
    const backup = await exportBackup(source)
    await restoreBackup(JSON.parse(JSON.stringify(backup)), destination)
    expect(await destination.userSettings.toArray()).toEqual(await source.userSettings.toArray())
    expect(await destination.homeSettings.toArray()).toEqual(await source.homeSettings.toArray())
    expect(await destination.spotPrices.count()).toBe(intervals.length)
    expect(await destination.priceDays.count()).toBe(1)
    expect(await destination.measurements.toArray()).toEqual(rows)
    expect(await destination.recommendations.toArray()).toEqual(
      await source.recommendations.toArray(),
    )
    expect(await destination.solarForecast.toArray()).toEqual(await source.solarForecast.toArray())
  })
  it('rejects invalid files and incomplete price records without changing the existing database', async () => {
    const target = db()
    await target.userSettings.put({ id: 'preferences', value: defaultPreferences })
    const before = await exportBackup(target)
    const invalid = structuredClone(before)
    invalid.data.userSettings[0]!.value = { city: '' }
    await expect(restoreBackup(invalid, target)).rejects.toThrow()
    expect(await exportBackup(target)).toMatchObject({ data: before.data })
    expect(() => validateBackup({ ...before, version: 99 })).toThrow()
    const { intervals, ...meta } = fixtureSnapshot()
    const broken = structuredClone(before)
    broken.data.spotPrices = intervals.map((i) => ({ ...i, date: meta.date }))
    expect(() => validateBackup(broken)).toThrow(/dygnsinformation/)
  })
  it('rolls back replacement when a database write fails', async () => {
    const target = db()
    const source = db()
    await target.userSettings.put({ id: 'preferences', value: defaultPreferences })
    const row = importRows(
      [['2026-12-25 01:00', '2', '1']],
      { time: 0, bought: 1, sold: 2 },
      60,
      'manual',
    )[0]!
    await source.measurements.put(row)
    const backup = await exportBackup(source)
    target.measurements.hook('creating', () => {
      throw new Error('testfel')
    })
    await expect(restoreBackup(backup, target)).rejects.toThrow()
    expect((await target.userSettings.get('preferences'))?.value).toEqual(defaultPreferences)
    expect(await target.measurements.count()).toBe(0)
  })
})
