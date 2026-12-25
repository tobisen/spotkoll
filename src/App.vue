<script setup lang="ts">
import { onMounted } from 'vue'
import AppLayout from './components/layout/AppLayout.vue'
import { usePreferencesStore } from './stores/preferences'
import { useTheme } from './composables/useTheme'

const store = usePreferencesStore()
useTheme()
onMounted(() => void store.load())
</script>

<template>
  <AppLayout><RouterView /></AppLayout>
</template>
