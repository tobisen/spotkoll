import { onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { usePreferencesStore } from '../stores/preferences'

export const resolvedTheme = ref<'light' | 'dark'>('light')

export function useTheme() {
  const store = usePreferencesStore()
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(media.matches)
  const updateSystem = (event: MediaQueryListEvent) => (systemDark.value = event.matches)
  onMounted(() => media.addEventListener('change', updateSystem))
  onUnmounted(() => media.removeEventListener('change', updateSystem))
  watchEffect(() => {
    const dark =
      store.preferences.theme === 'dark' ||
      (store.preferences.theme === 'system' && systemDark.value)
    resolvedTheme.value = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = resolvedTheme.value
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  })
}
