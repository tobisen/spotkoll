import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { z } from 'zod'
import { installation } from '../config/installation'
import { database } from '../services/database/database'

export const preferencesSchema = z.object({
  schemaVersion: z.literal(1),
  plantName: z.string().trim().min(1).max(60),
  city: z.string().trim().min(1).max(60),
  area: z.enum(['SE1', 'SE2', 'SE3', 'SE4']),
  theme: z.enum(['system', 'light', 'dark']),
  priceUnit: z.enum(['ore', 'sek']),
})

export type Preferences = z.infer<typeof preferencesSchema>
export const defaultPreferences: Preferences = {
  schemaVersion: 1,
  ...installation.location,
  theme: 'system',
  priceUnit: 'ore',
}

export const usePreferencesStore = defineStore('preferences', () => {
  const preferences = reactive<Preferences>({ ...defaultPreferences })
  const ready = ref(false)
  const storageError = ref('')
  let writeQueue = Promise.resolve()

  async function load() {
    try {
      const saved = await database.userSettings.get('preferences')
      if (saved) {
        const result = preferencesSchema.safeParse(saved.value)
        if (result.success) Object.assign(preferences, result.data)
        else storageError.value = 'Sparade inställningar kunde inte läsas. Standardvärden används.'
      }
    } catch {
      storageError.value =
        'Lokal lagring är inte tillgänglig. Ändringar sparas bara under detta besök.'
    } finally {
      ready.value = true
    }
  }

  async function save(next: Preferences): Promise<boolean> {
    const result = preferencesSchema.safeParse(next)
    if (!result.success) return false
    Object.assign(preferences, result.data)
    let success = true
    // Serialize writes so a slower earlier change cannot overwrite a later choice.
    writeQueue = writeQueue.then(async () => {
      try {
        await database.userSettings.put({ id: 'preferences', value: result.data })
        storageError.value = ''
      } catch {
        success = false
        storageError.value =
          'Inställningarna kunde inte sparas. Ändringarna gäller bara detta besök.'
      }
    })
    await writeQueue
    return success
  }

  return { preferences, ready, storageError, load, save }
})
