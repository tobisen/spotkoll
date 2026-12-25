import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { ElectricityArea } from '../src/domain/models/energy.ts'
import type { SpotPriceProvider } from '../src/services/api/providers.ts'
import { ElprisetjustnuProvider } from '../src/services/api/spotPrices.ts'
import { validateSnapshot, type PriceSnapshot } from '../src/services/api/spotPriceValidation.ts'
import { stockholmDate, addDays } from '../src/domain/spot-prices/time.ts'
import { coverage } from '../src/domain/spot-prices/analysis.ts'

export async function fetchSnapshots(
  directory: string,
  date = stockholmDate(),
  provider: SpotPriceProvider = new ElprisetjustnuProvider(),
) {
  await mkdir(directory, { recursive: true })
  const oldest = addDays(date, -6)
  const latest = addDays(date, 1)
  // Refuse to publish a downloaded artifact with invalid snapshots.
  for (const file of await readdir(directory)) {
    const match = /^(\d{4}-\d{2}-\d{2})_(SE[1-4])\.json$/.exec(file)
    if (match) {
      validateSnapshot(
        JSON.parse(await readFile(join(directory, file), 'utf8')),
        match[1]!,
        match[2] as ElectricityArea,
      )
      if (match[1]! < oldest || match[1]! > latest) await unlink(join(directory, file))
    }
  }
  let updated = 0
  let availableToday = 0
  for (const day of [date, addDays(date, 1)]) {
    for (const area of ['SE1', 'SE2', 'SE3', 'SE4'] as const) {
      const file = join(directory, `${day}_${area}.json`)
      try {
        const intervals = await provider.getPrices(day, area)
        const snapshot: PriceSnapshot = validateSnapshot(
          {
            schemaVersion: 1,
            date: day,
            area,
            fetchedAt: intervals[0]?.fetchedAt,
            source: intervals[0]?.source,
            intervals,
          },
          day,
          area,
        )
        if (coverage(snapshot.intervals, day).fraction !== 1)
          throw new Error('Ofullständigt dygn; tidigare fil behålls.')
        await writeFile(`${file}.tmp`, JSON.stringify(snapshot))
        await rename(`${file}.tmp`, file)
        updated++
      } catch (e) {
        console.warn(
          `${day} ${area}: ${e instanceof Error ? e.message : 'Hämtning misslyckades'} Senast fungerande fil behålls.`,
        )
      }
      if (day === date) {
        try {
          const saved = validateSnapshot(JSON.parse(await readFile(file, 'utf8')), day, area)
          if (coverage(saved.intervals, day).fraction === 1) availableToday++
        } catch {
          /* Missing snapshots must not be presented as complete. */
        }
      }
    }
  }
  if (availableToday !== 4)
    throw new Error(
      'Dagens validerade priser saknas för något elområde. Ingen ny datapublicering görs.',
    )
  return { updated, availableToday }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await fetchSnapshots(process.argv[2] ?? 'price-snapshot/data/prices')
  console.log(`Validerade filer: ${result.updated} uppdaterade; dagens SE1–SE4 finns.`)
}
