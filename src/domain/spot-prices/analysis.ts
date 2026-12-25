import type { SpotPriceInterval } from '../models/energy'
import { dayBounds } from './time.ts'

export function coverage(intervals: readonly SpotPriceInterval[], date: string) {
  const bounds = dayBounds(date)
  const coveredMs = intervals.reduce(
    (sum, i) => sum + Date.parse(i.endTime) - Date.parse(i.startTime),
    0,
  )
  return {
    coveredHours: coveredMs / 3_600_000,
    expectedHours: (bounds.end - bounds.start) / 3_600_000,
    fraction: coveredMs / (bounds.end - bounds.start),
  }
}

export interface PricePeriod {
  start: number
  end: number
  average: number
}

/** Exact sliding window for piecewise constant intervals. Never bridges missing data. */
export function pricePeriods(
  intervals: readonly SpotPriceInterval[],
  hours: number,
): PricePeriod[] {
  if (!Number.isFinite(hours) || hours <= 0) throw new Error('Periodlängden måste vara positiv.')
  const sorted = [...intervals].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  const segments: SpotPriceInterval[][] = []
  for (const i of sorted) {
    const last = segments.at(-1)
    if (!last || Date.parse(last.at(-1)!.endTime) !== Date.parse(i.startTime)) segments.push([i])
    else last.push(i)
  }
  const duration = hours * 3_600_000
  const results: PricePeriod[] = []
  for (const segment of segments) {
    const start = Date.parse(segment[0]!.startTime),
      end = Date.parse(segment.at(-1)!.endTime)
    const candidates = new Set(
      segment.flatMap((i) => [Date.parse(i.startTime), Date.parse(i.endTime) - duration]),
    )
    for (const t of candidates) {
      if (t < start || t + duration > end) continue
      let weighted = 0
      for (const i of segment) {
        const overlap = Math.max(
          0,
          Math.min(t + duration, Date.parse(i.endTime)) - Math.max(t, Date.parse(i.startTime)),
        )
        weighted += overlap * i.priceSekPerKwh
      }
      results.push({ start: t, end: t + duration, average: weighted / duration })
    }
  }
  return results.sort((a, b) => a.start - b.start)
}

export function rankedPeriods(
  intervals: readonly SpotPriceInterval[],
  hours: number,
  order: 'cheap' | 'expensive',
  limit = 3,
) {
  const sorted = pricePeriods(intervals, hours).sort(
    (a, b) =>
      (order === 'cheap' ? a.average - b.average : b.average - a.average) || a.start - b.start,
  )
  const selected: PricePeriod[] = []
  for (const period of sorted) {
    if (!selected.some((p) => period.start < p.end && period.end > p.start)) selected.push(period)
    if (selected.length >= limit) break
  }
  return selected
}

export function currentAndNext(intervals: readonly SpotPriceInterval[], now: number) {
  const sorted = [...intervals].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  const current =
    sorted.find((i) => Date.parse(i.startTime) <= now && now < Date.parse(i.endTime)) ?? null
  const next = sorted.find((i) => Date.parse(i.startTime) > now) ?? null
  const cheaper = current
    ? (sorted.find(
        (i) => Date.parse(i.startTime) > now && i.priceSekPerKwh < current.priceSekPerKwh,
      ) ?? null)
    : null
  return { current, next, cheaper }
}

export type PriceLevel = 'low' | 'normal' | 'high'
export const levelLabels: Record<PriceLevel, string> = {
  low: 'Lågt',
  normal: 'Normalt',
  high: 'Högt',
}
export function priceLevels(
  intervals: readonly SpotPriceInterval[],
): (price: number) => PriceLevel {
  const sorted = [...intervals].sort((a, b) => a.priceSekPerKwh - b.priceSekPerKwh)
  const total = sorted.reduce((sum, i) => sum + Date.parse(i.endTime) - Date.parse(i.startTime), 0)
  function quantile(fraction: number) {
    let elapsed = 0
    for (const i of sorted) {
      elapsed += Date.parse(i.endTime) - Date.parse(i.startTime)
      if (elapsed >= total * fraction) return i.priceSekPerKwh
    }
    return 0
  }
  const low = quantile(1 / 3),
    high = quantile(2 / 3)
  return (p) => (p <= low && p < high ? 'low' : p >= high && p > low ? 'high' : 'normal')
}
