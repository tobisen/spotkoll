import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { usePreferencesStore } from './preferences'
import type { ElectricityArea, SpotPriceInterval } from '../domain/models/energy'
import type { SpotPriceProvider } from '../services/api/providers'
import {
  ElprisetjustnuProvider,
  FallbackSpotPriceProvider,
  StaticSpotPriceProvider,
} from '../services/api/spotPrices'
import { PriceError } from '../services/api/http'
import { IndexedDbPriceCache, type PriceCache } from '../services/database/spotPriceCache'
import { addDays, stockholmDate } from '../domain/spot-prices/time'
import { validateIntervals } from '../services/api/spotPriceValidation'

export const PRICE_REFRESH_MS = 15 * 60_000
export interface PriceDayState {
  intervals: SpotPriceInterval[]
  fetchedAt: string | null
  source: string
  loading: boolean
  loaded: boolean
  attemptedAt: number
  missing: boolean
  error: string
  storageError: string
  fromCache: boolean
}
const empty = (): PriceDayState => ({
  intervals: [],
  fetchedAt: null,
  source: '',
  loading: false,
  loaded: false,
  attemptedAt: 0,
  missing: false,
  error: '',
  storageError: '',
  fromCache: false,
})
const defaultProvider = () =>
  new FallbackSpotPriceProvider(
    new ElprisetjustnuProvider(),
    new StaticSpotPriceProvider(import.meta.env.BASE_URL),
  )

export function createSpotPriceStore(
  provider: SpotPriceProvider = defaultProvider(),
  cache: PriceCache = new IndexedDbPriceCache(),
  clock: () => number = Date.now,
) {
  return defineStore('spot-prices', () => {
    const settings = usePreferencesStore()
    const now = ref(clock())
    const online = ref(typeof navigator === 'undefined' || navigator.onLine)
    const days = reactive<Record<string, PriceDayState>>({})
    const selectedDate = ref<string | null>(null)
    const inFlight = new Map<string, Promise<void>>()
    const today = computed(() => stockholmDate(now.value))
    const tomorrow = computed(() => addDays(today.value, 1))
    const area = computed(() => settings.preferences.area)

    function day(date: string, requestedArea: ElectricityArea = area.value): PriceDayState {
      const key = `${requestedArea}:${date}`
      if (!days[key]) days[key] = empty()
      // Read through the reactive proxy, never return the raw assignment value.
      return days[key]!
    }
    const stale = (state: PriceDayState) =>
      !state.fetchedAt || now.value - Date.parse(state.fetchedAt) >= PRICE_REFRESH_MS

    function load(
      date: string,
      requestedArea: ElectricityArea = area.value,
      force = false,
    ): Promise<void> {
      const key = `${requestedArea}:${date}`
      const pending = inFlight.get(key)
      if (pending) return pending
      const state = day(date, requestedArea)
      if (state.loaded && clock() - state.attemptedAt < (force ? 10_000 : PRICE_REFRESH_MS))
        return Promise.resolve()
      const operation = (async () => {
        state.loading = true
        try {
          if (!state.loaded) {
            try {
              const saved = await cache.read(date, requestedArea)
              if (saved) {
                state.intervals = saved.intervals
                state.fetchedAt = saved.fetchedAt
                state.source = saved.source
                state.fromCache = true
              }
            } catch {
              state.storageError =
                'Sparade priser kunde inte läsas. Nya priser kan fortfarande hämtas.'
            }
            state.loaded = true
            if (
              !force &&
              state.fetchedAt &&
              clock() - Date.parse(state.fetchedAt) < PRICE_REFRESH_MS
            ) {
              state.attemptedAt = Date.parse(state.fetchedAt)
              return
            }
          }
          state.attemptedAt = clock()
          state.error = ''
          state.missing = false
          if (!online.value) {
            state.attemptedAt = 0
            state.error = 'Ingen internetanslutning. Bara tidigare sparade priser kan visas.'
            return
          }
          try {
            const intervals = validateIntervals(
              await provider.getPrices(date, requestedArea),
              date,
              requestedArea,
            )
            state.intervals = intervals
            state.fetchedAt = intervals[0]!.fetchedAt
            state.source = intervals[0]!.source
            state.fromCache = false
            try {
              await cache.write({
                schemaVersion: 1,
                date,
                area: requestedArea,
                source: state.source,
                fetchedAt: state.fetchedAt,
                intervals,
              })
              state.storageError = ''
            } catch {
              state.storageError = 'Priserna visas, men kunde inte sparas för offlinebruk.'
            }
          } catch (e) {
            state.missing = e instanceof PriceError && e.kind === 'missing'
            state.error = state.missing
              ? ''
              : e instanceof PriceError
                ? e.message
                : 'Priserna kunde inte hämtas eller valideras. Försök igen senare.'
          }
        } finally {
          state.loading = false
        }
      })()
      inFlight.set(key, operation)
      void operation.finally(() => inFlight.delete(key))
      return operation
    }
    async function refresh(force = false) {
      now.value = clock()
      const dates = new Set([
        today.value,
        tomorrow.value,
        ...(selectedDate.value ? [selectedDate.value] : []),
      ])
      await Promise.all([...dates].map((date) => load(date, area.value, force)))
    }
    function tick() {
      now.value = clock()
    }
    return {
      now,
      online,
      today,
      tomorrow,
      area,
      days,
      selectedDate,
      day,
      stale,
      load,
      refresh,
      tick,
    }
  })
}
export const useSpotPriceStore = createSpotPriceStore()
