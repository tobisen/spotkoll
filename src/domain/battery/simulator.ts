import type { HomeSettings } from '../economics/settings'
import { dayBounds, stockholmDate } from '../spot-prices/time'

export interface SimulationInterval {
  start: number
  end: number
  buy: number | null
  sell: number | null
  spot?: number | null
}
export interface SimulationRow extends SimulationInterval {
  dataKind: 'simulated'
  activity: 'charge-grid' | 'charge-solar' | 'discharge-home' | 'discharge-sell' | 'idle'
  soc: number
  storedKwh: number
  input: number
  output: number
  consumption: number
  gridImport: number
  gridExport: number
  baselineImport: number
  baselineExport: number
  baselineCost: number | null
  electricityCost: number | null
  initialValue: number | null
  beforeWear: number | null
  afterWear: number | null
}

const sumKnown = (values: readonly (number | null)[]) =>
  values.some((value) => value === null)
    ? null
    : values.reduce<number>((sum, value) => sum + value!, 0)
const priced = (energy: number, price: number | null) =>
  energy === 0 ? 0 : price === null || !Number.isFinite(price) ? null : energy * price
const difference = (first: number | null, second: number | null) =>
  first === null || second === null ? null : first - second

export function summarizeSimulationDays(rows: readonly SimulationRow[]) {
  const grouped = new Map<string, SimulationRow[]>()
  for (const row of rows) {
    const date = stockholmDate(row.start)
    const group = grouped.get(date) ?? []
    group.push(row)
    grouped.set(date, group)
  }
  return [...grouped].map(([date, group]) => {
    const bounds = dayBounds(date)
    const hours = group.reduce((sum, row) => sum + (row.end - row.start) / 3600000, 0)
    const expectedHours = (bounds.end - bounds.start) / 3600000
    return {
      date,
      hours,
      expectedHours,
      complete: Math.abs(hours - expectedHours) < 1e-9,
      consumption: group.reduce((sum, row) => sum + row.consumption, 0),
      input: group.reduce((sum, row) => sum + row.input, 0),
      output: group.reduce((sum, row) => sum + row.output, 0),
      gridImport: group.reduce((sum, row) => sum + row.gridImport, 0),
      gridExport: group.reduce((sum, row) => sum + row.gridExport, 0),
      baselineImport: group.reduce((sum, row) => sum + row.baselineImport, 0),
      baselineCost: sumKnown(group.map((row) => row.baselineCost)),
      electricityCost: sumKnown(group.map((row) => row.electricityCost)),
      initialValue: sumKnown(group.map((row) => row.initialValue)),
      beforeWear: sumKnown(group.map((row) => row.beforeWear)),
      afterWear: sumKnown(group.map((row) => row.afterWear)),
    }
  })
}
export interface Scenario {
  currentSoc: number | null
  targetSoc: number | null
  source: 'grid' | 'solar'
  chargeStart: number
  chargeEnd: number
  dischargeStart: number
  dischargeEnd: number
  householdPower: number | null
  solarPower: number | null
  initialCost: number | null
  dischargeFloorSoc?: number
}

