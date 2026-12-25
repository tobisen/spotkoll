import { defineStore } from 'pinia'
import { ref } from 'vue'
import { installation } from '../config/installation'
import { homeSettingsSchema, type HomeSettings } from '../domain/economics/settings'
import { stockholmDate } from '../domain/spot-prices/time'
import { database } from '../services/database/database'

export const useHomeSettingsStore = defineStore('homeSettings', () => {
  const settings = ref(homeSettingsSchema.parse(installation.home))
  const ready = ref(false)
  const storageError = ref('')
  let writes = Promise.resolve()

  async function load() {
    try {
      const row = await database.homeSettings.get('home')
      if (row) {
        const parsed = homeSettingsSchema.safeParse(row.value)
        if (parsed.success) settings.value = parsed.data
        else
          storageError.value = 'De sparade uppgifterna om avtal och utrustning gick inte att läsa.'
      }
    } catch {
      storageError.value = 'Lokal lagring är inte tillgänglig. Du kan fortsätta under besöket.'
    } finally {
      ready.value = true
    }
  }

  async function save(next: HomeSettings) {
    const parsed = homeSettingsSchema.safeParse(next)
    if (!parsed.success) return false
    const previousUndated = settings.value.contracts.find(({ from }) => from === null)
    for (const contract of parsed.data.contracts) {
      if (!contract.from && JSON.stringify(contract) !== JSON.stringify(previousUndated)) {
        contract.observedFrom = stockholmDate()
      }
    }
    settings.value = parsed.data
    let saved = false
    writes = writes.then(async () => {
      try {
        await database.homeSettings.put({ id: 'home', value: parsed.data })
        storageError.value = ''
        saved = true
      } catch {
        storageError.value = 'Ändringarna gäller under besöket. De gick inte att spara på enheten.'
      }
    })
    await writes
    return saved
  }

  function restoreInstallation(today = stockholmDate()) {
    const local = settings.value
    const defaults = installation.home
    const from =
      today < installation.currentContract.from ? installation.currentContract.from : today
    return save({
      ...local,
      contracts: [
        ...local.contracts.filter((contract) => contract.from !== from),
        { ...installation.currentContract, from },
      ],
      battery: {
        ...defaults.battery,
        currentSoc: local.battery.currentSoc,
        wear: local.battery.wear,
        chargeEfficiency: local.battery.chargeEfficiency,
        dischargeEfficiency: local.battery.dischargeEfficiency,
      },
      batteryInstallation: {
        ...defaults.batteryInstallation,
        commissionedOn: local.batteryInstallation.commissionedOn,
      },
      inverter: defaults.inverter,
      solarInstallation: defaults.solarInstallation,
      household: { ...local.household, heating: defaults.household.heating },
    })
  }

  return { settings, ready, storageError, load, save, restoreInstallation }
})
