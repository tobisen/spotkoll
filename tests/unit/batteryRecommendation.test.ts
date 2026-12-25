import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import { homeSettingsSchema } from '../../src/domain/economics/settings'
import {
  recommendBattery,
  type RecommendationInterval,
} from '../../src/domain/battery/recommendation'
const hour = 3600000
function fixture() {
  const home = homeSettingsSchema.parse(installation.home)
  Object.assign(home.battery, {
    currentSoc: { amount: 20, quality: 'manual' },
    minSoc: { amount: 0, quality: 'manual' },
    maxSoc: { amount: 100, quality: 'manual' },
    usable: { amount: 10, quality: 'manual' },
    chargePower: { amount: 5, quality: 'manual' },
    dischargePower: { amount: 5, quality: 'manual' },
    roundTrip: { amount: 81, quality: 'manual' },
    wear: { amount: 0.1, quality: 'manual' },
  })
  home.household.daily = { amount: 48, quality: 'estimated' }
  const intervals: RecommendationInterval[] = [1, 4, 2, 5].map((buy, i) => ({
    start: i * hour,
    end: (i + 1) * hour,
    buy,
    sell: buy - 0.5,
    fuse: 16,
  }))
  return { home, intervals }
}
describe('battery recommendation', () => {
  it('finds profitable grid charging for home use while retaining the same SOC', () => {
    const { home, intervals } = fixture()
    const result = recommendBattery(home, intervals, 'home')
    expect(result.ok).toBe(true)
    if (!result.ok || !result.plan) throw Error('missing recommendation')
    expect(result.plan.finalSoc).toBeCloseTo(20, 8)
    expect(result.plan.input * 0.9 * 0.9).toBeCloseTo(result.plan.output)
    expect(result.plan.rows.find((r) => r.activity === 'charge-grid')?.start).toBe(0)
    expect(result.plan.rows.find((r) => r.activity === 'discharge-home')?.start).toBe(3 * hour)
    expect(result.plan.afterWear).toBeGreaterThan(0)
    expect(result.plan.output).toBeLessThanOrEqual(2)
  })
  it('selects separate conditional export with energy balance and fuse limits', () => {
    const { home, intervals } = fixture()
    intervals.forEach((i) => {
      i.fuse = 4
    })
    const result = recommendBattery(home, intervals, 'sell')
    expect(result.ok).toBe(true)
    if (!result.ok || !result.plan) throw Error('missing recommendation')
    expect(result.plan.finalSoc).toBeCloseTo(20)
    expect(result.plan.input).toBeLessThanOrEqual((4 * 230 * 3) / 1000 - 2)
    expect(result.plan.output).toBeLessThanOrEqual((4 * 230 * 3) / 1000)
  })
  it('rests for losses, zero household demand or expensive wear and handles negative prices', () => {
    const { home, intervals } = fixture()
    const flat = intervals.map((i) => ({ ...i, buy: 1 }))
    const neutral = recommendBattery(home, flat, 'home')
    expect(neutral.ok && neutral.plan).toBeNull()
    home.battery.wear = { amount: 20, quality: 'manual' }
    const expensive = recommendBattery(home, intervals, 'home')
    expect(expensive.ok && expensive.plan).toBeNull()
    home.battery.wear = null
    home.household.daily = { amount: 0, quality: 'manual' }
    const zero = recommendBattery(home, intervals, 'home')
    expect(zero.ok && zero.plan).toBeNull()
    home.household.daily.amount = 48
    intervals[0]!.buy = -3
    const negative = recommendBattery(home, intervals, 'home')
    expect(negative.ok && negative.plan?.beforeWear).toBeGreaterThan(0)
    expect(negative.ok && negative.wearKnown).toBe(false)
  })
  it('refuses incomplete prices, gaps and missing settings', () => {
    const { home, intervals } = fixture()
    home.battery.currentSoc = null
    expect(recommendBattery(home, intervals, 'home').ok).toBe(false)
    home.battery.currentSoc = { amount: 20, quality: 'manual' }
    expect(
      recommendBattery(
        home,
        intervals.filter((_, n) => n !== 1),
        'home',
      ).ok,
    ).toBe(false)
    intervals[0]!.buy = null
    expect(recommendBattery(home, intervals, 'home').ok).toBe(false)
    intervals[0]!.buy = 1
    intervals[1]!.sell = null
    expect(recommendBattery(home, intervals, 'sell').ok).toBe(false)
    expect(recommendBattery(home, intervals, 'home').ok).toBe(true)
  })
  it('uses actual interval length and separate efficiencies', () => {
    const { home, intervals } = fixture()
    home.battery.efficiencyModel = 'separate'
    home.battery.chargeEfficiency = { amount: 80, quality: 'manual' }
    home.battery.dischargeEfficiency = { amount: 50, quality: 'manual' }
    intervals.forEach((v, n) => {
      v.start = (n * hour) / 4
      v.end = ((n + 1) * hour) / 4
    })
    const result = recommendBattery(home, intervals, 'home')
    expect(result.ok).toBe(true)
    if (!result.ok || !result.plan) throw Error('missing recommendation')
    expect(result.plan.input).toBeLessThanOrEqual(5 / 4)
    expect(result.plan.output).toBeCloseTo(result.plan.input * 0.8 * 0.5)
    expect(result.plan.finalSoc).toBeCloseTo(20)
  })
})