export function simulateBattery(
  battery: HomeSettings['battery'],
  fuseAmps: number | null,
  intervals: readonly SimulationInterval[],
  scenario: Scenario,
) {
  const missing: string[] = []
  const required = (value: number | null | undefined, label: string) => {
    if (value == null || !Number.isFinite(value)) missing.push(label)
    return value ?? 0
  }
  const min = required(battery.minSoc?.amount, 'Lägsta laddningsnivå')
  const max = required(battery.maxSoc?.amount, 'Högsta laddningsnivå')
  const span = (max - min) / 100
  // Usable capacity already describes the configured SOC window.
  const capacity = battery.usable
    ? battery.usable.amount
    : battery.nominal && battery.depthOfDischarge
      ? (battery.nominal.amount * battery.depthOfDischarge.amount) / 100
      : required(null, 'Användbar kapacitet eller nominell kapacitet och urladdningsdjup')
  const full = capacity / span
  const current = required(scenario.currentSoc, 'Aktuell laddningsnivå')
  const target = required(scenario.targetSoc, 'Önskad laddningsnivå')
  const chargePower = required(battery.chargePower?.amount, 'Laddningseffekt')
  const dischargePower = required(battery.dischargePower?.amount, 'Urladdningseffekt')
  const fuse = required(fuseAmps, 'Huvudsäkring')
  const household = required(scenario.householdPower, 'Hushållets samtidiga effektbehov')
  const solar =
    scenario.source === 'solar' ? required(scenario.solarPower, 'Tillgängligt solelöverskott') : 0
  const chargeEfficiency =
    battery.efficiencyModel === 'roundTrip'
      ? Math.sqrt(required(battery.roundTrip?.amount, 'Rundreseverkningsgrad') / 100)
      : required(battery.chargeEfficiency?.amount, 'Laddningsverkningsgrad') / 100
  const dischargeEfficiency =
    battery.efficiencyModel === 'roundTrip'
      ? chargeEfficiency
      : required(battery.dischargeEfficiency?.amount, 'Urladdningsverkningsgrad') / 100
  const times = [
    scenario.chargeStart,
    scenario.chargeEnd,
    scenario.dischargeStart,
    scenario.dischargeEnd,
  ]
  if (
    !times.every(Number.isFinite) ||
    scenario.chargeStart >= scenario.chargeEnd ||
    scenario.dischargeStart >= scenario.dischargeEnd ||
    scenario.chargeEnd > scenario.dischargeStart
  )
    missing.push('Välj en laddningsperiod följd av en urladdningsperiod')
  if (
    ![min, max, capacity, chargeEfficiency, dischargeEfficiency].every(Number.isFinite) ||
    min < 0 ||
    max > 100 ||
    span <= 0 ||
    capacity <= 0 ||
    current < min ||
    current > max ||
    target < current ||
    target > max ||
    (scenario.dischargeFloorSoc != null &&
      (!Number.isFinite(scenario.dischargeFloorSoc) ||
        scenario.dischargeFloorSoc < min ||
        scenario.dischargeFloorSoc > current)) ||
    chargeEfficiency <= 0 ||
    chargeEfficiency > 1 ||
    dischargeEfficiency <= 0 ||
    dischargeEfficiency > 1 ||
    chargePower <= 0 ||
    dischargePower <= 0 ||
    fuse <= 0 ||
    household < 0 ||
    solar < 0 ||
    (scenario.initialCost !== null && !Number.isFinite(scenario.initialCost))
  )
    missing.push('Kontrollera kapacitet, nivåer, effekt och verkningsgrad')
  const ordered = [...intervals].sort((a, b) => a.start - b.start)
  if (
    ordered.some(
      (interval, index) =>
        !Number.isFinite(interval.start) ||
        !Number.isFinite(interval.end) ||
        interval.end <= interval.start ||
        (index > 0 && interval.start < ordered[index - 1]!.end),
    )
  )
    missing.push('Prisperioderna innehåller ogiltiga tider eller överlapp')
  for (const [start, end] of [
    [scenario.chargeStart, scenario.chargeEnd],
    [scenario.dischargeStart, scenario.dischargeEnd],
  ] as const) {
    let cursor = start
    let first = true
    for (const interval of ordered.filter((i) => i.end > start && i.start < end)) {
      if (
        interval.start > cursor ||
        (interval.start < cursor && !first) ||
        !Number.isFinite(interval.start) ||
        !Number.isFinite(interval.end) ||
        interval.end <= interval.start
      ) {
        missing.push('Prisperioderna innehåller luckor eller överlapp')
        break
      }
      first = false
      cursor = Math.min(end, interval.end)
    }
    if (cursor !== end) missing.push('Priser saknas i vald period')
  }
  if (missing.length) return { ok: false as const, missing: [...new Set(missing)] }
  const gridPower = (fuse * 230 * 3) / 1000
  const availableChargePower = Math.min(
    chargePower,
    scenario.source === 'solar' ? solar : Math.max(0, gridPower - household),
  )
  const initialEnergy = ((current - min) / 100) * full
  const targetEnergy = ((target - min) / 100) * full
  const dischargeFloor = (((scenario.dischargeFloorSoc ?? min) - min) / 100) * full
  // Split at scenario boundaries and local midnight, retaining actual durations and prices.
  const segments = ordered.flatMap((interval) => {
    const edges = new Set([interval.start, interval.end])
    for (const time of times) if (time > interval.start && time < interval.end) edges.add(time)
    let midnight = dayBounds(stockholmDate(interval.start)).end
    while (midnight < interval.end) {
      edges.add(midnight)
      midnight = dayBounds(stockholmDate(midnight)).end
    }
    const sorted = [...edges].sort((a, b) => a - b)
    return sorted
      .slice(0, -1)
      .map((start, index) => ({ ...interval, start, end: sorted[index + 1]! }))
  })

  function run(destination: 'sell' | 'home') {
    let energy = initialEnergy
    let input = 0,
      output = 0,
      cost: number | null = 0,
      benefit: number | null = 0
    let losses = 0,
      chargeHours = 0,
      newEnergy = 0,
      initialUsed = 0
    const points = [{ time: scenario.chargeStart, soc: current }]
    const rows: SimulationRow[] = []
    for (const interval of segments) {
      const chargingHours =
        Math.max(
          0,
          Math.min(interval.end, scenario.chargeEnd) -
            Math.max(interval.start, scenario.chargeStart),
        ) / 3600000
      const dischargingHours =
        Math.max(
          0,
          Math.min(interval.end, scenario.dischargeEnd) -
            Math.max(interval.start, scenario.dischargeStart),
        ) / 3600000
      let incoming = 0,
        outgoing = 0,
        usedInitial = 0
      const activeStart = Math.max(
        interval.start,
        chargingHours ? scenario.chargeStart : scenario.dischargeStart,
      )
      if ((chargingHours || dischargingHours) && points.at(-1)!.time < activeStart)
        points.push({ time: activeStart, soc: min + (energy / full) * 100 })
      if (chargingHours) {
        incoming = Math.max(
          0,
          Math.min(
            availableChargePower * chargingHours,
            (targetEnergy - energy) / chargeEfficiency,
          ),
        )
        const stored = incoming * chargeEfficiency
        energy += stored
        newEnergy += stored
        input += incoming
        losses += incoming - stored
        chargeHours += availableChargePower > 0 ? incoming / availableChargePower : 0
      }
      if (dischargingHours) {
        const power = Math.min(dischargePower, destination === 'home' ? household : gridPower)
        outgoing = Math.min(
          power * dischargingHours,
          Math.max(0, energy - dischargeFloor) * dischargeEfficiency,
        )
        const withdrawn = outgoing / dischargeEfficiency
        const fromNew = Math.min(newEnergy, withdrawn)
        newEnergy -= fromNew
        usedInitial = withdrawn - fromNew
        initialUsed += usedInitial
        energy -= withdrawn
        output += outgoing
        losses += withdrawn - outgoing
      }
      if (chargingHours || dischargingHours)
        points.push({
          time: Math.min(
            interval.end,
            dischargingHours ? scenario.dischargeEnd : scenario.chargeEnd,
          ),
          soc: min + (energy / full) * 100,
        })
      const consumption = (household * (interval.end - interval.start)) / 3600000
      const baselineExport = solar * chargingHours
      // Solar surplus is available after the household has used its direct solar supply.
      const baselineImport = Math.max(
        0,
        consumption - (scenario.source === 'solar' ? household * chargingHours : 0),
      )
      const gridImport = Math.max(
        0,
        baselineImport +
          (scenario.source === 'grid' ? incoming : 0) -
          (destination === 'home' ? outgoing : 0),
      )
      const gridExport = Math.max(
        0,
        baselineExport -
          (scenario.source === 'solar' ? incoming : 0) +
          (destination === 'sell' ? outgoing : 0),
      )
      const baselineCost = difference(
        priced(baselineImport, interval.buy),
        priced(baselineExport, interval.sell),
      )
      const electricityCost = difference(
        priced(gridImport, interval.buy),
        priced(gridExport, interval.sell),
      )
      const initialValue = usedInitial < 1e-9 ? 0 : priced(usedInitial, scenario.initialCost)
      const rowCost = priced(incoming, scenario.source === 'grid' ? interval.buy : interval.sell)
      const rowBenefit = priced(outgoing, destination === 'home' ? interval.buy : interval.sell)
      cost = sumKnown([cost, rowCost])
      benefit = sumKnown([benefit, rowBenefit])
      const beforeWear = difference(difference(rowBenefit, rowCost), initialValue)
      const afterWear = difference(beforeWear, battery.wear ? incoming * battery.wear.amount : null)
      rows.push({
        ...interval,
        dataKind: 'simulated',
        activity:
          incoming > 1e-9
            ? scenario.source === 'grid'
              ? 'charge-grid'
              : 'charge-solar'
            : outgoing > 1e-9
              ? destination === 'home'
                ? 'discharge-home'
                : 'discharge-sell'
              : 'idle',
        soc: min + (energy / full) * 100,
        storedKwh: energy,
        input: incoming,
        output: outgoing,
        consumption,
        gridImport,
        gridExport,
        baselineImport,
        baselineExport,
        baselineCost,
        electricityCost,
        initialValue,
        beforeWear,
        afterWear,
      })
    }
    const initialValue =
      initialUsed < 1e-9
        ? 0
        : scenario.initialCost === null
          ? null
          : initialUsed * scenario.initialCost
    const beforeWear =
      cost === null || benefit === null || initialValue === null
        ? null
        : benefit - cost - initialValue
    const wear = battery.wear ? input * battery.wear.amount : null
    return {
      input,
      output,
      cost,
      benefit,
      losses,
      chargeHours,
      initialUsed,
      initialValue,
      remainingAddedKwh: newEnergy,
      finalSoc: min + (energy / full) * 100,
      points,
      rows,
      days: summarizeSimulationDays(rows),
      beforeWear,
      afterWear: beforeWear === null || wear === null ? null : beforeWear - wear,
      wear,
      breakEven:
        output > 0 && cost !== null && initialValue !== null
          ? (cost + initialValue) / output
          : null,
    }
  }
  return {
    ok: true as const,
    capacity,
    gridPower,
    availableChargePower,
    requiredChargeHours:
      targetEnergy > initialEnergy && availableChargePower === 0
        ? null
        : (targetEnergy - initialEnergy) / (availableChargePower * chargeEfficiency || 1),
    sell: run('sell'),
    home: run('home'),
  }
}
