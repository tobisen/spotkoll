<script setup lang="ts">
import { onMounted } from 'vue'
import AppLayout from './components/layout/AppLayout.vue'
import { usePreferencesStore } from './stores/preferences'
import { useHomeSettingsStore } from './stores/homeSettings'
import { useTheme } from './composables/useTheme'
import { usePriceRefresh } from './composables/usePriceRefresh'

const store = usePreferencesStore()
const home = useHomeSettingsStore()
useTheme()
usePriceRefresh()
onMounted(() => {
  void store.load()
  void home.load()
})
</script>

<template>
  <AppLayout><RouterView /></AppLayout>
</template>
