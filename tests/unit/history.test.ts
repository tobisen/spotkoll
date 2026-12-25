// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { Workbook } from 'exceljs-next'
import { importRows, parseCsv, parseTime, readSheets } from '../../src/services/history/import'
import {
  priceMeasurements,
  aggregateHistory,
  solarSelfUse,
  compareStrategies,
} from '../../src/domain/history/economics'
import { installation } from '../../src/config/installation'
import { profiles } from '../../src/composables/useEconomics'
import { homeSettingsSchema } from '../../src/domain/economics/settings'
import type { SpotPriceInterval } from '../../src/domain/models/energy'

describe('local measurement import', () => {
  it('reads semicolon CSV, Swedish decimals, zero and unknown values', () => {
    const csv = parseCsv('tid;köpt;sålt\n"2026-10-15 01:00";"1,5";0\n2026-10-15 02:00;;2,2')
    const rows = importRows(csv.slice(1), { time: 0, bought: 1, sold: 2 }, 60, 'manual')
    expect(rows[0]).toMatchObject({
      start: '2026-10-14T23:00:00.000Z',
      bought: 1.5,
      sold: 0,
      strategy: 'manual',
    })
    expect(rows[1]).toMatchObject({ bought: null, sold: 2.2 })
    expect(() =>
      importRows([['2026-10-15 01:00', '-1', '0']], { time: 0, bought: 1, sold: 2 }, 60, 'unknown'),
    ).toThrow()
    expect(() => parseCsv('"unterminated')).toThrow()
  })
  it('handles Swedish DST explicitly and rejects nonexistent and ambiguous times', () => {
    expect(() => parseTime('2026-10-25 02:00')).toThrow(/tvetydig/)
    expect(() => parseTime('2026-03-29 02:00')).toThrow(/tvetydig/)
    expect(parseTime('2026-10-25T02:00+01:00') - parseTime('2026-10-25T02:00+02:00')).toBe(3600000)
    expect(() => parseTime('2026-02-31T02:00+01:00')).toThrow()
  })
  it('reads a real xlsx workbook with sheet names and native date values', async () => {
    const workbook = new Workbook()
    const sheet = workbook.addWorksheet('Energi')
    sheet.addRow(['Tid', 'Köpt', 'Sålt'])
    sheet.addRow([new Date('2026-10-15T01:00:00Z'), 1.5, 0])
    const data = await workbook.xlsx.writeBuffer()
    const file = new File([data], 'test.xlsx')
    const sheets = await readSheets(file)
    expect(sheets[0]?.name).toBe('Energi')
    expect(
      importRows(sheets[0]!.rows.slice(1), { time: 0, bought: 1, sold: 2 }, 60, 'unknown')[0],
    ).toMatchObject({ bought: 1.5, sold: 0 })
  })
})
describe('history economics', () => {
  const home = homeSettingsSchema.parse(installation.home)
  home.contracts[0]!.export.deduction = { amount: 0, quality: 'manual', vat: null }
  home.contracts[0]!.export.fees = { amount: 0, quality: 'manual', vat: null }
  const start = Date.parse('2026-10-15T00:00:00+02:00')
  const prices: SpotPriceInterval[] = Array.from({ length: 4 }, (_, i) => ({
    id: `p${i}`,
    area: 'SE4',
    startTime: new Date(start + i * 900000).toISOString(),
    endTime: new Date(start + (i + 1) * 900000).toISOString(),
    priceSekPerKwh: 1 + i,
    source: 'fixture',
    fetchedAt: '2026-10-16T00:00:00Z',
  }))
  const row = importRows(
    [['2026-10-15 00:00', '4', '2']],
    { time: 0, bought: 1, sold: 2 },
    60,
    'manual',
  )[0]!
  it('uses dated buy and sell prices across actual quarter hours', () => {
    const priced = priceMeasurements([row], prices, home, profiles)[0]!
    expect(priced.cost).toBeCloseTo(
      4 * (2.5 * 1.25 + 0.03 * 1.25 + 0.0532 * 1.25 + 0.2584 * 1.25 + 0.36 * 1.25),
    )
    expect(priced.revenue).toBeCloseTo(2 * (2.5 + 0.02 + 0.1354))
    expect(priced.net).toBeCloseTo(priced.cost! - priced.revenue!)
    expect(priced.estimated).toBe(true)
    const aggregate = aggregateHistory([priced], 'day')[0]!
    expect(aggregate).toMatchObject({
      key: '2026-10-15',
      bought: 4,
      sold: 2,
      coveredHours: 1,
      expectedHours: 24,
    })
  })
  it('only calculates self-used solar with a known direct solar export and zero battery charging', () => {
    const data = { ...row, solar: 10, solarExport: 3, batteryCharged: 0 }
    expect(solarSelfUse(data)).toBe(7)
    expect(solarSelfUse({ ...data, batteryCharged: null })).toBeNull()
    expect(solarSelfUse({ ...data, batteryCharged: 2 })).toBeNull()
    expect(solarSelfUse({ ...data, solarExport: 11 })).toBeNull()
    expect(solarSelfUse({ ...data, solarSelfUsed: 4, batteryCharged: 2 })).toBe(4)
    const priced = priceMeasurements([data], prices, home, profiles)
    expect(aggregateHistory(priced, 'day')[0]?.solarSelfUsed).toBe(7)
    expect(compareStrategies(priced).find((group) => group.strategy === 'manual')?.dayCount).toBe(1)
    expect(compareStrategies(priced).find((group) => group.strategy === 'solsmart')?.dayCount).toBe(
      0,
    )
  })
  it('keeps missing price or energy unknown, and groups by week, month and year', () => {
    const missing = priceMeasurements([row], prices.slice(0, 3), home, profiles)[0]!
    expect(missing.net).toBeNull()
    expect(
      priceMeasurements([{ ...row, sold: null }], prices, home, profiles)[0]!.revenue,
    ).toBeNull()
    expect(aggregateHistory([missing], 'week')[0]!.key).toBe('2026-10-12')
    expect(aggregateHistory([missing], 'month')[0]!.key).toBe('2026-10')
    expect(aggregateHistory([missing], 'year')[0]!.key).toBe('2026')
  })
})
