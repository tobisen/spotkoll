import { dayBounds } from '../../src/domain/spot-prices/time'
import { normalizePrices } from '../../src/services/api/spotPriceValidation'
import type { ElectricityArea } from '../../src/domain/models/energy'
export const TEST_NOW = Date.parse('2026-12-25T12:10:00Z')
export function rawIntervals(
  start: string,
  count: number,
  minutes = 15,
  prices: number[] = [-0.1, 0, 0.3, 0.8],
) {
  const t = Date.parse(start)
  return Array.from({ length: count }, (_, n) => ({
    SEK_per_kWh: prices[n % prices.length]!,
    EUR_per_kWh: 0.01,
    EXR: 10,
    time_start: new Date(t + n * minutes * 60_000).toISOString(),
    time_end: new Date(t + (n + 1) * minutes * 60_000).toISOString(),
  }))
}
export function rawDay(date = '2026-12-25', minutes = 15, prices?: number[]) {
  const b = dayBounds(date)
  return rawIntervals(
    new Date(b.start).toISOString(),
    (b.end - b.start) / (minutes * 60_000),
    minutes,
    prices,
  )
}
export function fixtureDay(
  date = '2026-12-25',
  area: ElectricityArea = 'SE4',
  minutes = 15,
  prices?: number[],
) {
  return normalizePrices(
    rawDay(date, minutes, prices),
    date,
    area,
    new Date(TEST_NOW - 60_000).toISOString(),
  )
}
export function fixtureSnapshot(date = '2026-12-25', area: ElectricityArea = 'SE4') {
  return {
    schemaVersion: 1 as const,
    date,
    area,
    fetchedAt: new Date(TEST_NOW - 60_000).toISOString(),
    source: 'Elpriset just nu',
    intervals: fixtureDay(date, area),
  }
}
