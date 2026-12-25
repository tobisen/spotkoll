import Dexie, { type Table } from 'dexie'

export interface StoredSettings {
  id: 'preferences'
  value: unknown
}

export class SolsmartDatabase extends Dexie {
  userSettings!: Table<StoredSettings, string>

  constructor(name = 'spotkoll') {
    super(name)
    this.version(1).stores({ userSettings: '&id' })
  }
}

export const database = new SolsmartDatabase()
