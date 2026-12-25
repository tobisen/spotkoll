<script setup lang="ts">
import { Download, WifiOff } from '@lucide/vue'
import { useAppUpdate } from '../../composables/useAppUpdate'
import { useConnectivity } from '../../composables/useConnectivity'

const { online } = useConnectivity()
const { hasUpdate, dismissed, updating, error, assetError, check, applyUpdate, reload } =
  useAppUpdate()
</script>

<template>
  <div v-if="!online" class="notice offline-notice" role="status">
    <WifiOff :size="17" aria-hidden="true" /><span
      >Du är offline. Appskalet och lokala inställningar finns kvar. Priser visas för tidigare
      hämtade datum om de har sparats på enheten.</span
    >
  </div>
  <div v-if="assetError && !hasUpdate" class="notice warning-notice">
    <p role="status">
      En del av appen gick inte att läsa in. Anslut till internet och ladda om appen. Dina sparade
      uppgifter finns kvar.
    </p>
    <button class="button subtle" @click="reload">Ladda om appen</button>
  </div>
  <div v-if="error && !hasUpdate" class="notice warning-notice">
    <p role="status">{{ error }}</p>
    <button class="button subtle" @click="check(true)">Försök igen</button>
  </div>
  <aside v-if="hasUpdate" class="update-toast panel" aria-label="Appuppdatering">
    <Download :size="21" aria-hidden="true" />
    <div>
      <strong role="status">En ny version av Solsmart finns tillgänglig.</strong>
      <p class="small muted">
        Spara eventuella ändringar först. Appen laddas om och dina sparade uppgifter finns kvar.
      </p>
      <p v-if="updating" role="status">Uppdaterar Solsmart…</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="button-row">
        <button class="button primary" :disabled="updating" @click="applyUpdate">
          Uppdatera nu
        </button>
        <button class="button subtle" :disabled="updating" @click="dismissed = true">Senare</button>
      </div>
    </div>
  </aside>
</template>
