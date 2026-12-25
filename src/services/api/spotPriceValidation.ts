import { z } from 'zod'
import type { ElectricityArea, SpotPriceInterval } from '../../domain/models/energy'
import { dayBounds } from '../../domain/spot-prices/time.ts'

const timestamp = z.iso.datetime({ offset: true })
export const rawPriceSchema = z
  .array(
    z.object({
      SEK_per_kWh: z.number().finite(),
      EUR_per_kWh: z.number().finite().optional(),
      EXR: z.number().finite().positive().optional(),
      time_start: timestamp,
      time_end: timestamp,
    }),
  )
  .min(1)
  .max(400)
export const intervalSchema = z.object({
  id: z.string(),
  area: z.enum(['SE1', 'SE2', 'SE3', 'SE4']),
  startTime: timestamp,
  endTime: timestamp,
  priceSekPerKwh: z.number().finite(),
  source: z.string().min(1).max(300),
  fetchedAt: timestamp,
})
export const snapshotSchema = z.object({
  schemaVersion: z.literal(1),
  date: z.string(),
  area: z.enum(['SE1', 'SE2', 'SE3', 'SE4']),
  fetchedAt: timestamp,
  source: z.string().min(1).max(300),
  intervals: z.array(intervalSchema).min(1).max(400),
})
export type PriceSnapshot = z.infer<typeof snapshotSchema>

export function validateIntervals(
  input: unknown,
  date: string,
  area: ElectricityArea,
): SpotPriceInterval[] {
  const intervals = z.array(intervalSchema).min(1).max(400).parse(input)
  const bounds = dayBounds(date)
  const unique = new Map<string, SpotPriceInterval>()
  for (const i of intervals) {
    const start = Date.parse(i.startTime),
      end = Date.parse(i.endTime)
    if (i.area !== area || start < bounds.start || end > bounds.end || end <= start)
      throw new Error('Prisintervallet tillhör fel dygn eller har ogiltig längd.')
    const normalized = {
      ...i,
      startTime: new Date(start).toISOString(),
      endTime: new Date(end).toISOString(),
      id: `${area}:${start}`,
    }
    const previous = unique.get(normalized.id)
    if (
      previous &&
      (previous.endTime !== normalized.endTime ||
        previous.priceSekPerKwh !== normalized.priceSekPerKwh)
    )
      throw new Error('Motstridiga dubbletter i prisdata.')
    unique.set(normalized.id, normalized)
  }
  const sorted = [...unique.values()].sort(
    (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime),
  )
  if (
    sorted.some(
      (i, index) => index > 0 && Date.parse(i.startTime) < Date.parse(sorted[index - 1]!.endTime),
    )
  )
    throw new Error('Överlappande prisintervall.')
  return sorted
}

export function normalizePrices(
  input: unknown,
  date: string,
  area: ElectricityArea,
  fetchedAt = new Date().toISOString(),
): SpotPriceInterval[] {
  const raw = rawPriceSchema.parse(input)
  return validateIntervals(
    raw.map((i) => ({
      id: '',
      area,
      startTime: i.time_start,
      endTime: i.time_end,
      priceSekPerKwh: i.SEK_per_kWh,
      source: 'Elpriset just nu',
      fetchedAt,
    })),
    date,
    area,
  )
}
export function validateSnapshot(
  input: unknown,
  date: string,
  area: ElectricityArea,
): PriceSnapshot {
  const snapshot = snapshotSchema.parse(input)
  if (
    snapshot.date !== date ||
    snapshot.area !== area ||
    Date.parse(snapshot.fetchedAt) > Date.now() + 300_000
  )
    throw new Error('Fel datum, område eller framtida hämtningstid i prisfilen.')
  const intervals = validateIntervals(snapshot.intervals, date, area)
  if (intervals.some((i) => i.fetchedAt !== snapshot.fetchedAt || i.source !== snapshot.source))
    throw new Error('Prisfilens metadata stämmer inte.')
  return { ...snapshot, intervals }
}
