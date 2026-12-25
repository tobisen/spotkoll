<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { usePreferencesStore } from '../../stores/preferences'
import { addDays, displayDate, validDate } from '../../domain/spot-prices/time'
import { useEconomics } from '../../composables/useEconomics'
import type { SpotPriceInterval } from '../../domain/models/energy'
import PriceChart from '../../components/charts/PriceChart.vue'
import PriceDayNotice from './PriceDayNotice.vue'
import PriceControls from './PriceControls.vue'
import PricePeriods from './PricePeriods.vue'
const prices = useSpotPriceStore()
const settings = usePreferencesStore()
const selected = ref<string | null>(null)
const hours = ref(1)
const date = computed(() =>
  selected.value && validDate(selected.value) ? selected.value : prices.today,
)
const dateInput = computed({
  get: () => selected.value ?? prices.today,
  set: (value: string) => {
    selected.value = value
  },
})
const state = computed(() => prices.day(date.value))
const intervals = computed(() => state.value.intervals)
const economics = useEconomics(intervals)
const periodSeries = ref<'spot' | 'buy'>('spot')
const purchaseIntervals = computed(() =>
  intervals.value.flatMap((interval): SpotPriceInterval[] => {
    const value = economics.value.get(interval.id)?.buy.total
    return value == null ? [] : [{ ...interval, priceSekPerKwh: value }]
  }),
)
const completePurchase = computed(
  () => intervals.value.length > 0 && purchaseIntervals.value.length === intervals.value.length,
)
const comparison = computed(() =>
  completePurchase.value && periodSeries.value === 'buy' ? 'buy' : 'spot',
)

watch(
  [date, () => settings.ready, () => settings.preferences.area],
  () => {
    prices.selectedDate = date.value
    if (settings.ready) void prices.load(date.value)
  },
  { immediate: true },
)
onUnmounted(() => {
  prices.selectedDate = null
})
</script>
<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">KOLL PÅ VARJE KILOWATTIMME</p>
      <h1>Elpriser<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Verkliga spotpriser. Hitta dygnets billigaste och dyraste timmar.</p>
    </div>
  </header>
  <PriceControls />
  <section class="panel live-price-panel">
    <div class="panel-heading">
      <div>
        <h2>{{ displayDate(date) }} · {{ prices.area }}</h2>
        <p class="muted">Spotpris utan moms, skatt, nätavgifter eller elhandelspåslag.</p>
      </div>
      <label class="control-field"
        >Välj datum<input v-model="dateInput" type="date" :max="prices.tomorrow" required
      /></label>
    </div>
    <div class="date-shortcuts segmented" aria-label="Snabbval för datum">
      <button
        :aria-pressed="date === addDays(prices.today, -1)"
        @click="selected = addDays(prices.today, -1)"
      >
        Igår</button
      ><button :aria-pressed="selected === null" @click="selected = null">Idag</button
      ><button :aria-pressed="date === prices.tomorrow" @click="selected = prices.tomorrow">
        Imorgon
      </button>
    </div>
    <PriceDayNotice :date="date" /><PriceChart
      v-if="state.intervals.length"
      :key="date"
      :intervals="state.intervals"
      :now="prices.now"
      table-initially-open
    />
    <div v-else-if="!state.loading" class="price-empty">
      <h3>Inga priser att visa</h3>
      <p>
        Välj ett annat datum eller försök uppdatera när du är ansluten. Inga exempelpriser används
        som ersättning.
      </p>
    </div>
  </section>
  <details class="advanced-panel">
    <summary>Jämför billigare och dyrare perioder</summary>
    <section class="panel live-period-panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">PRISBASERADE FÖRSLAG</p>
          <h2>Jämför sammanhängande perioder</h2>
        </div>
        <label class="control-field"
          >Periodlängd<select v-model.number="hours">
            <option v-for="n in [1, 2, 3, 4]" :key="n" :value="n">
              {{ n }} {{ n === 1 ? 'timme' : 'timmar' }}
            </option>
          </select></label
        >
      </div>
      <label class="control-field"
        >Jämför pris<select v-model="periodSeries">
          <option value="spot">Spotpris</option>
          <option value="buy" :disabled="!completePurchase">Beräknat köppris</option>
        </select></label
      >
      <p v-if="!completePurchase && state.intervals.length" class="muted small">
        <RouterLink to="/installningar?del=elhandel">Komplettera avtalsuppgifterna</RouterLink> för
        att jämföra köppris för hela underlaget.
      </p>
      <p
        v-if="comparison === 'buy' && [...economics.values()].some((value) => value.buy.estimated)"
        class="muted small"
      >
        Perioderna bygger delvis på uppskattade uppgifter.
      </p>
      <PricePeriods
        :intervals="comparison === 'buy' ? purchaseIntervals : state.intervals"
        :hours="hours"
      />
      <p class="muted price-disclaimer">
        Förslagen jämför tidsviktat {{ comparison === 'buy' ? 'beräknat köppris' : 'spotpris' }}.
        Din lönsamhet beror även på avgifter, batteriförluster, slitage och förbrukning. Appen styr
        inget batteri.
      </p>
    </section>
  </details>
  <p class="attribution">
    Elpriser tillhandahålls av
    <a href="https://www.elprisetjustnu.se/elpris-api" target="_blank" rel="noopener noreferrer"
      >Elpriset just nu.se<span class="sr-only"> (öppnas i ny flik)</span></a
    >. Prisnivåerna är tidsviktade tredjedelar av de visade priserna; lika priser får samma nivå.
  </p>
</template>
