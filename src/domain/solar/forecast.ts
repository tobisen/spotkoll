import type { HomeSettings } from '../economics/settings'
import { addDays, dayBounds, stockholmDate } from '../spot-prices/time'

export interface SolarGroup {
  capacity: number
  tilt: number
  azimuth: number
  losses: number
  inverter: number | null
  assumed: boolean
}
export interface SolarHour {
  start: number
  end: number
  kwh: number
}
const directions: Record<string, number> = {
  syd: 0,
  söder: 0,
  sydost: -45,
  sydöst: -45,
  öst: -90,
  öster: -90,
  ost: -90,
  nordost: -135,
  nordöst: -135,
  norr: 180,
  nord: 180,
  nordväst: 135,
  väst: 90,
  väster: 90,
  sydväst: 45,
}

export function solarGroups(home: HomeSettings): SolarGroup[] {
  const panels = home.panels.length ? home.panels : []
  const total = home.solarInstallation.capacityKwp
  if (!panels.length)
    return total
      ? [{ capacity: total, tilt: 35, azimuth: 0, losses: 20, inverter: null, assumed: true }]
      : []
  const capacities = panels.map((p) => {
    const watts = p.watts?.amount ?? home.solarInstallation.panelWatts
    return (
      p.capacity?.amount ?? (p.count && watts !== null ? (p.count.amount * watts) / 1000 : null)
    )
  })
  const missing = capacities.filter((x) => x === null).length
  const remaining =
    total === null ? null : total - capacities.reduce<number>((s, x) => s + (x ?? 0), 0)
  if (missing && (remaining === null || remaining < 0)) return []
  return panels.map((p, i) => {
    const direction = directions[p.orientation.toLocaleLowerCase('sv-SE').trim()]
    return {
      capacity: capacities[i] ?? (remaining ?? 0) / missing,
      tilt: p.tilt?.amount ?? 35,
      azimuth: direction ?? 0,
      losses: p.losses?.amount ?? 20,
      inverter: p.inverter?.amount ?? null,
      assumed:
        capacities[i] === null || p.tilt === null || direction === undefined || p.losses === null,
    }
  })
}

export function production(radiation: number, group: SolarGroup): number {
  const power = ((group.capacity * Math.max(0, radiation)) / 1000) * (1 - group.losses / 100)
  return Math.max(0, group.inverter === null ? power : Math.min(power, group.inverter))
}
export function forecastDays(hours: SolarHour[], now = Date.now()) {
  const today = stockholmDate(now)
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i)
    const bounds = dayBounds(date)
    const intervals = hours.filter((h) => h.start >= bounds.start && h.end <= bounds.end)
    const complete =
      intervals.length > 0 &&
      intervals[0]?.start === bounds.start &&
      intervals.at(-1)?.end === bounds.end &&
      intervals.every((h, j) => !j || intervals[j - 1]?.end === h.start)
    return {
      date,
      intervals,
      total: complete ? intervals.reduce((sum, h) => sum + h.kwh, 0) : null,
    }
  })
}
