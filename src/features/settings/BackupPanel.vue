<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import {
  exportBackup,
  restoreBackup,
  validateBackup,
  type Backup,
} from '../../services/backup/backup'
const backup = shallowRef<Backup | null>(null)
const accepted = ref(false)
const busy = ref(false)
const message = ref('')
const error = ref('')
async function download() {
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const data = await exportBackup()
    const file = new Blob([JSON.stringify(data)], { type: 'application/json' })
    if (file.size > 100_000_000)
      throw new Error(
        'Säkerhetskopian är större än 100 MB och kan inte återställas av den här versionen.',
      )
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `solsmart-sakerhetskopia-${data.createdAt.slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    message.value = 'Säkerhetskopian har skapats. Förvara filen på en säker plats.'
  } catch (e) {
    error.value =
      e instanceof Error && e.message.startsWith('Säkerhetskopian är större')
        ? e.message
        : 'Säkerhetskopian kunde inte skapas. Kontrollera att dina lokala uppgifter går att läsa.'
  } finally {
    busy.value = false
  }
}
async function chooseFile(event: Event) {
  backup.value = null
  accepted.value = false
  error.value = ''
  message.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  busy.value = true
  try {
    if (file.size > 100_000_000) throw new Error('Filen är större än 100 MB.')
    backup.value = validateBackup(JSON.parse(await file.text()) as unknown)
  } catch {
    error.value =
      'Filen är för stor, skadad eller inte en säkerhetskopia som stöds. Inga uppgifter har ändrats.'
  } finally {
    input.value = ''
    busy.value = false
  }
}
async function restore() {
  if (!backup.value || !accepted.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await restoreBackup(backup.value)
    window.location.reload()
  } catch {
    error.value = 'Återställningen misslyckades. Dina tidigare uppgifter har behållits.'
    busy.value = false
  }
}
</script>
<template>
  <section id="backup" class="panel settings-panel" aria-labelledby="backup-title">
    <h2 id="backup-title">Säkerhetskopiera dina uppgifter</h2>
    <p>
      Ladda ner en fil med inställningar, mätvärden, sparade rekommendationer och lokala pris- och
      solprognosdata. Filen kan innehålla privata uppgifter: förvara den säkert.
    </p>
    <button class="button primary" type="button" :disabled="busy" @click="download">
      Ladda ner säkerhetskopia
    </button>
    <h3>Återställ från fil</h3>
    <p>Välj först en tidigare säkerhetskopia. Du får se innehållet innan något ändras.</p>
    <label
      >Välj säkerhetskopia<input
        type="file"
        accept=".json,application/json"
        :disabled="busy"
        @change="chooseFile"
    /></label>
    <div v-if="backup" class="notice">
      <p>
        <strong
          >Säkerhetskopia från
          {{
            new Date(backup.createdAt).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })
          }}</strong
        >
      </p>
      <p>
        {{ backup.data.measurements.length }} mätvärden ·
        {{ backup.data.recommendations.length }} rekommendationer ·
        {{ backup.data.priceDays.length }} sparade prisdygn.
      </p>
      <p>
        Inställningar: {{ backup.data.userSettings.length ? 'finns' : 'saknas' }}.
        Anläggningsuppgifter: {{ backup.data.homeSettings.length ? 'finns' : 'saknas' }}.
        Solprognoscache: {{ backup.data.solarForecast.length ? 'finns' : 'saknas' }}.
      </p>
      <p>
        <strong
          >Återställning ersätter alla nuvarande lokala inställningar, mätvärden, rekommendationer
          och sparade priser och prognoser med filens innehåll. Uppgifter som saknas i filen tas
          bort.</strong
        >
        Ladda gärna ner en säkerhetskopia först.
      </p>
      <label
        ><input v-model="accepted" type="checkbox" :disabled="busy" /> Jag förstår att nuvarande
        lokala uppgifter ersätts.</label
      >
      <button class="button primary" type="button" :disabled="!accepted || busy" @click="restore">
        {{ busy ? 'Återställer…' : 'Återställ säkerhetskopian' }}
      </button>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="error" class="warning-notice" role="alert">{{ error }}</p>
  </section>
</template>
