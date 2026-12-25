<script setup lang="ts">
import { ref } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { Download, WifiOff } from '@lucide/vue'
import { useConnectivity } from '../../composables/useConnectivity'

const { online } = useConnectivity()
const registrationFailed = ref(false)
const updateFailed = ref(false)
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisterError() {
    registrationFailed.value = true
  },
})
async function update() {
  try {
    await updateServiceWorker(true)
  } catch {
    updateFailed.value = true
  }
}
</script>

<template>
  <div v-if="!online" class="notice offline-notice" role="status">
    <WifiOff :size="17" aria-hidden="true" /><span
      >Du är offline. Appskalet och lokala inställningar finns kvar. Priser visas för tidigare
      hämtade datum om de har sparats på enheten.</span
    >
  </div>
  <div v-if="registrationFailed" class="notice warning-notice" role="status">
    Offlinefunktionen kunde inte aktiveras. Prova att ladda om när du har internetanslutning.
  </div>
  <aside v-if="needRefresh" class="update-toast panel" aria-label="Appuppdatering" role="status">
    <Download :size="21" aria-hidden="true" />
    <div>
      <strong>En ny version finns</strong>
      <p class="small muted">
        Spara eventuella ändringar innan du laddar om. Sparad lokal data behålls.
      </p>
      <p v-if="updateFailed" role="alert">Uppdateringen misslyckades. Försök igen.</p>
      <div class="button-row">
        <button class="button primary" @click="update">Uppdatera appen</button
        ><button class="button subtle" @click="needRefresh = false">Senare</button>
      </div>
    </div>
  </aside>
</template>
