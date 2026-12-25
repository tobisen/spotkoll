<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { database } from '../../services/database/database'
import {
  measurementSchema,
  recommendationSchema,
  strategyLabels,
  type Measurement,
  type SavedRecommendation,
} from '../../domain/history/models'
import { energy, parseTime } from '../../services/history/import'
import { saveMeasurements } from '../../services/history/storage'
import { priceMeasurements, aggregateHistory, periodKey } from '../../domain/history/economics'
import { addDays, dayBounds, stockholmDate, validDate } from '../../domain/spot-prices/time'
import { profiles, useEconomics } from '../../composables/useEconomics'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { usePreferencesStore } from '../../stores/preferences'
import { number } from '../../utils/format'
import ContextHelp from '../../components/common/ContextHelp.vue'
import PriceChart from '../../components/charts/PriceChart.vue'
import PriceDayNotice from '../spot-prices/PriceDayNotice.vue'
import HistoryImport from './HistoryImport.vue'
import StrategyComparison from './StrategyComparison.vue'
const home = useHomeSettingsStore()
const prices = useSpotPriceStore()
const preferences = usePreferencesStore()
const start = ref(addDays(stockholmDate(), -6))
const end = ref(stockholmDate())
const date = ref(stockholmDate())
const period = ref<'day' | 'week' | 'month' | 'year'>('day')
const filter = ref<'all' | Measurement['strategy']>('all')
const measurements = ref<Measurement[]>([])
const recommendations = ref<SavedRecommendation[]>([])
const ready = ref(false)
const busy = ref(false)
const error = ref('')
const message = ref('')
const manual = ref({
  time: '',
  minutes: 60,
  bought: '',
  sold: '',
  strategy: 'unknown' as Measurement['strategy'],
  solar: '',
  consumption: '',
  batteryCharged: '',
  batteryDischarged: '',
  solarSelfUsed: '',
  solarExport: '',
  notes: '',
  editId: '',
})
const daySet = computed(() => new Set(days.value))
const validRange = computed(
  () =>
    validDate(start.value) &&
    validDate(end.value) &&
    start.value <= end.value &&
    dayBounds(end.value).end - dayBounds(start.value).start <= 367 * 86400000,
)
const days = computed(() => {
  if (!validRange.value) return []
  const result: string[] = []
  let current = start.value
  while (current <= end.value && result.length <= 366) {
    result.push(current)
    current = addDays(current, 1)
  }
  return result
})
const rangePrices = computed(() =>
  days.value
    .flatMap((day) => prices.day(day).intervals)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime)),
)
const priceDay = computed(() => (validDate(date.value) ? prices.day(date.value).intervals : []))
const dailyEconomics = useEconomics(priceDay)
const pricedAll = computed(() =>
  priceMeasurements(
    measurements.value.filter((row) => daySet.value.has(stockholmDate(Date.parse(row.start)))),
    rangePrices.value,
    home.settings,
    profiles,
  ),
)
const priced = computed(() =>
  pricedAll.value.filter(
    (row) => filter.value === 'all' || row.measurement.strategy === filter.value,
  ),
)
const summary = computed(() => aggregateHistory(priced.value, period.value))
const totals = computed(() => {
  const sum = (values: (number | null)[]) =>
    values.some((value) => value === null)
      ? null
      : values.reduce<number>((total, value) => total + value!, 0)
  return {
    bought: sum(summary.value.map((row) => row.bought)),
    sold: sum(summary.value.map((row) => row.sold)),
    solar: sum(summary.value.map((row) => row.solar)),
    solarSelfUsed: sum(summary.value.map((row) => row.solarSelfUsed)),
    cost: sum(summary.value.map((row) => row.cost)),
    revenue: sum(summary.value.map((row) => row.revenue)),
    net: sum(summary.value.map((row) => row.net)),
  }
})
const energyMax = computed(() =>
  Math.max(1, ...summary.value.flatMap((row) => [row.bought ?? 0, row.sold ?? 0])),
)
const filteredRecommendations = computed(() =>
  recommendations.value.filter(
    (r) =>
      validRange.value &&
      stockholmDate(Date.parse(r.savedAt)) >= start.value &&
      stockholmDate(Date.parse(r.savedAt)) <= end.value,
  ),
)
const recommendationGroups = computed(() =>
  Object.entries(
    Object.groupBy(filteredRecommendations.value, (r) => periodKey(r.savedAt, period.value)),
  ).sort(([a], [b]) => b.localeCompare(a)),
)
const money = (value: number | null) => (value === null ? 'Okänt' : number(value, 2))
const time = (iso: string) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))
async function load() {
  try {
    measurements.value = (await database.measurements.toArray())
      .map((value) => measurementSchema.parse(value))
      .sort((a, b) => b.start.localeCompare(a.start))
    recommendations.value = (await database.recommendations.toArray())
      .map((value) => recommendationSchema.parse(value))
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
  } catch {
    error.value =
      'Lokala historikuppgifter kunde inte läsas. Kontrollera lagringen och försök igen.'
  } finally {
    ready.value = true
  }
}
onMounted(() => {
  void load()
})
watch(
  [() => preferences.ready, () => preferences.preferences.area],
  ([ready]) => {
    if (ready && validDate(date.value)) void prices.load(date.value)
  },
  { immediate: true },
)
async function loadPrices() {
  if (!validRange.value) {
    error.value = 'Välj ett giltigt datumintervall på högst 366 dagar.'
    return
  }
  busy.value = true
  error.value = ''
  message.value = ''
  const requestedDays = [...days.value]
  const requestedArea = prices.area
  try {
    for (let i = 0; i < requestedDays.length; i += 4)
      await Promise.all(
        requestedDays.slice(i, i + 4).map((day) => prices.load(day, requestedArea, true)),
      )
    const missing = requestedDays.filter(
      (day) => !prices.day(day, requestedArea).intervals.length,
    ).length
    message.value = `Priser kontrollerade för ${requestedDays.length} dygn i ${requestedArea}. ${missing} dygn saknar prisunderlag.`
  } catch {
    error.value = 'Priserna kunde inte läsas. Försök igen.'
  } finally {
    busy.value = false
  }
}
async function saveManual() {
  error.value = ''
  message.value = ''
  try {
    const existing = manual.value.editId
      ? measurements.value.find((row) => row.id === manual.value.editId)
      : undefined
    if (manual.value.editId && !existing) throw new Error('Mätvärdet finns inte längre.')
    const startTime = existing ? Date.parse(existing.start) : parseTime(manual.value.time)
    const endTime = existing
      ? Date.parse(existing.end)
      : manual.value.minutes === 0
        ? dayBounds(stockholmDate(startTime)).end
        : startTime + manual.value.minutes * 60_000
    if (
      !existing &&
      manual.value.minutes === 0 &&
      startTime !== dayBounds(stockholmDate(startTime)).start
    )
      throw new Error('Ett dygn måste börja klockan 00:00.')
    if (!existing && stockholmDate(startTime) !== stockholmDate(endTime - 1))
      throw new Error('Intervallet måste ligga inom ett dygn.')
    const startIso = new Date(startTime).toISOString()
    const result = measurementSchema.safeParse({
      id: existing?.id ?? startIso,
      start: existing?.start ?? startIso,
      end: existing?.end ?? new Date(endTime).toISOString(),
      bought: energy(manual.value.bought),
      sold: energy(manual.value.sold),
      solar: energy(manual.value.solar),
      consumption: energy(manual.value.consumption),
      batteryCharged: energy(manual.value.batteryCharged),
      batteryDischarged: energy(manual.value.batteryDischarged),
      solarSelfUsed: energy(manual.value.solarSelfUsed),
      solarExport: energy(manual.value.solarExport),
      notes: manual.value.notes,
      strategy: manual.value.strategy,
      source: existing?.source ?? 'manual',
    })
    if (!result.success)
      throw new Error(
        'Ange minst ett värde, en strategi eller en anteckning. Kontrollera uppgifterna.',
      )
    if (existing) {
      const updated = await database.measurements.update(existing.id, result.data)
      if (!updated) throw new Error('Mätvärdet finns inte längre.')
      message.value = 'Mätvärdet har uppdaterats lokalt.'
    } else {
      const saved = await saveMeasurements([result.data])
      message.value = saved.added ? 'Mätvärdet har sparats lokalt.' : 'Mätvärdet är redan sparat.'
    }
    manual.value.editId = ''
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Mätvärdet kunde inte sparas.'
  }
}
function editMeasurement(row: Measurement) {
  const value = (amount: number | null) => (amount === null ? '' : String(amount))
  manual.value = {
    time: '',
    minutes: 60,
    bought: value(row.bought),
    sold: value(row.sold),
    solar: value(row.solar),
    consumption: value(row.consumption),
    batteryCharged: value(row.batteryCharged),
    batteryDischarged: value(row.batteryDischarged),
    solarSelfUsed: value(row.solarSelfUsed),
    solarExport: value(row.solarExport),
    notes: row.notes,
    strategy: row.strategy,
    editId: row.id,
  }
  document.querySelector<HTMLDetailsElement>('#manual-entry')!.open = true
  document.querySelector('#manual-entry')?.scrollIntoView({ behavior: 'smooth' })
}
async function changeStrategy(row: Measurement, event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const parsed = measurementSchema.safeParse({ ...row, strategy: value })
  if (!parsed.success) return
  try {
    const updated = await database.measurements.update(row.id, { strategy: parsed.data.strategy })
    if (!updated) throw new Error('Mätvärdet finns inte längre.')
    await load()
  } catch {
    error.value = 'Strategin kunde inte sparas.'
  }
}
async function removeMeasurement(row: Measurement) {
  if (!confirm('Ta bort det sparade mätvärdet?')) return
  try {
    await database.measurements.delete(row.id)
    await load()
  } catch {
    error.value = 'Mätvärdet kunde inte tas bort.'
  }
}
async function removeRecommendation(row: SavedRecommendation) {
  if (!confirm('Ta bort den sparade rekommendationen?')) return
  try {
    await database.recommendations.delete(row.id)
    await load()
  } catch {
    error.value = 'Rekommendationen kunde inte tas bort.'
  }
}
async function changeDate() {
  if (validDate(date.value)) await prices.load(date.value)
}
</script>
<template>
  <header class="page-heading">
    <div>
      <h1>Historik<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Mätvärden och beräknade kostnader, sparade på din enhet.</p>
    </div>
  </header>
  <p v-if="!ready || !home.ready" role="status">Läser lokal historik…</p>
  <p v-if="error" class="warning-notice" role="alert">{{ error }}</p>
  <p v-if="message" role="status">{{ message }}</p>
  <section class="panel settings-panel">
    <h2>Sammanställning</h2>
    <p v-if="!summary.length">Inga sparade mätvärden i urvalet.</p>
    <dl v-else class="history-metrics" aria-label="Nyckeltal för sparade intervall">
      <div>
        <dt>Köpt el</dt>
        <dd>{{ money(totals.bought) }} kWh</dd>
      </div>
      <div>
        <dt>Såld el</dt>
        <dd>{{ money(totals.sold) }} kWh</dd>
      </div>
      <div>
        <dt>Producerad solel</dt>
        <dd>{{ money(totals.solar) }} kWh</dd>
      </div>
      <div>
        <dt>Egenanvänd solel · registrerad eller beräknad</dt>
        <dd>{{ money(totals.solarSelfUsed) }} kWh</dd>
      </div>
      <div>
        <dt>Beräknad elkostnad</dt>
        <dd>{{ money(totals.cost) }} kr</dd>
      </div>
      <div>
        <dt>Beräknad försäljningsintäkt</dt>
        <dd>{{ money(totals.revenue) }} kr</dd>
      </div>
      <div>
        <dt>Beräknad nettokostnad</dt>
        <dd>{{ money(totals.net) }} kr</dd>
      </div>
    </dl>
    <div class="form-grid">
      <label>Från<input v-model="start" type="date" /></label
      ><label>Till och med<input v-model="end" type="date" /></label>
      <label
        >Gruppera<select v-model="period" aria-label="Gruppera">
          <option value="day">Dag</option>
          <option value="week">Vecka</option>
          <option value="month">Månad</option>
          <option value="year">År</option>
        </select></label
      >
      <label
        >Batteristrategi<select v-model="filter" aria-label="Batteristrategi">
          <option value="all">Alla</option>
          <option v-for="(label, value) in strategyLabels" :key="value" :value="value">
            {{ label }}
          </option>
        </select></label
      >
    </div>
    <p v-if="!validRange" class="warning-notice">Välj ett giltigt intervall på högst 366 dagar.</p>
    <button type="button" class="button subtle" :disabled="busy || !validRange" @click="loadPrices">
      {{ busy ? 'Hämtar priser…' : 'Hämta priser för perioden' }}
    </button>
    <p>
      Välj period och strategi för att jämföra. Skillnader kan bero på väder, förbrukning och andra
      faktorer.
    </p>
    <details v-if="summary.length" class="history-details">
      <summary>Visa sammanställning i tabell</summary>
      <div class="history-scroll">
        <table>
          <caption>
            Uppmätt energi och beräknad ekonomi
          </caption>
          <thead>
            <tr>
              <th>Period</th>
              <th>Täckning</th>
              <th>Köpt, kWh</th>
              <th>Sålt, kWh</th>
              <th>Solel, kWh</th>
              <th>Egenanvänd solel, kWh</th>
              <th>Elkostnad, kr</th>
              <th>Intäkt, kr</th>
              <th>Netto, kr</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in summary" :key="row.key">
              <th>{{ row.key }}</th>
              <td>{{ number(row.coveredHours, 1) }} / {{ number(row.expectedHours, 0) }} h</td>
              <td>{{ money(row.bought) }}</td>
              <td>{{ money(row.sold) }}</td>
              <td>{{ money(row.solar) }}</td>
              <td>{{ money(row.solarSelfUsed) }}</td>
              <td>{{ money(row.cost) }}</td>
              <td>{{ money(row.revenue) }}</td>
              <td>{{ money(row.net) }} {{ row.estimated ? '· uppskattat' : '' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
    <details v-if="summary.length" open>
      <summary>Visa diagram över köpt och såld el</summary>
      <p class="small muted">
        Uppmätta och lokalt registrerade kWh per vald period. Tabellen visar okända värden.
      </p>
      <div v-for="row in summary" :key="row.key" class="bar-group">
        <strong>{{ row.key }}</strong>
        <div v-if="row.bought !== null">
          Köpt {{ number(row.bought, 2) }} kWh
          <div class="bar bought" :style="{ width: (row.bought / energyMax) * 100 + '%' }"></div>
        </div>
        <div v-if="row.sold !== null">
          Sålt {{ number(row.sold, 2) }} kWh
          <div class="bar sold" :style="{ width: (row.sold / energyMax) * 100 + '%' }"></div>
        </div>
      </div>
    </details>
    <p class="small muted">
      Täckning avser mätintervall. Inkompletta perioder visar endast sparade mätvärden. Saknade
      energivärden eller priser ger okänd summa. Vid olika tidsupplösning fördelas energi jämnt inom
      mätintervallet. Fasta avgifter och effektavgifter ingår inte.
    </p>
  </section>
  <StrategyComparison :rows="pricedAll" />
  <details class="advanced-panel history-details">
    <summary>Visa historiska elpriser</summary>
    <section class="panel settings-panel">
      <h2>Historiska elpriser <ContextHelp topic="history" label="historik" /></h2>
      <label
        >Prisdatum<input v-model="date" type="date" :max="prices.tomorrow" @change="changeDate"
      /></label>
      <PriceDayNotice v-if="validDate(date)" :date="date" />
      <PriceChart v-if="priceDay.length" :intervals="priceDay" table-initially-open />
      <p v-else-if="validDate(date) && !prices.day(date).loading">
        Inga priser tillgängliga för datumet.
      </p>
      <details v-if="priceDay.length">
        <summary>Visa spot-, köp- och säljpris per intervall</summary>
        <div class="history-scroll">
          <table>
            <caption>
              Historiska priser, kr/kWh
            </caption>
            <thead>
              <tr>
                <th>Tid</th>
                <th>Spotpris</th>
                <th>Köppris</th>
                <th>Säljpris</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in priceDay" :key="p.id">
                <td>{{ time(p.startTime) }}–{{ time(p.endTime) }}</td>
                <td>{{ number(p.priceSekPerKwh, 3) }}</td>
                <td>
                  {{
                    dailyEconomics.get(p.id)?.buy.total == null
                      ? 'Okänt'
                      : number(dailyEconomics.get(p.id)!.buy.total!, 3)
                  }}
                </td>
                <td>
                  {{
                    dailyEconomics.get(p.id)?.sell.total == null
                      ? 'Okänt'
                      : number(dailyEconomics.get(p.id)!.sell.total!, 3)
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
      <p class="small muted">
        Priser hämtas för valt elområde. Köp- och säljpris beräknas med dina daterade avtal och kan
        vara uppskattade.
      </p>
    </section>
  </details>
  <details id="manual-entry" class="advanced-panel history-details">
    <summary>Registrera eller komplettera ett mätvärde</summary>
    <section class="panel settings-panel">
      <h2>{{ manual.editId ? 'Komplettera sparat mätvärde' : 'Registrera mätvärde' }}</h2>
      <p v-if="manual.editId">
        Du ändrar intervallet {{ time(manual.editId) }}. Befintliga uppgifter är ifyllda.
      </p>
      <div class="form-grid">
        <label
          >Intervallstart, svensk tid<input
            v-model="manual.time"
            type="datetime-local"
            :disabled="!!manual.editId" /></label
        ><label
          >Intervallängd<select v-model.number="manual.minutes" :disabled="!!manual.editId">
            <option :value="15">15 minuter</option>
            <option :value="60">60 minuter</option>
            <option :value="0">Ett helt dygn från 00:00</option>
          </select></label
        >
        <label
          >Köpt el, kWh<input
            v-model="manual.bought"
            inputmode="decimal"
            placeholder="Okänt" /></label
        ><label
          >Såld el, kWh<input v-model="manual.sold" inputmode="decimal" placeholder="Okänt"
        /></label>
        <label
          >Producerad solel, kWh<input
            v-model="manual.solar"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label
          >Total hushållsförbrukning, kWh<input
            v-model="manual.consumption"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label
          >Batteriet laddat, kWh<input
            v-model="manual.batteryCharged"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label
          >Batteriet urladdat, kWh<input
            v-model="manual.batteryDischarged"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label
          >Uppmätt egenanvänd solel, kWh<input
            v-model="manual.solarSelfUsed"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label
          >Direkt såld solel, kWh<input
            v-model="manual.solarExport"
            inputmode="decimal"
            placeholder="Okänt"
        /></label>
        <label>Anteckning<textarea v-model="manual.notes" maxlength="2000" rows="2" /></label>
        <label
          >Strategi<select v-model="manual.strategy">
            <option v-for="(label, value) in strategyLabels" :key="value" :value="value">
              {{ label }}
            </option>
          </select></label
        >
      </div>
      <button type="button" class="button primary" @click="saveManual">
        {{ manual.editId ? 'Spara ändringar' : 'Spara mätvärde' }}
      </button>
      <button v-if="manual.editId" type="button" class="button subtle" @click="manual.editId = ''">
        Avbryt ändring
      </button>
      <p class="small muted">
        Ange egenanvänd solel om du känner den. Den kan också beräknas som produktion minus direkt
        såld solel om batteriladdningen är angiven som noll och värdena gäller samma mätpunkt och
        intervall. Total nätförsäljning räcker inte som underlag. Ett dygnsvärde fördelas jämnt över
        dygnet vid prisberäkning och blir därför uppskattat.
      </p>
      <p class="small muted">
        Ange bara värden som du känner till. Tvetydiga klockslag vid vintertid kan importeras med
        tidszon i CSV eller XLSX. För att lägga till uppgifter i ett importerat intervall, välj
        Komplettera i tabellen. Överlappande intervall kan inte registreras separat.
      </p>
    </section>
  </details>
  <HistoryImport @saved="load" />
  <section class="panel settings-panel">
    <h2>Sparade mätvärden</h2>
    <p v-if="!priced.length">Inga mätvärden i vald period.</p>
    <details v-else class="history-details">
      <summary>Visa mätvärden i tabell</summary>
      <div class="history-scroll">
        <table>
          <caption>
            Uppmätta intervall och beräknat utfall
          </caption>
          <thead>
            <tr>
              <th>Intervall</th>
              <th>Köpt, kWh</th>
              <th>Sålt, kWh</th>
              <th>Solel / egenanvänd, kWh</th>
              <th>Hus, kWh</th>
              <th>Batteri in / ut, kWh</th>
              <th>Anteckning</th>
              <th>Strategi</th>
              <th>Källa</th>
              <th>Kostnad, kr</th>
              <th>Intäkt, kr</th>
              <th>Netto, kr</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in priced" :key="row.measurement.id">
              <td>{{ time(row.measurement.start) }}–{{ time(row.measurement.end) }}</td>
              <td>{{ money(row.measurement.bought) }}</td>
              <td>{{ money(row.measurement.sold) }}</td>
              <td>
                {{ money(row.measurement.solar) }} / {{ money(row.measurement.solarSelfUsed) }}
              </td>
              <td>{{ money(row.measurement.consumption) }}</td>
              <td>
                {{ money(row.measurement.batteryCharged) }} /
                {{ money(row.measurement.batteryDischarged) }}
              </td>
              <td>{{ row.measurement.notes || '—' }}</td>
              <td>
                <select
                  :aria-label="'Strategi för ' + time(row.measurement.start)"
                  :value="row.measurement.strategy"
                  @change="changeStrategy(row.measurement, $event)"
                >
                  <option v-for="(label, value) in strategyLabels" :key="value" :value="value">
                    {{ label }}
                  </option>
                </select>
              </td>
              <td>{{ row.measurement.source === 'import' ? 'Importerad' : 'Manuell' }}</td>
              <td>{{ money(row.cost) }}</td>
              <td>{{ money(row.revenue) }}</td>
              <td>{{ money(row.net) }} {{ row.estimated ? '· uppskattat' : '' }}</td>
              <td>
                <button
                  type="button"
                  class="button subtle"
                  @click="editMeasurement(row.measurement)"
                >
                  Komplettera
                </button>
                <button
                  type="button"
                  class="button subtle"
                  @click="removeMeasurement(row.measurement)"
                >
                  Ta bort
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </section>
  <section class="panel settings-panel">
    <h2>Sparade batterirekommendationer</h2>
    <p>
      Simulerade förslag är inte uppmätta resultat. Spara en rekommendation från översikten för att
      följa upp den senare.
    </p>
    <p v-if="!filteredRecommendations.length">Inga sparade rekommendationer i vald period.</p>
    <p>
      Grupperat efter dagen då förslagen sparades. Varje scenario visar sin egen simulerade
      besparing; överlappande alternativ summeras inte.
    </p>
    <div v-for="[group, items] in recommendationGroups" :key="group">
      <h3>{{ group }}</h3>
      <article v-for="r in items" :key="r.id">
        <h3>{{ time(r.savedAt) }} · {{ r.area }}</h3>
        <p>
          Simulerad {{ r.destination === 'home' ? 'egen användning' : 'försäljning · villkorad' }} ·
          start {{ number(r.startSoc) }} %, slut {{ number(r.endSoc) }} % · antagen dygnsförbrukning
          {{ number(r.dailyKwh) }} kWh.
        </p>
        <p>
          Simulerad besparing före slitage {{ money(r.beforeWear) }} kr · efter slitage
          {{ money(r.afterWear) }} kr.
        </p>
        <details>
          <summary>Visa sparat schema och prisunderlag</summary>
          <div class="history-scroll">
            <table>
              <caption>
                Simulerade rekommendationsintervall
              </caption>
              <thead>
                <tr>
                  <th>Tid</th>
                  <th>Aktivitet</th>
                  <th>Nivå, %</th>
                  <th>Köppris, kr/kWh</th>
                  <th>Säljpris, kr/kWh</th>
                  <th>In / ut, kWh</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in r.rows" :key="row.start">
                  <td>
                    {{ time(new Date(row.start).toISOString()) }}–{{
                      time(new Date(row.end).toISOString())
                    }}
                  </td>
                  <td>
                    {{
                      row.activity === 'charge-grid'
                        ? 'Ladda'
                        : row.activity === 'discharge-home'
                          ? 'Egen användning'
                          : row.activity === 'discharge-sell'
                            ? 'Sälj'
                            : 'Vila'
                    }}
                  </td>
                  <td>{{ number(row.soc) }}</td>
                  <td>{{ money(row.buy) }}</td>
                  <td>{{ money(row.sell) }}</td>
                  <td>{{ number(row.input, 2) }} / {{ number(row.output, 2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
        <button type="button" class="button subtle" @click="removeRecommendation(r)">
          Ta bort rekommendationen
        </button>
      </article>
    </div>
  </section>
</template>
<style scoped>
.history-scroll {
  overflow-x: auto;
  margin-block: 1rem;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 0.65rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
  min-width: 7rem;
}
article {
  margin-block: 1rem;
  padding-block: 1rem;
  border-top: 1px solid var(--border);
}
.history-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  margin-block: 1rem;
}
.history-metrics dt {
  color: var(--muted);
}
.history-metrics dd {
  margin: 0;
  font-weight: 700;
}
.bar-group {
  margin-block: 1rem;
}
.bar {
  min-height: 0.65rem;
  border-radius: 0.25rem;
}
.bought {
  background: #3477aa;
}
.sold {
  background: #398268;
}
</style>
