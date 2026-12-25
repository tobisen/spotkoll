import { z } from 'zod'

export const strategySchema = z.enum(['unknown', 'manual', 'emaldo', 'solsmart'])
export const strategyLabels = {
  unknown: 'Okänd',
  manual: 'Manuell',
  emaldo: 'Emaldo AI',
  solsmart: 'Solsmart',
} as const
const time = z.iso.datetime({ offset: true })
export const measurementSchema = z
  .object({
    id: z.string(),
    start: time,
    end: time,
    bought: z.number().finite().nonnegative().nullable(),
    sold: z.number().finite().nonnegative().nullable(),
    solar: z.number().finite().nonnegative().nullable().default(null),
    consumption: z.number().finite().nonnegative().nullable().default(null),
    batteryCharged: z.number().finite().nonnegative().nullable().default(null),
    batteryDischarged: z.number().finite().nonnegative().nullable().default(null),
    solarSelfUsed: z.number().finite().nonnegative().nullable().default(null),
    solarExport: z.number().finite().nonnegative().nullable().default(null),
    notes: z.string().trim().max(2000).default(''),
    strategy: strategySchema,
    source: z.enum(['manual', 'import']),
  })
  .refine(
    (row) =>
      Date.parse(row.end) > Date.parse(row.start) &&
      ([
        row.bought,
        row.sold,
        row.solar,
        row.consumption,
        row.batteryCharged,
        row.batteryDischarged,
        row.solarSelfUsed,
        row.solarExport,
      ].some((value) => value !== null) ||
        row.notes.length > 0 ||
        row.strategy !== 'unknown'),
  )
export type Measurement = z.infer<typeof measurementSchema>
export const recommendationSchema = z.object({
  id: z.string(),
  savedAt: time,
  area: z.enum(['SE1', 'SE2', 'SE3', 'SE4']),
  destination: z.enum(['home', 'sell']),
  startSoc: z.number().min(0).max(100),
  endSoc: z.number().min(0).max(100),
  dailyKwh: z.number().nonnegative(),
  beforeWear: z.number().finite(),
  afterWear: z.number().finite().nullable(),
  rows: z
    .array(
      z.object({
        start: z.number().finite(),
        end: z.number().finite(),
        buy: z.number().finite().nullable(),
        sell: z.number().finite().nullable(),
        activity: z.string(),
        soc: z.number().finite(),
        input: z.number().nonnegative(),
        output: z.number().nonnegative(),
      }),
    )
    .min(1),
})
export type SavedRecommendation = z.infer<typeof recommendationSchema>
