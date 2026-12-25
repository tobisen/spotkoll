import { describe, expect, it } from 'vitest'
import { priceStatistics } from '../../src/domain/calculations/priceStatistics'
import type { SpotPriceInterval } from '../../src/domain/models/energy'

const interval = (price: number, start: string, end: string): SpotPriceInterval => ({
  id: start,
  area: 'SE4',
  startTime: start,
  endTime: end,
  priceSekPerKwh: price,
  source: 'test fixture',
  fetchedAt: start,
})

describe('duration-weighted spot statistics', () => {
  it('has an explicit empty state', () => expect(priceStatistics([])).toBeNull())
  it('weights quarter and hourly intervals by elapsed time, preserving negative and zero prices', () => {
    const result = priceStatistics([
      interval(-1, '2026-06-15T00:00:00+02:00', '2026-06-15T00:15:00+02:00'),
      interval(0, '2026-06-15T00:15:00+02:00', '2026-06-15T00:30:00+02:00'),
      interval(2, '2026-06-15T00:30:00+02:00', '2026-06-15T01:30:00+02:00'),
    ])
    expect(result).toEqual({ min: -1, max: 2, average: 1.75 / 1.5, durationHours: 1.5 })
  })
  it.each([
    ['2026-03-29T00:00:00+01:00', '2026-03-30T00:00:00+02:00', 23],
    ['2026-10-25T00:00:00+02:00', '2026-10-26T00:00:00+01:00', 25],
  ])('uses actual elapsed time across daylight saving: %s', (start, end, hours) => {
    expect(priceStatistics([interval(0.5, start, end)])).toEqual({
      min: 0.5,
      max: 0.5,
      average: 0.5,
      durationHours: hours,
    })
  })
  it('does not fill missing hours with fictitious zero prices', () => {
    const result = priceStatistics([
      interval(1, '2026-06-15T00:00:00Z', '2026-06-15T01:00:00Z'),
      interval(3, '2026-06-15T10:00:00Z', '2026-06-15T11:00:00Z'),
    ])
    expect(result?.durationHours).toBe(2)
    expect(result?.average).toBe(2)
  })
  it.each([NaN, Infinity, -Infinity])('rejects invalid price %s', (price) => {
    expect(() =>
      priceStatistics([interval(price, '2026-06-15T00:00:00Z', '2026-06-15T01:00:00Z')]),
    ).toThrow()
  })
  it.each(['2026-06-15T00:00:00Z', '2026-06-14T23:00:00Z', 'invalid'])(
    'rejects invalid end time %s',
    (end) => {
      expect(() => priceStatistics([interval(1, '2026-06-15T00:00:00Z', end)])).toThrow()
    },
  )
})
