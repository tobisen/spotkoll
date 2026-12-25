import type { HomeSettings } from '../economics/settings'

export interface SimulationInterval {
  start: number
  end: number
  buy: number | null
  sell: number | null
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
    for (const interval of ordered) {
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
      if (!chargingHours && !dischargingHours) continue
      const activeStart = Math.max(
        interval.start,
        chargingHours ? scenario.chargeStart : scenario.dischargeStart,
      )
      if (points.at(-1)!.time < activeStart)
        points.push({ time: activeStart, soc: min + (energy / full) * 100 })
      if (chargingHours) {
        const incoming = Math.max(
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
        const price = scenario.source === 'grid' ? interval.buy : interval.sell
        cost =
          incoming === 0
            ? cost
            : cost === null || !Number.isFinite(price)
              ? null
              : cost + incoming * price!
      }
      if (dischargingHours) {
        const power = Math.min(dischargePower, destination === 'home' ? household : gridPower)
        const outgoing = Math.min(power * dischargingHours, energy * dischargeEfficiency)
        const withdrawn = outgoing / dischargeEfficiency
        const fromNew = Math.min(newEnergy, withdrawn)
        newEnergy -= fromNew
        initialUsed += withdrawn - fromNew
        energy -= withdrawn
        output += outgoing
        losses += withdrawn - outgoing
        const price = destination === 'home' ? interval.buy : interval.sell
        benefit =
          outgoing === 0
            ? benefit
            : benefit === null || !Number.isFinite(price)
              ? null
              : benefit + outgoing * price!
      }
      points.push({
        time: Math.min(interval.end, dischargingHours ? scenario.dischargeEnd : scenario.chargeEnd),
        soc: min + (energy / full) * 100,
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
