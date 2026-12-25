import { intervalEconomics, type Profiles } from '../economics/prices'
import type { HomeSettings } from '../economics/settings'
import type { SpotPriceInterval } from '../models/energy'
import { addDays, dayBounds, stockholmDate } from '../spot-prices/time'
import type { Measurement } from './models'

export interface PricedMeasurement {
  measurement: Measurement
  cost: number | null
  revenue: number | null
  net: number | null
  estimated: boolean
}
export function priceMeasurements(
  measurements: readonly Measurement[],
  prices: readonly SpotPriceInterval[],
  home: HomeSettings,
  profiles: Profiles,
): PricedMeasurement[] {
  const ordered = [...prices].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  const values = intervalEconomics(ordered, home, profiles)
  return measurements.map((measurement) => {
    const start = Date.parse(measurement.start),
      end = Date.parse(measurement.end),
      duration = end - start
    let cursor = start,
      cost: number | null = measurement.bought === null ? null : 0,
      revenue: number | null = measurement.sold === null ? null : 0
    let estimated = false
    let low = 0,
      high = ordered.length
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (Date.parse(ordered[middle]!.endTime) <= start) low = middle + 1
      else high = middle
    }
    for (let index = low; index < ordered.length; index++) {
      const price = ordered[index]!
      const pStart = Date.parse(price.startTime),
        pEnd = Date.parse(price.endTime)
      if (pStart >= end) break
      const from = Math.max(start, pStart),
        through = Math.min(end, pEnd)
      if (from !== cursor) {
        cost = null
        revenue = null
        break
      }
      const fraction = (through - from) / duration
      const result = values.get(price.id)!
      if (cost !== null)
        cost =
          result.buy.total === null
            ? null
            : cost + measurement.bought! * fraction * result.buy.total
      if (revenue !== null)
        revenue =
          result.sell.total === null
            ? null
            : revenue + measurement.sold! * fraction * result.sell.total
      estimated ||= result.buy.estimated || result.sell.estimated || duration > pEnd - pStart
      cursor = through
    }
    if (cursor !== end) {
      cost = null
      revenue = null
    }
    return {
      measurement,
      cost,
      revenue,
      net: cost === null || revenue === null ? null : cost - revenue,
      estimated,
    }
  })
}
export function periodKey(timestamp: string, period: 'day' | 'week' | 'month' | 'year') {
  const date = stockholmDate(Date.parse(timestamp))
  if (period === 'day') return date
  if (period === 'month') return date.slice(0, 7)
  if (period === 'year') return date.slice(0, 4)
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  return addDays(date, -((weekday + 6) % 7))
}
export function solarSelfUse(row: Measurement): number | null {
  if (row.solarSelfUsed !== null) return row.solarSelfUsed
  if (
    row.solar === null ||
    row.solarExport === null ||
    row.batteryCharged !== 0 ||
    row.solarExport > row.solar
  )
    return null
  return row.solar - row.solarExport
}
export function aggregateHistory(
  rows: readonly PricedMeasurement[],
  period: 'day' | 'week' | 'month' | 'year',
) {
  const groups = new Map<string, PricedMeasurement[]>()
  for (const row of rows) {
    const key = periodKey(row.measurement.start, period)
    const group = groups.get(key) ?? []
    group.push(row)
    groups.set(key, group)
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, group]) => {
      const sum = (values: (number | null)[]) =>
        values.some((value) => value === null)
          ? null
          : values.reduce<number>((total, value) => total + value!, 0)
      const start =
        period === 'week' || period === 'day'
          ? key
          : period === 'month'
            ? `${key}-01`
            : `${key}-01-01`
      const through =
        period === 'day'
          ? addDays(start, 1)
          : period === 'week'
            ? addDays(start, 7)
            : period === 'month'
              ? Number(key.slice(5, 7)) === 12
                ? `${Number(key.slice(0, 4)) + 1}-01-01`
                : `${key.slice(0, 4)}-${String(Number(key.slice(5, 7)) + 1).padStart(2, '0')}-01`
              : `${Number(key) + 1}-01-01`
      const covered = group.reduce(
        (total, row) => total + Date.parse(row.measurement.end) - Date.parse(row.measurement.start),
        0,
      )
      return {
        key,
        count: group.length,
        bought: sum(group.map((row) => row.measurement.bought)),
        sold: sum(group.map((row) => row.measurement.sold)),
        solar: sum(group.map((row) => row.measurement.solar)),
        consumption: sum(group.map((row) => row.measurement.consumption)),
        batteryCharged: sum(group.map((row) => row.measurement.batteryCharged)),
        batteryDischarged: sum(group.map((row) => row.measurement.batteryDischarged)),
        solarSelfUsed: sum(group.map((row) => solarSelfUse(row.measurement))),
        cost: sum(group.map((row) => row.cost)),
        revenue: sum(group.map((row) => row.revenue)),
        net: sum(group.map((row) => row.net)),
        estimated: group.some((row) => row.estimated),
        coveredHours: covered / 3600000,
        expectedHours: (dayBounds(through).start - dayBounds(start).start) / 3600000,
      }
    })
}

/** Comparison describes registered intervals, never a causal estimate of strategy performance. */
export function compareStrategies(rows: readonly PricedMeasurement[]) {
  const strategies = ['manual', 'emaldo', 'solsmart'] as const
  return strategies.map((strategy) => {
    const selected = rows.filter((row) => row.measurement.strategy === strategy)
    const days = aggregateHistory(selected, 'day')
    return { strategy, days, dayCount: days.length }
  })
}
