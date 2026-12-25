import { describe, expect, it } from 'vitest'
import {
  addDays,
  dayBounds,
  intervalTime,
  stockholmDate,
  validDate,
} from '../../src/domain/spot-prices/time'
import {
  coverage,
  currentAndNext,
  priceLevels,
  pricePeriods,
  rankedPeriods,
} from '../../src/domain/spot-prices/analysis'
import { normalizePrices } from '../../src/services/api/spotPriceValidation'
import { rawIntervals, fixtureDay } from '../fixtures/prices'

describe('Stockholm calendar and duration', () => {
  it.each([
    ['2026-03-29', '2026-03-28T23:00:00Z', '2026-03-29T22:00:00Z', 23],
    ['2026-10-25', '2026-10-24T22:00:00Z', '2026-10-25T23:00:00Z', 25],
    ['2026-12-25', '2026-12-24T23:00:00Z', '2026-12-25T23:00:00Z', 24],
  ])('finds actual bounds for %s', (date, start, end, hours) => {
    expect(dayBounds(date)).toEqual({ start: Date.parse(start), end: Date.parse(end) })
    const intervals = normalizePrices(rawIntervals(start, hours * 4), date, 'SE4')
    expect(coverage(intervals, date)).toEqual({
      coveredHours: hours,
      expectedHours: hours,
      fraction: 1,
    })
  })
  it('distinguishes the repeated autumn hour by offset', () => {
    expect(intervalTime('2026-10-25T00:15:00Z')).toContain('GMT+2')
    expect(intervalTime('2026-10-25T01:15:00Z')).toContain('GMT+1')
  })
  it('rolls dates by Swedish calendar, independently of UTC midnight', () => {
    expect(stockholmDate(Date.parse('2026-06-15T22:15:00Z'))).toBe('2026-06-16')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(validDate('2026-02-30')).toBe(false)
    expect(validDate('2024-02-29')).toBe(true)
  })
})
describe('continuous price periods', () => {
  it('integrates quarter hours and includes negative and zero prices', () => {
    const intervals = normalizePrices(
      rawIntervals('2026-12-25T00:00:00+01:00', 8, 15, [1, 1, 1, 1, -1, 0, 0, 1]),
      '2026-12-25',
      'SE4',
    )
    expect(rankedPeriods(intervals, 1, 'cheap', 1)[0]?.average).toBe(0)
    expect(rankedPeriods(intervals, 1, 'expensive', 1)[0]?.average).toBe(1)
    expect(pricePeriods(intervals, 2)[0]?.average).toBe(0.5)
  })
  it('finds windows ending at an interval boundary even if the start lies inside an hourly interval', () => {
    const intervals = normalizePrices(
      [
        ...rawIntervals('2026-12-25T00:00:00+01:00', 1, 60, [2]),
        ...rawIntervals('2026-12-25T01:00:00+01:00', 1, 30, [-2]),
        ...rawIntervals('2026-12-25T01:30:00+01:00', 1, 60, [3]),
      ],
      '2026-12-25',
      'SE4',
    )
    const cheapest = rankedPeriods(intervals, 1, 'cheap', 1)[0]!
    expect(cheapest.start).toBe(Date.parse('2026-12-25T00:30:00+01:00'))
    expect(cheapest.average).toBe(0)
  })
  it('never bridges gaps and returns no period when the requested length is unavailable', () => {
    const day = fixtureDay()
    const partial = day.filter((_, n) => n % 4 !== 3)
    expect(pricePeriods(partial, 1)).toEqual([])
    expect(coverage(partial, '2026-12-25').fraction).toBe(0.75)
  })
  it('ranks distinct non-overlapping suggestions with deterministic ties', () => {
    const day = fixtureDay('2026-12-25', 'SE4', 60, [1])
    const ranked = rankedPeriods(day, 4, 'cheap')
    expect(ranked).toHaveLength(3)
    expect(ranked[0]?.start).toBe(Date.parse(day[0]!.startTime))
    expect(ranked[1]!.start - ranked[0]!.start).toBe(4 * 3_600_000)
  })
  it('supports four actual hours across the autumn clock change', () => {
    const day = fixtureDay('2026-10-25', 'SE4', 15, [0.2])
    const p = rankedPeriods(day, 4, 'cheap', 1)[0]!
    expect(p.end - p.start).toBe(4 * 3_600_000)
    expect(intervalTime(new Date(p.end).toISOString())).toContain('03:00')
  })
  it('uses a half-open current interval and never calls old prices current', () => {
    const day = fixtureDay()
    const now = Date.parse(day[1]!.startTime)
    expect(currentAndNext(day, now).current?.id).toBe(day[1]?.id)
    expect(currentAndNext(day, Date.parse('2026-12-26T14:00:00Z')).current).toBeNull()
    expect(currentAndNext(day, now).cheaper?.priceSekPerKwh).toBe(-0.1)
  })
  it('does not imply cheap or expensive when all prices are equal', () => {
    expect(priceLevels(fixtureDay('2026-12-25', 'SE4', 60, [1]))(1)).toBe('normal')
    const levels = priceLevels(fixtureDay())
    expect(levels(-0.1)).toBe('low')
    expect(levels(0.8)).toBe('high')
  })
})
