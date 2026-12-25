import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import {
  simulateBattery,
  type SimulationInterval,
  type Scenario,
} from '../../src/domain/battery/simulator'
import { homeSettingsSchema, type HomeSettings } from '../../src/domain/economics/settings'
const hour = 3600000
const battery: HomeSettings['battery'] = {
  ...homeSettingsSchema.parse(installation.home).battery,
  nominal: { amount: 10, quality: 'manual' as const },
  usable: { amount: 8, quality: 'manual' as const },
  minSoc: { amount: 10, quality: 'manual' as const },
  maxSoc: { amount: 90, quality: 'manual' as const },
  chargePower: { amount: 4, quality: 'manual' as const },
  dischargePower: { amount: 4, quality: 'manual' as const },
  roundTrip: { amount: 81, quality: 'manual' as const },
  wear: { amount: 0.1, quality: 'manual' as const },
}
const intervals: SimulationInterval[] = Array.from({ length: 8 }, (_, n) => ({
  start: n * hour,
  end: (n + 1) * hour,
  buy: n < 4 ? 1 : 3,
  sell: n < 4 ? 0.5 : 2,
}))
const scenario: Scenario = {
  currentSoc: 10,
  targetSoc: 90,
  source: 'grid',
  chargeStart: 0,
  chargeEnd: 4 * hour,
  dischargeStart: 4 * hour,
  dischargeEnd: 8 * hour,
  householdPower: 4,
  solarPower: null,
  initialCost: null,
}
function run(changes: Partial<Scenario> = {}, data = intervals, equipment = battery) {
  const result = simulateBattery(equipment, 16, data, { ...scenario, ...changes })
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error(result.missing.join(', '))
  return result
}
describe('battery simulation energy and economics', () => {
  it('uses the SOC window once and applies each conversion loss once', () => {
    const result = run()
    expect(result.capacity).toBe(8)
    expect(result.home.input).toBeCloseTo(8 / 0.9)
    expect(result.home.output).toBeCloseTo(8 * 0.9)
    expect(result.home.losses).toBeCloseTo(result.home.input - result.home.output)
    expect(result.home.finalSoc).toBeCloseTo(10)
    expect(result.home.beforeWear).toBeCloseTo(7.2 * 3 - 8 / 0.9)
    expect(result.home.afterWear).toBeCloseTo(7.2 * 3 - (8 / 0.9) * 1.1)
    expect(result.sell.benefit).toBeCloseTo(14.4)
    expect(
      run(
        {},
        intervals.map((i) => ({ ...i, buy: 10, sell: 0 })),
      ).sell.beforeWear,
    ).toBeLessThan(0)
    expect(
      run({}, intervals, {
        ...battery,
        usable: null,
        depthOfDischarge: { amount: 80, quality: 'manual' },
      }).capacity,
    ).toBe(8)
  })
  it('uses actual interval durations and caps grid charging at the remaining fuse capacity', () => {
    const data = intervals.map((i) => ({ ...i, start: i.start / 4, end: i.end / 4 }))
    const result = run(
      { householdPower: 10, chargeEnd: hour, dischargeStart: hour, dischargeEnd: 2 * hour },
      data,
    )
    expect(result.availableChargePower).toBeCloseTo(1.04)
    expect(result.home.input).toBeCloseTo(1.04)
    expect(result.requiredChargeHours).toBeCloseTo(8 / 0.9 / 1.04)
  })
  it('values solar at forgone export revenue, including negative prices', () => {
    expect(run({ source: 'solar', solarPower: 2 }).home.cost).toBeCloseTo(4)
    const negative = intervals.map((i) => ({ ...i, sell: -1, buy: -2 }))
    const result = run({ source: 'solar', solarPower: 2 }, negative)
    expect(result.home.cost).toBe(-8)
    expect(result.sell.benefit).toBeCloseTo(-6.48)
  })
  it('keeps unknown price, initial energy cost and wear unknown while accepting explicit zero', () => {
    const result = run(
      {},
      intervals.map((i) => ({ ...i, buy: null })),
      { ...battery, wear: null },
    )
    expect(result.home.cost).toBeNull()
    expect(result.home.beforeWear).toBeNull()
    expect(result.home.afterWear).toBeNull()
    expect(run({ currentSoc: 50, targetSoc: 50 }).home.beforeWear).toBeNull()
    expect(run({ currentSoc: 50, targetSoc: 50, initialCost: 0 }).home.beforeWear).toBeCloseTo(10.8)
    expect(
      run({}, intervals, { ...battery, wear: { amount: 0, quality: 'manual' } }).home.afterWear,
    ).toBeCloseTo(run().home.beforeWear!)
  })
  it('uses separate efficiencies, preserves reserves and reports residual energy', () => {
    const result = run({ householdPower: 0.5 }, intervals, {
      ...battery,
      efficiencyModel: 'separate',
      chargeEfficiency: { amount: 80, quality: 'manual' },
      dischargeEfficiency: { amount: 50, quality: 'manual' },
    })
    expect(result.home.input).toBeCloseTo(10)
    expect(result.home.output).toBeCloseTo(2)
    expect(result.home.remainingAddedKwh).toBeCloseTo(4)
    expect(result.home.finalSoc).toBeCloseTo(50)
    expect(result.sell.finalSoc).toBeCloseTo(10)
  })
  it('rejects unknown limits, invalid levels, overlapping windows and price gaps', () => {
    for (const change of [
      { currentSoc: null },
      { targetSoc: 100 },
      { dischargeStart: hour },
      { householdPower: null },
    ]) {
      expect(simulateBattery(battery, 16, intervals, { ...scenario, ...change }).ok).toBe(false)
    }
    expect(simulateBattery(battery, null, intervals, scenario).ok).toBe(false)
    expect(
      simulateBattery(
        battery,
        16,
        intervals.filter((_, n) => n !== 1),
        scenario,
      ).ok,
    ).toBe(false)
    expect(simulateBattery(battery, 16, [...intervals, intervals[1]!], scenario).ok).toBe(false)
    expect(run({ householdPower: 12 }).home.input).toBe(0)
  })
})
