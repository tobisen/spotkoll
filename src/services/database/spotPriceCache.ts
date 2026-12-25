import type { ElectricityArea } from '../../domain/models/energy'
import { database, type SolsmartDatabase } from './database'
import { validateSnapshot, type PriceSnapshot } from '../api/spotPriceValidation'

export interface PriceCache {
  read(date: string, area: ElectricityArea): Promise<PriceSnapshot | null>
  write(snapshot: PriceSnapshot): Promise<void>
}
export class IndexedDbPriceCache implements PriceCache {
  constructor(private readonly db: SolsmartDatabase = database) {}
  async read(date: string, area: ElectricityArea) {
    return this.db.transaction('r', this.db.priceDays, this.db.spotPrices, async () => {
      const meta = await this.db.priceDays.get(`${area}:${date}`)
      if (!meta) return null
      const intervals = await this.db.spotPrices.where('[area+date]').equals([area, date]).toArray()
      return validateSnapshot({ ...meta, intervals }, date, area)
    })
  }
  async write(input: PriceSnapshot) {
    const snapshot = validateSnapshot(input, input.date, input.area)
    const { intervals, ...meta } = snapshot
    await this.db.transaction('rw', this.db.priceDays, this.db.spotPrices, async () => {
      await this.db.spotPrices.where('[area+date]').equals([meta.area, meta.date]).delete()
      await this.db.spotPrices.bulkPut(intervals.map((i) => ({ ...i, date: meta.date })))
      await this.db.priceDays.put({ ...meta, id: `${meta.area}:${meta.date}` })
    })
  }
}
