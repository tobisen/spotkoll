import { database, type SolsmartDatabase } from '../database/database'
import {
  measurementSchema,
  recommendationSchema,
  type Measurement,
  type SavedRecommendation,
} from '../../domain/history/models'

export async function saveMeasurements(input: Measurement[], db: SolsmartDatabase = database) {
  const rows = input.map((row) => measurementSchema.parse(row))
  return db.transaction('rw', db.measurements, async () => {
    const existing = (await db.measurements.toArray()).map((row) => ({
      row: measurementSchema.parse(row),
      incoming: false,
    }))
    const combined = [...existing, ...rows.map((row) => ({ row, incoming: true }))].sort(
      (a, b) =>
        Date.parse(a.row.start) - Date.parse(b.row.start) ||
        Number(a.incoming) - Number(b.incoming),
    )
    const added: Measurement[] = []
    let duplicates = 0
    let previous: Measurement | undefined
    for (const entry of combined) {
      const row = entry.row
      if (previous && Date.parse(row.start) < Date.parse(previous.end)) {
        if (
          entry.incoming &&
          Date.parse(row.start) === Date.parse(previous.start) &&
          Date.parse(row.end) === Date.parse(previous.end) &&
          row.bought === previous.bought &&
          row.sold === previous.sold
        ) {
          duplicates++
          continue
        }
        throw new Error(
          'Mätvärden överlappar eller skiljer sig från en redan sparad period. Inget har importerats.',
        )
      }
      if (entry.incoming) added.push(row)
      previous = row
    }
    await db.measurements.bulkAdd(added)
    return { added: added.length, duplicates }
  })
}
export async function saveRecommendation(
  value: SavedRecommendation,
  db: SolsmartDatabase = database,
) {
  await db.recommendations.put(recommendationSchema.parse(value))
}
