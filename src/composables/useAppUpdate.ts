import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'

const activationTimeout = 12_000

export function useAppUpdate() {
  const waiting = shallowRef<ServiceWorker | null>(null)
  const reloadRequired = ref(false)
  const dismissed = ref(false)
  const updating = ref(false)
  const error = ref('')
  const assetError = ref(false)
  const hasUpdate = computed(
    () => Boolean(waiting.value || reloadRequired.value) && !dismissed.value,
  )
  const workers = import.meta.env.PROD ? navigator.serviceWorker : undefined
  let registration: ServiceWorkerRegistration | undefined
  let controller = workers?.controller
  let observed: ServiceWorker | null = null
  let requested: ServiceWorker | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let checking = false
  let mounted = false
  let reloading = false

  function reload() {
    if (reloading) return
    reloading = true
    clearTimeout(timer)
    window.location.reload()
  }

  function activationFailed() {
    clearTimeout(timer)
    requested = undefined
    updating.value = false
    error.value =
      'Den nya versionen kunde inte starta. Försök igen. Dina sparade uppgifter finns kvar.'
    syncRegistration()
  }

  function onWorkerState() {
    if (requested?.state === 'activated') {
      reload()
      return
    }
    if (observed?.state === 'redundant') {
      if (requested === observed) {
        activationFailed()
        return
      }
      error.value =
        'Den nya versionen gick inte att hämta. Kontrollera internetanslutningen och försök igen.'
    }
    syncRegistration()
  }

  function syncRegistration() {
    const next = registration?.active ? registration.waiting : null
    if (next !== waiting.value) {
      waiting.value = next
      dismissed.value = false
      if (next) error.value = ''
    }
    const candidate = registration?.installing ?? next ?? requested ?? null
    if (candidate === observed) return
    observed?.removeEventListener('statechange', onWorkerState)
    observed = candidate
    observed?.addEventListener('statechange', onWorkerState)
  }

  function onControllerChange() {
    const next = workers?.controller
    if (!next || next === controller) return
    const previouslyControlled = Boolean(controller)
    controller = next
    if (requested) {
      reload()
      return
    }
    if (previouslyControlled) {
      reloadRequired.value = true
      dismissed.value = false
    }
    syncRegistration()
  }

  async function check(manual = false) {
    if (!workers || checking || updating.value) return
    checking = true
    if (manual) error.value = ''
    try {
      if (!registration || (navigator.onLine && registration.updateViaCache !== 'none')) {
        const scope = import.meta.env.BASE_URL
        const current = navigator.onLine
          ? await workers.register(`${scope}sw.js`, { scope, updateViaCache: 'none' })
          : await workers.getRegistration(scope)
        if (!mounted) return
        registration?.removeEventListener('updatefound', syncRegistration)
        registration = current
        registration?.addEventListener('updatefound', syncRegistration)
      }
      syncRegistration()
      if (navigator.onLine) {
        if (registration && !registration.installing && !registration.waiting) {
          error.value = ''
          await registration.update()
        }
        if (mounted) syncRegistration()
      } else if (manual && !waiting.value) {
        error.value = 'Anslut till internet för att leta efter en ny version.'
      }
    } catch {
      if (mounted && navigator.onLine) {
        error.value = registration
          ? 'Det gick inte att kontrollera om Solsmart har en ny version. Försök igen om en stund.'
          : 'Offlinefunktionen kunde inte starta. Försök igen när du har internetanslutning.'
      }
    } finally {
      checking = false
    }
  }

  function checkOnReturn() {
    if (document.visibilityState !== 'visible') return
    dismissed.value = false
    void check()
  }

  function onAssetsMissing() {
    assetError.value = true
    dismissed.value = false
    void check()
  }

  function applyUpdate() {
    if (updating.value || reloading) return
    const worker = registration?.waiting
    if (!worker) {
      if (reloadRequired.value) reload()
      else void check(true)
      return
    }
    updating.value = true
    error.value = ''
    requested = worker
    syncRegistration()
    timer = setTimeout(activationFailed, activationTimeout)
    try {
      worker.postMessage({ type: 'SKIP_WAITING' })
    } catch {
      activationFailed()
    }
  }

  onMounted(() => {
    mounted = true
    workers?.addEventListener('controllerchange', onControllerChange)
    document.addEventListener('visibilitychange', checkOnReturn)
    window.addEventListener('focus', checkOnReturn)
    window.addEventListener('pageshow', checkOnReturn)
    window.addEventListener('online', checkOnReturn)
    window.addEventListener('vite:preloadError', onAssetsMissing)
    void check()
  })

  onUnmounted(() => {
    mounted = false
    workers?.removeEventListener('controllerchange', onControllerChange)
    registration?.removeEventListener('updatefound', syncRegistration)
    observed?.removeEventListener('statechange', onWorkerState)
    document.removeEventListener('visibilitychange', checkOnReturn)
    window.removeEventListener('focus', checkOnReturn)
    window.removeEventListener('pageshow', checkOnReturn)
    window.removeEventListener('online', checkOnReturn)
    window.removeEventListener('vite:preloadError', onAssetsMissing)
    clearTimeout(timer)
  })

  return { hasUpdate, dismissed, updating, error, assetError, check, applyUpdate, reload }
}
