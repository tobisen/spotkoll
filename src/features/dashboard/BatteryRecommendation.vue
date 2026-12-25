<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { datedContract } from '../../domain/economics/prices'
import { recommendBattery } from '../../domain/battery/recommendation'
import { stockholmDate, intervalTime } from '../../domain/spot-prices/time'
import { number, stockholmTime } from '../../utils/format'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { useEconomics } from '../../composables/useEconomics'
import { saveRecommendation } from '../../services/history/storage'
import ContextHelp from '../../components/common/ContextHelp.vue'

const emit = defineEmits<{ periods: [value: { start: number; end: number }[]] }>()
const home = useHomeSettingsStore()
const prices = useSpotPriceStore()
const current = ref<number | null>(null)
const daily = ref<number | null>(null)
watch(
  () => home.ready,
  (ready) => {
    if (ready) {
      current.value = home.settings.battery.currentSoc?.amount ?? null
      daily.value =
        home.settings.household.daily?.amount ??
        (home.settings.household.yearly ? home.settings.household.yearly.amount / 365 : null)
    }
  },
  { immediate: true },
)
const intervals = computed(() =>
  [...prices.day(prices.today).intervals, ...prices.day(prices.tomorrow).intervals]
    .filter((interval) => Date.parse(interval.startTime) >= prices.now)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime)),
)
const economics = useEconomics(intervals)
const input = computed(() =>
  intervals.value.map((interval) => ({
    start: Date.parse(interval.startTime),
    end: Date.parse(interval.endTime),
    buy: economics.value.get(interval.id)?.buy.total ?? null,
    sell: economics.value.get(interval.id)?.sell.total ?? null,
    fuse:
      datedContract(home.settings.contracts, stockholmDate(Date.parse(interval.startTime)))?.network
        .fuse?.amount ?? null,
  })),
)
const settings = computed(() => ({
  ...home.settings,
  battery: {
    ...home.settings.battery,
    currentSoc:
      current.value === null ? null : { amount: current.value, quality: 'manual' as const },
  },
  household: {
    ...home.settings.household,
    daily: daily.value === null ? null : { amount: daily.value, quality: 'estimated' as const },
    yearly: null,
  },
}))
const own = computed(() => recommendBattery(settings.value, input.value, 'home'))
const sale = computed(() => recommendBattery(settings.value, input.value, 'sell'))
const mode = ref<'home' | 'sell'>('home')
const selected = computed(() => (mode.value === 'home' ? own.value : sale.value))
const rows = computed(() =>
  selected.value.ok && selected.value.plan
    ? selected.value.plan.rows
    : input.value.map((i) => ({ ...i, activity: 'idle' as const, soc: current.value })),
)
const todayRows = computed(() =>
  rows.value.filter((row) => stockholmDate(row.start) === prices.today),
)
const summary = computed(() => {
  if (!todayRows.value.length) return 'Inga kommande prisintervall för idag finns tillgängliga.'
  const active = todayRows.value.filter((row) => row.activity !== 'idle')
  if (!active.length) return 'Vila under dagens återstående prisintervall.'
  return active
    .map(
      (row) =>
        `${time(row.start)}–${time(row.end)} ${activity(row.activity).toLocaleLowerCase('sv-SE')}`,
    )
    .join(' · ')
})
const actions = computed(() => rows.value.filter((row) => row.activity !== 'idle'))
watch(
  selected,
  (value) =>
    emit(
      'periods',
      value.ok && value.plan
        ? value.plan.rows
            .filter((row) => row.activity === 'charge-grid' && row.input > 0)
            .map((row) => ({ start: row.start, end: row.end }))
        : [],
    ),
  { immediate: true },
)
const time = (value: number) => intervalTime(new Date(value).toISOString())
function activity(value: string) {
  if (value === 'charge-grid') return 'Ladda från elnätet'
  if (value === 'discharge-home') return 'Använd batteriet hemma'
  if (value === 'discharge-sell') return 'Sälj batteriel'
  return 'Vila'
}
function change(event: Event) {
  const value = (event.target as HTMLInputElement).valueAsNumber
  return Number.isFinite(value) ? value : null
}
const saveMessage = ref('')
async function savePlan() {
  const value = selected.value
  if (!value.ok || !value.plan || value.plan.beforeWear === null || daily.value === null) return
  const savedAt = new Date().toISOString()
  try {
    await saveRecommendation({
      id: crypto.randomUUID(),
      savedAt,
      area: prices.area,
      destination: mode.value,
      startSoc: value.current,
      endSoc: value.plan.finalSoc,
      dailyKwh: daily.value,
      beforeWear: value.plan.beforeWear,
      afterWear: value.plan.afterWear,
      rows: value.plan.rows.map((row) => ({
        start: row.start,
        end: row.end,
        buy: row.buy,
        sell: row.sell,
        activity: row.activity,
        soc: row.soc,
        input: row.input,
        output: row.output,
      })),
    })
    saveMessage.value = 'Rekommendationen har sparats lokalt som en simulering.'
  } catch {
    saveMessage.value = 'Rekommendationen kunde inte sparas. Försök igen.'
  }
}
</script>

