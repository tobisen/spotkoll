<script setup lang="ts">
import { computed, ref } from 'vue'
import { importRows, readSheets, type Sheet } from '../../services/history/import'
import { saveMeasurements } from '../../services/history/storage'
import { strategyLabels, type Measurement } from '../../domain/history/models'
const emit = defineEmits<{ saved: [] }>()
const step = ref<1 | 2 | 3>(1)
const sheets = ref<Sheet[]>([])
const selected = ref(0)
const columns = ref({ time: 0, bought: 1, sold: 2 })
const minutes = ref(60)
const strategy = ref<Measurement['strategy']>('unknown')
const error = ref('')
const message = ref('')
const busy = ref(false)
const sheet = computed(() => sheets.value[selected.value])
const headers = computed(() => sheet.value?.rows[0] ?? [])
const preview = computed(() => sheet.value?.rows.slice(1, 6) ?? [])
async function readFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  busy.value = true
  error.value = ''
  message.value = ''
  sheets.value = []
  try {
    sheets.value = await readSheets(file)
    selected.value = 0
    if (!sheets.value.length) throw Error('Filen innehåller inga blad.')
    step.value = 2
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Filen kunde inte läsas.'
  } finally {
    busy.value = false
    input.value = ''
  }
}
async function submit() {
  if (!sheet.value) return
  error.value = ''
  message.value = ''
  busy.value = true
  try {
    const rows = importRows(sheet.value.rows.slice(1), columns.value, minutes.value, strategy.value)
    if (!rows.length) throw Error('Filen innehåller inga mätvärden.')
    const result = await saveMeasurements(rows)
    message.value = `${result.added} intervall sparade, ${result.duplicates} dubbletter hoppades över.`
    emit('saved')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Importen kunde inte sparas.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="panel settings-panel">
    <h2>Importera mätvärden</h2>
    <p>
      Välj CSV eller XLSX med rubrikrad. Filen behandlas lokalt. En rad motsvarar ett tidsintervall.
      Tomma energivärden förblir okända.
    </p>
    <p v-if="step === 1" class="step-label">Steg 1 av 3 · välj fil</p>
    <label
      >Välj fil<input type="file" accept=".csv,.xlsx" :disabled="busy" @change="readFile"
    /></label>
    <p v-if="busy" role="status">Bearbetar filen…</p>
    <template v-if="sheet">
      <p class="step-label">Steg {{ step }} av 3</p>
      <div v-if="step === 2" class="form-grid">
        <label
          >Arbetsblad<select v-model.number="selected" aria-label="Arbetsblad">
            <option v-for="(item, index) in sheets" :key="index" :value="index">
              {{ item.name }}
            </option>
          </select></label
        >
        <label
          >Intervallängd<select v-model.number="minutes">
            <option :value="15">15 minuter</option>
            <option :value="60">60 minuter</option>
          </select></label
        >
        <label
          v-for="[key, title] in [
            ['time', 'Tid'],
            ['bought', 'Köpt el, kWh'],
            ['sold', 'Såld el, kWh'],
          ] as const"
          :key="key"
          >{{ title
          }}<select v-model.number="columns[key]">
            <option v-if="key !== 'time'" :value="-1">Saknas</option>
            <option v-for="(header, index) in headers" :key="index" :value="index">
              {{ String(header ?? '') || 'Kolumn ' + (index + 1) }}
            </option>
          </select></label
        >
        <label
          >Batteristrategi för filen<select v-model="strategy">
            <option v-for="(label, value) in strategyLabels" :key="value" :value="value">
              {{ label }}
            </option>
          </select></label
        >
      </div>
      <p v-if="step === 2" class="small muted">
        Tiden är intervallets början i svensk tid. Ange tidszon, till exempel +01:00, vid tvetydiga
        klockslag. Första raden är kolumnrubriker.
      </p>
      <div v-if="step === 3" class="history-scroll">
        <table>
          <caption>
            Förhandsgranskning av de första fem raderna
          </caption>
          <thead>
            <tr>
              <th v-for="(header, index) in headers" :key="index">{{ String(header ?? '') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in preview" :key="index">
              <td v-for="(_, column) in headers" :key="column">
                {{
                  row[column] instanceof Date
                    ? (row[column] as Date).toISOString().slice(0, 16).replace('T', ' ')
                    : String(row[column] ?? '')
                }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="button-row">
        <button v-if="step === 2" type="button" class="button primary" @click="step = 3">
          Nästa: granska
        </button>
        <button v-if="step === 3" type="button" class="button subtle" @click="step = 2">
          Tillbaka
        </button>
        <button
          v-if="step === 3"
          type="button"
          class="button primary"
          :disabled="busy"
          @click="submit"
        >
          Importera och spara
        </button>
      </div>
    </template>
    <p v-if="error" class="warning-notice" role="alert">{{ error }}</p>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>
<style scoped>
.history-scroll {
  overflow-x: auto;
}
th,
td {
  padding: 0.5rem;
  text-align: left;
}
</style>
