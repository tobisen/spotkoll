import { onMounted, onUnmounted, watch } from 'vue'
import { usePreferencesStore } from '../stores/preferences'
import { useSpotPriceStore } from '../stores/spotPrices'

export function usePriceRefresh() {
  const prices = useSpotPriceStore()
  const preferences = usePreferencesStore()
  let timer: ReturnType<typeof setInterval> | undefined
  const refreshIfVisible = (force = false) => {
    prices.tick()
    prices.online = navigator.onLine
    if (preferences.ready && document.visibilityState === 'visible') void prices.refresh(force)
  }
  const visibility = () => refreshIfVisible()
  const connectivity = () => refreshIfVisible(navigator.onLine)
  watch(
    () => [preferences.ready, preferences.preferences.area],
    () => refreshIfVisible(),
  )
  onMounted(() => {
    timer = setInterval(visibility, 30_000)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('online', connectivity)
    window.addEventListener('offline', connectivity)
    // Load local cache even when offline.
    if (preferences.ready) void prices.refresh()
  })
  onUnmounted(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('online', connectivity)
    window.removeEventListener('offline', connectivity)
  })
}