<template>
  <section class="panel settings-panel" aria-labelledby="battery-recommendation">
    <h2 id="battery-recommendation">
      Dagens batterirekommendation <ContextHelp topic="strategy" label="batterirekommendation" />
    </h2>
    <p>Ett förslag som du själv kan följa i Emaldo-appen.</p>
    <details :open="!selected.ok" class="recommendation-inputs">
      <summary>Ändra laddningsnivå och förbrukning</summary>
      <div class="form-grid">
        <label
          >Aktuell laddningsnivå, %<input
            :value="current ?? ''"
            type="number"
            min="0"
            max="100"
            placeholder="Okänd"
            @input="current = change($event)"
        /></label>
        <label
          >Uppskattad dygnsförbrukning, kWh<input
            :value="daily ?? ''"
            type="number"
            min="0"
            step="any"
            placeholder="Okänd"
            @input="daily = change($event)"
        /></label>
      </div>
      <p class="small muted">
        Förbrukningen fördelas jämnt över dygnet. Uppgifterna här gäller under besöket. Permanenta
        värden ändras i <RouterLink to="/installningar?del=batteri">Inställningar</RouterLink>.
      </p>
    </details>
    <p v-if="!home.ready || prices.day(prices.today).loading" role="status">
      Läser inställningar och hämtar priser…
    </p>
    <template v-else>
      <details class="advanced-panel">
        <summary>Jämför med försäljning</summary>
        <label
          >Visa alternativ<select v-model="mode" aria-label="Visa rekommendationsalternativ">
            <option value="home">Egen användning</option>
            <option value="sell">Försäljning av nätladdad batteriel – villkorat</option>
          </select></label
        >
      </details>
      <p v-if="mode === 'sell'" class="warning-notice">
        Försäljning av nätladdad batteriel är ett villkorat alternativ tills avtalet har bekräftats.
      </p>
      <div v-if="!selected.ok" role="status">
        <p>Rekommendation kan inte beräknas. Komplettera {{ selected.missing.join(', ') }}.</p>
        <RouterLink to="/installningar">Till inställningarna</RouterLink>
      </div>
      <template v-else>
        <p v-if="!prices.day(prices.tomorrow).intervals.length" class="muted">
          Morgondagens priser saknas eller hämtas. Förslaget använder de kommande priser som är
          tillgängliga.
        </p>
        <p v-if="prices.day(prices.today).error || prices.day(prices.tomorrow).error" class="muted">
          Prisunderlaget kan vara sparat eller ofullständigt. Kontrollera hämtningstiden under
          elpriser.
        </p>
        <p v-if="!actions.length || !todayRows.some((row) => row.activity !== 'idle')">
          <strong>{{ summary }}</strong>
        </p>
        <ul v-if="actions.length" class="recommendation-actions">
          <li v-for="row in actions" :key="row.start">
            <strong
              >{{ stockholmDate(row.start) === prices.today ? 'Idag' : 'Imorgon' }} kl.
              {{ stockholmTime(new Date(row.start).toISOString()) }}–{{
                stockholmTime(new Date(row.end).toISOString())
              }}</strong
            >
            {{ activity(row.activity).toLocaleLowerCase('sv-SE')
            }}<template v-if="row.activity === 'charge-grid'">
              till {{ number(row.soc, 0) }} %</template
            >.
          </li>
        </ul>
        <p v-if="selected.plan">
          Beräknad besparing för hela perioden {{ number(selected.plan.beforeWear!, 2) }} kr före
          slitage<span v-if="selected.plan.afterWear !== null">
            och {{ number(selected.plan.afterWear, 2) }} kr efter slitage</span
          >. Start och slut är {{ number(selected.current) }} %.
        </p>
        <p v-else>
          Ingen lönsam laddning hittades bland de jämförda perioderna. Vila under perioden. Start
          och slut är
          {{ number(selected.current) }} %.
        </p>
        <p v-if="!selected.wearKnown" class="muted">
          Slitage är okänt. Förslaget och besparingen visas före slitage.
        </p>
        <details class="advanced-panel">
          <summary>Så räknas förslaget ut</summary>
          <p v-if="input.length" class="small muted">
            Förslaget gäller från {{ time(input[0]!.start) }}
            {{ stockholmDate(input[0]!.start) }} till {{ time(input.at(-1)!.end) }}
            {{ stockholmDate(input.at(-1)!.end) }}.
          </p>
          <p class="small muted">
            Förslaget jämför en laddningsperiod med en senare användningsperiod. Hushållets
            genomsnittliga effekt är {{ number(selected.household, 2) }} kW. Samma start- och
            slutnivå används i jämförelsen med vila. Uppskattade avtalsuppgifter kan ingå och
            faktisk fasbelastning kan begränsa effekten.
          </p>
        </details>
        <details>
          <summary>Visa schema för kommande intervall</summary>
          <div class="schedule-table">
            <table>
              <caption>
                Simulerat schema för idag och imorgon
              </caption>
              <thead>
                <tr>
                  <th>Tid</th>
                  <th>Aktivitet</th>
                  <th>Laddningsnivå vid slutet</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.start">
                  <td>{{ stockholmDate(row.start) }} {{ time(row.start) }}–{{ time(row.end) }}</td>
                  <td>{{ activity(row.activity) }}</td>
                  <td>{{ row.soc === null ? 'Okänd' : number(row.soc) + ' %' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="!todayRows.length">Inga kommande prisintervall idag.</p>
        </details>
        <button v-if="selected.plan" type="button" class="button subtle" @click="savePlan">
          Spara rekommendationen i historiken
        </button>
        <p v-if="saveMessage" role="status">{{ saveMessage }}</p>
        <p v-if="selected.plan">
          I Emaldo-appen kan du lägga in tiderna manuellt. Kontrollera aktuell nivå och
          förutsättningarna innan du ändrar ett schema.
        </p>
      </template>
    </template>
  </section>
</template>
<style scoped>
.recommendation-actions {
  padding-left: 1.25rem;
  line-height: 1.6;
}
.recommendation-actions li {
  margin-block: 0.4rem;
}
.schedule-table {
  overflow-x: auto;
  max-height: 28rem;
}
table {
  border-collapse: collapse;
  width: 100%;
}
th,
td {
  padding: 0.6rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
</style>
