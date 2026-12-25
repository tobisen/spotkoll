import type { SpotPriceInterval } from '../models/energy'

/** Weights by elapsed milliseconds, including intervals spanning DST changes. */
export function priceStatistics(intervals: readonly SpotPriceInterval[]) {
  if (!intervals.length) return null
  let weightedPrice = 0
  let durationMs = 0
  for (const interval of intervals) {
    const duration = Date.parse(interval.endTime) - Date.parse(interval.startTime)
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(interval.priceSekPerKwh)) {
      throw new Error('Prisintervallet måste ha ett ändligt pris och en positiv tidslängd.')
    }
    durationMs += duration
    weightedPrice += interval.priceSekPerKwh * duration
  }
  return {
    min: Math.min(...intervals.map((interval) => interval.priceSekPerKwh)),
    max: Math.max(...intervals.map((interval) => interval.priceSekPerKwh)),
    average: weightedPrice / durationMs,
    durationHours: durationMs / 3_600_000,
  }
}
