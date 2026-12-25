import { simulateBattery, type SimulationInterval } from './simulator'
import type { HomeSettings } from '../economics/settings'

export interface RecommendationInterval extends SimulationInterval {
  fuse: number | null
}
type Destination = 'home' | 'sell'

export function recommendBattery(
  home: HomeSettings,
  intervals: readonly RecommendationInterval[],
  destination: Destination,
) {
  const battery = home.battery
  const min = battery.minSoc?.amount
  const max = battery.maxSoc?.amount
  const current = battery.currentSoc?.amount
  const usable =
    battery.usable?.amount ??
    (battery.nominal && battery.depthOfDischarge
      ? (battery.nominal.amount * battery.depthOfDischarge.amount) / 100
      : null)
  const consumption =
    home.household.daily?.amount ??
    (home.household.yearly ? home.household.yearly.amount / 365 : null)
  const charge = battery.chargePower?.amount
  const discharge = battery.dischargePower?.amount
  const chargeEfficiency =
    battery.efficiencyModel === 'roundTrip'
      ? battery.roundTrip && Math.sqrt(battery.roundTrip.amount / 100)
      : battery.chargeEfficiency && battery.chargeEfficiency.amount / 100
  const dischargeEfficiency =
    battery.efficiencyModel === 'roundTrip'
      ? chargeEfficiency
      : battery.dischargeEfficiency && battery.dischargeEfficiency.amount / 100
  const missing: string[] = []
  if (current == null) missing.push('aktuell laddningsnivå')
  if (
    min == null ||
    max == null ||
    usable == null ||
    usable <= 0 ||
    min >= max ||
    (current != null && (current < min || current > max))
  )
    missing.push('kapacitet och laddningsgränser')
  if (!charge || !discharge || !chargeEfficiency || !dischargeEfficiency)
    missing.push('effekt och verkningsgrad')
  if (consumption == null || !Number.isFinite(consumption) || consumption < 0)
    missing.push('uppskattad hushållsförbrukning')
  if (current != null && !Number.isFinite(current)) missing.push('giltig laddningsnivå')
  if (
    (chargeEfficiency != null && (chargeEfficiency <= 0 || chargeEfficiency > 1)) ||
    (dischargeEfficiency != null && (dischargeEfficiency <= 0 || dischargeEfficiency > 1))
  )
    missing.push('giltig verkningsgrad')
  if (intervals.length < 2) missing.push('minst två kommande prisintervall')
  if (
    intervals.some(
      (interval, index) =>
        !Number.isFinite(interval.start) ||
        !Number.isFinite(interval.end) ||
        interval.end <= interval.start ||
        (index > 0 && interval.start !== intervals[index - 1]!.end),
    )
  )
    missing.push('sammanhängande prisunderlag')
  if (
    intervals.some(
      (interval) =>
        interval.buy === null ||
        !Number.isFinite(interval.buy) ||
        interval.fuse === null ||
        !Number.isFinite(interval.fuse) ||
        interval.fuse <= 0,
    )
  )
    missing.push('köppris eller huvudsäkring för hela perioden')
  if (
    destination === 'sell' &&
    intervals.some((interval) => interval.sell === null || !Number.isFinite(interval.sell))
  )
    missing.push('säljpris för hela perioden')
  if (
    missing.length ||
    current == null ||
    min == null ||
    max == null ||
    usable == null ||
    consumption == null ||
    !charge ||
    !discharge ||
    !chargeEfficiency ||
    !dischargeEfficiency
  )
    return { ok: false as const, missing }
  const household = consumption / 24
  const fuse = Math.min(...intervals.map((interval) => interval.fuse!))
  const gridPower = (fuse * 230 * 3) / 1000
  const chargingPower = Math.min(charge, Math.max(0, gridPower - household))
  const outputPower = Math.min(discharge, destination === 'home' ? household : gridPower)
  const full = usable / ((max - min) / 100)
  const headroom = ((max - current) / 100) * full
  let best: { first: number; last: number; target: number; profit: number } | null = null
  for (let first = 0; first < intervals.length - 1; first++) {
    const source = intervals[first]!
    const inputLimit = (chargingPower * (source.end - source.start)) / 3600000
    for (let last = first + 1; last < intervals.length; last++) {
      const sink = intervals[last]!
      const sellPrice = destination === 'home' ? sink.buy! : sink.sell!
      const outputLimit = (outputPower * (sink.end - sink.start)) / 3600000
      const stored = Math.min(
        headroom,
        inputLimit * chargeEfficiency,
        outputLimit / dischargeEfficiency,
      )
      const input = stored / chargeEfficiency
      const output = stored * dischargeEfficiency
      const profit = output * sellPrice - input * (source.buy! + (battery.wear?.amount ?? 0))
      if (profit > 1e-8 && (!best || profit > best.profit))
        best = { first, last, target: current + (stored / full) * 100, profit }
    }
  }
  if (!best)
    return { ok: true as const, plan: null, current, household, wearKnown: battery.wear !== null }
  const first = intervals[best.first]!,
    last = intervals[best.last]!
  const simulation = simulateBattery(battery, fuse, intervals, {
    currentSoc: current,
    targetSoc: best.target,
    source: 'grid',
    chargeStart: first.start,
    chargeEnd: first.end,
    dischargeStart: last.start,
    dischargeEnd: last.end,
    householdPower: household,
    solarPower: null,
    initialCost: null,
    dischargeFloorSoc: current,
  })
  if (!simulation.ok) return { ok: false as const, missing: simulation.missing }
  const plan = simulation[destination]
  if (
    Math.abs(plan.finalSoc - current) > 1e-6 ||
    plan.beforeWear === null ||
    plan.beforeWear <= 0 ||
    (plan.afterWear !== null && plan.afterWear <= 0)
  )
    return { ok: true as const, plan: null, current, household, wearKnown: battery.wear !== null }
  return { ok: true as const, plan, current, household, wearKnown: battery.wear !== null }
}
