import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useHomeSettingsStore } from './homeSettings'
import { useSpotPriceStore } from './spotPrices'
import { forecastDays, solarGroups, type SolarHour } from '../domain/solar/forecast'
import { cachedForecast, OpenMeteoSolarProvider } from '../services/api/solarForecast'
import { database } from '../services/database/database'

export const useSolarForecastStore = defineStore('solarForecast', () => {
  const home = useHomeSettingsStore()
  const prices = useSpotPriceStore()
  const hours = ref<SolarHour[]>([])
  const fetchedAt = ref<string | null>(null)
  const loading = ref(false)
  const error = ref('')
  const fromCache = ref(false)
  const groups = computed(() => solarGroups(home.settings))
  const days = computed(() => forecastDays(hours.value, prices.now))
  let sequence = 0
  async function load(force = false) {
    if (!home.ready) return
    const id = ++sequence
    const signature = JSON.stringify(groups.value)
    hours.value = []
    fetchedAt.value = null
    error.value = ''
    fromCache.value = false
    if (!groups.value.length || groups.value.every((g) => g.capacity <= 0)) {
      error.value =
        'Kontrollera panelernas totala effekt och effekten för varje takyta i Inställningar för att få en prognos.'
      return
    }
    loading.value = true
    try {
      try {
        const row = await database.solarForecast.get('vaxjo')
        const parsed = cachedForecast.safeParse(row?.value)
        if (id !== sequence) return
        if (parsed.success && parsed.data.signature === signature) {
          hours.value = parsed.data.hours
          fetchedAt.value = parsed.data.fetchedAt
          fromCache.value = true
        }
      } catch {
        /* Lagringen kan vara otillgänglig utan att prognosen blockeras. */
      }
      if (
        !force &&
        fetchedAt.value &&
        Date.now() - Date.parse(fetchedAt.value) < 60 * 60_000 &&
        days.value.every((d) => d.total !== null)
      )
        return
      const result = await new OpenMeteoSolarProvider().getForecast(groups.value)
      if (id !== sequence) return
      if (!result.length) throw new Error('Tom prognos')
      hours.value = result
      fetchedAt.value = new Date().toISOString()
      fromCache.value = false
      try {
        await database.solarForecast.put({
          id: 'vaxjo',
          value: { id: 'vaxjo', signature, fetchedAt: fetchedAt.value, hours: result },
        })
      } catch {
        /* Prognosen kan visas under besöket. */
      }
    } catch {
      if (id === sequence)
        error.value = hours.value.length
          ? 'Kunde inte uppdatera. Senast sparade prognos visas.'
          : 'Solprognosen är inte tillgänglig. Försök igen när du har internet.'
    } finally {
      if (id === sequence) loading.value = false
    }
  }
  watch(
    () => [home.ready, JSON.stringify(groups.value)],
    () => {
      void load()
    },
    { immediate: true },
  )
  watch(
    () => [Math.floor(prices.now / 3_600_000), prices.online],
    () => {
      if (
        home.ready &&
        prices.online &&
        !loading.value &&
        (!fetchedAt.value || prices.now - Date.parse(fetchedAt.value) >= 3_600_000)
      )
        void load()
    },
  )
  return { hours, days, groups, fetchedAt, loading, error, fromCache, load }
})
