import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import { forecastDays, production, solarGroups } from '../../src/domain/solar/forecast'
import { dayBounds } from '../../src/domain/spot-prices/time'

describe('solprognos', () => {
  it('uses the installation capacity without counting it twice', () => {
    const groups = solarGroups(installation.home)
    expect(groups).toHaveLength(2)
    expect(groups.reduce((sum, group) => sum + group.capacity, 0)).toBeCloseTo(11.85)
    expect(groups.every((group) => group.assumed)).toBe(true)
    expect(groups.reduce((sum, group) => sum + production(1000, group), 0)).toBeCloseTo(9.48)
  })
  it('uses the known panel rating with each group’s panel count', () => {
    const home = structuredClone(installation.home)
    home.panels[0]!.count = { amount: 10, quality: 'manual' }
    const groups = solarGroups(home)
    expect(groups[0]?.capacity).toBeCloseTo(3.95)
    expect(groups[1]?.capacity).toBeCloseTo(7.9)
  })
  it('uses actual Stockholm day length at daylight saving and refuses incomplete days', () => {
    const bounds = dayBounds('2026-03-29')
    const hours = Array.from({ length: 23 }, (_, i) => ({
      start: bounds.start + i * 3600000,
      end: bounds.start + (i + 1) * 3600000,
      kwh: 1,
    }))
    const now = bounds.start + 3600000
    expect(forecastDays(hours, now)[0]?.total).toBe(23)
    expect(forecastDays(hours.slice(1), now)[0]?.total).toBeNull()
  })
})
