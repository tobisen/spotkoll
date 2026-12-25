import { z } from 'zod'
import { database, type SolsmartDatabase } from '../database/database'
import { preferencesSchema } from '../../stores/preferences'
import { homeSettingsSchema } from '../../domain/economics/settings'
import {
  measurementSchema,
  recommendationSchema,
  type Measurement,
  type SavedRecommendation,
} from '../../domain/history/models'
import { intervalSchema, snapshotSchema, validateSnapshot } from '../api/spotPriceValidation'
import { cachedForecast } from '../api/solarForecast'
import { validDate } from '../../domain/spot-prices/time'

const date = z.string().refine(validDate)
const userRow = z.object({ id: z.literal('preferences'), value: z.unknown() }).passthrough()
const homeRow = z.object({ id: z.literal('home'), value: z.unknown() }).passthrough()
const priceRow = intervalSchema.extend({ date }).passthrough()
const priceDayRow = snapshotSchema
  .omit({ intervals: true })
  .extend({ id: z.string(), date })
  .passthrough()
const measurement = z.custom<Measurement>((value) => measurementSchema.safeParse(value).success)
const recommendation = z.custom<SavedRecommendation>(
  (value) => recommendationSchema.safeParse(value).success,
)
const solarRow = z.object({ id: z.literal('vaxjo'), value: z.unknown() }).passthrough()
const schema = z
  .object({
    format: z.literal('solsmart-backup'),
    version: z.literal(1),
    createdAt: z.iso.datetime({ offset: true }),
    data: z
      .object({
        userSettings: z.array(userRow).max(1),
        homeSettings: z.array(homeRow).max(1),
        spotPrices: z.array(priceRow).max(2000000),
        priceDays: z.array(priceDayRow).max(50000),
        measurements: z.array(measurement).max(500000),
        recommendations: z.array(recommendation).max(50000),
        solarForecast: z.array(solarRow).max(1),
      })
      .strict(),
  })
  .strict()
export type Backup = z.infer<typeof schema>

function unique(ids: string[]) {
  if (new Set(ids).size !== ids.length) throw new Error('Säkerhetskopian innehåller dubbletter.')
}
export function validateBackup(input: unknown): Backup {
  const backup = schema.parse(input)
  const d = backup.data
  for (const row of d.userSettings) preferencesSchema.parse(row.value)
  for (const row of d.homeSettings) homeSettingsSchema.parse(row.value)
  for (const row of d.solarForecast) cachedForecast.parse(row.value)
  for (const rows of [d.spotPrices, d.priceDays, d.measurements, d.recommendations])
    unique(rows.map((row) => row.id))
  const measurements = [...d.measurements].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  if (
    measurements.some(
      (row, i) => i > 0 && Date.parse(row.start) < Date.parse(measurements[i - 1]!.end),
    )
  )
    throw new Error('Mätvärdena i säkerhetskopian överlappar.')
  const byDay = new Map<string, typeof d.spotPrices>()
  for (const row of d.spotPrices) {
    if (row.id !== `${row.area}:${Date.parse(row.startTime)}`)
      throw new Error('Ett pris har en ogiltig identifierare.')
    const key = `${row.area}:${row.date}`
    const group = byDay.get(key) ?? []
    group.push(row)
    byDay.set(key, group)
  }
  for (const row of d.priceDays) {
    const key = `${row.area}:${row.date}`
    if (row.id !== key || !byDay.has(key)) throw new Error('Prisunderlaget är ofullständigt.')
    const intervals = byDay.get(key)!
    const validated = validateSnapshot({ ...row, intervals }, row.date, row.area)
    if (validated.intervals.length !== intervals.length)
      throw new Error('Prisunderlaget innehåller dubbletter.')
    byDay.delete(key)
  }
  if (byDay.size) throw new Error('Prisunderlaget saknar dygnsinformation.')
  return backup
}

function backupTables(db: SolsmartDatabase) {
  const tables = [
    db.userSettings,
    db.homeSettings,
    db.spotPrices,
    db.priceDays,
    db.measurements,
    db.recommendations,
    db.solarForecast,
  ]
  if (
    db.tables.length !== tables.length ||
    db.tables.some((table) => !tables.some((known) => known.name === table.name))
  )
    throw new Error('Databasversionen stöds inte av säkerhetskopian.')
  return tables
}

export async function exportBackup(db: SolsmartDatabase = database): Promise<Backup> {
  const data = await db.transaction('r', backupTables(db), async () => ({
    userSettings: await db.userSettings.toArray(),
    homeSettings: await db.homeSettings.toArray(),
    spotPrices: await db.spotPrices.toArray(),
    priceDays: await db.priceDays.toArray(),
    measurements: await db.measurements.toArray(),
    recommendations: await db.recommendations.toArray(),
    solarForecast: await db.solarForecast.toArray(),
  }))
  return validateBackup({
    format: 'solsmart-backup',
    version: 1,
    createdAt: new Date().toISOString(),
    data,
  })
}

export async function restoreBackup(
  input: unknown,
  db: SolsmartDatabase = database,
): Promise<void> {
  const { data } = validateBackup(input)
  await db.transaction('rw', backupTables(db), async () => {
    await Promise.all(backupTables(db).map((table) => table.clear()))
    await db.userSettings.bulkPut(data.userSettings)
    await db.homeSettings.bulkPut(data.homeSettings)
    await db.spotPrices.bulkPut(data.spotPrices)
    await db.priceDays.bulkPut(data.priceDays)
    await db.measurements.bulkPut(data.measurements)
    await db.recommendations.bulkPut(data.recommendations)
    await db.solarForecast.bulkPut(data.solarForecast)
  })
}
