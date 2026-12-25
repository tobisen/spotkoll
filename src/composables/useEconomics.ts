import { computed, type Ref } from 'vue'
import { intervalEconomics } from '../domain/economics/prices'
import type { SpotPriceInterval } from '../domain/models/energy'
import { networkProfiles, taxProfiles } from '../services/profiles/profiles'
import { useHomeSettingsStore } from '../stores/homeSettings'

export const profiles = { network: networkProfiles, tax: taxProfiles }

export function useEconomics(intervals: Ref<SpotPriceInterval[]>) {
  const home = useHomeSettingsStore()
  return computed(() => intervalEconomics(intervals.value, home.settings, profiles))
}
