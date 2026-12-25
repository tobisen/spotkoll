import Dexie, { type Table } from 'dexie'
import type { SpotPriceInterval } from '../../domain/models/energy'
import type { Measurement, SavedRecommendation } from '../../domain/history/models'
import type { PriceSnapshot } from '../api/spotPriceValidation'

export interface StoredSettings {
  id: 'preferences'
  value: unknown
}

export class SolsmartDatabase extends Dexie {
  userSettings!: Table<StoredSettings, string>
  homeSettings!: Table<{ id: 'home'; value: unknown }, string>
  spotPrices!: Table<SpotPriceInterval & { date: string }, string>
  measurements!: Table<Measurement, string>
  recommendations!: Table<SavedRecommendation, string>
  solarForecast!: Table<{ id: 'vaxjo'; value: unknown }, string>
  priceDays!: Table<Omit<PriceSnapshot, 'intervals'> & { id: string }, string>

  constructor(name = 'spotkoll') {
    super(name)
    this.version(1).stores({ userSettings: '&id' })
    this.version(2).stores({
      userSettings: '&id',
      spotPrices: '&id,[area+date],startTime',
      priceDays: '&id,[area+date]',
    })
    this.version(3).stores({ homeSettings: '&id' })
    this.version(4).stores({ measurements: '&id,start', recommendations: '&id,savedAt' })
    this.version(5).stores({ solarForecast: '&id' })
    this.version(6).stores({ measurements: '&id,start' })
  }
}

export const database = new SolsmartDatabase()
