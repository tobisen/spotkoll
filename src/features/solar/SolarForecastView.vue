<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSolarForecastStore } from '../../stores/solarForecast'
import { displayDate, intervalTime } from '../../domain/spot-prices/time'
const solar = useSolarForecastStore()
const selected = ref(0)
const day = computed(() => solar.days[selected.value])
const maximum = computed(() => Math.max(0, ...(day.value?.intervals.map((h) => h.kwh) ?? [])))
const peak = computed(() =>
  maximum.value > 0 ? day.value?.intervals.find((h) => h.kwh === maximum.value) : null,
)
const number = (value: number | null | undefined) =>
  value == null ? '—' : value.toLocaleString('sv-SE', { maximumFractionDigits: 1 })
const time = (value: number) => intervalTime(new Date(value).toISOString())
</script>
<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">VÄDRET OCH DIN ANLÄGGNING</p>
      <h1>Solprognos</h1>
      <p>En grov uppskattning av solel i Växjö, inte uppmätt produktion.</p>
    </div>
  </header>
  <section class="panel settings-panel">
    <h2>De kommande sju dagarna</h2>
    <p v-if="solar.loading && !solar.fetchedAt" role="status">Hämtar prognosen…</p>
    <p v-if="solar.error" role="status">{{ solar.error }}</p>
    <p v-if="solar.fetchedAt">
      Hämtad
      {{ new Date(solar.fetchedAt).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }) }} ·
      Open-Meteo<span v-if="solar.fromCache"> · sparad på enheten</span>
    </p>
    <button class="button" :disabled="solar.loading" @click="solar.load(true)">
      Uppdatera prognosen
    </button>
    <div class="solar-days">
      <button
        v-for="(item, i) in solar.days"
        :key="item.date"
        class="solar-day"
        :aria-pressed="selected === i"
        @click="selected = i"
      >
        <span>{{ i === 0 ? 'Idag' : i === 1 ? 'Imorgon' : displayDate(item.date) }}</span><strong
          >{{ number(item.total) }} kWh</strong
        >
      </button>
    </div>
  </section>
  <section v-if="day && day.total !== null" class="panel settings-panel">
    <h2>Timme för timme · {{ displayDate(day.date) }}</h2>
    <p v-if="peak">
      Mest solel väntas omkring {{ time(peak.start) }}–{{ time(peak.end) }}:
      {{ number(peak.kwh) }} kWh.
    </p>
    <p v-else>Ingen produktion förväntas under det här dygnet.</p>
    <div class="solar-chart" aria-label="Uppskattad solproduktion per timme">
      <div v-for="hour in day.intervals" :key="hour.start" class="solar-bar-row">
        <span>{{ time(hour.start) }}</span><span class="solar-bar-track"
          ><span
            class="solar-bar"
            :style="{ width: `${maximum ? (hour.kwh / maximum) * 100 : 0}%` }" /></span
        ><span>{{ number(hour.kwh) }} kWh</span>
      </div>
    </div>
    <p>
      Om huset använder mindre el än panelerna producerar kan överskottet ladda batteriet, om det
      finns ledig plats. Prognosen visar inte hushållets förbrukning eller faktiskt överskott.
    </p>
  </section>
  <section class="panel settings-panel">
    <h2>Så räknas prognosen</h2>
    <p>
      Väderprognosen för Växjö och panelernas installerade effekt används. Snö, skuggning och lokala
      variationer kan ge stora skillnader. Den ursprungliga årsberäkningen på 8 464 kWh är ett
      separat offertvärde, inte en garanti eller en kalibrering av prognosen.
    </p>
    <p v-if="solar.groups.some((g) => g.assumed)">
      Där uppgifter saknas antas söderläge, 35 graders lutning och 20 procent systemförluster. Okänd
      paneleffekt fördelas lika mellan takytor med okänd effekt. Ändra uppgifterna när de är kända.
    </p>
    <p>
      Instrålningen är ett medelvärde för föregående timme. Produktion är en prognos och styr inte
      batteriet.
    </p>
    <RouterLink to="/installningar?del=solpaneler">Ändra uppgifter om panelgrupper</RouterLink> ·
    <RouterLink to="/hjalp">Hjälp &amp; guide</RouterLink>
  </section>
</template>
<style scoped>
.solar-days {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.5rem;
  margin-top: 1rem;
}
.solar-day {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.3rem;
  padding: 0.8rem;
  border: 1px solid var(--border);
  border-radius: 0.7rem;
  background: transparent;
  color: inherit;
  text-align: left;
}
.solar-day[aria-pressed='true'] {
  outline: 2px solid #d99000;
}
.solar-chart {
  display: grid;
  gap: 0.35rem;
}
.solar-bar-row {
  display: grid;
  grid-template-columns: 7rem 1fr 5rem;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
}
.solar-bar-track {
  height: 1rem;
  background: var(--border);
  border-radius: 1rem;
}
.solar-bar {
  display: block;
  height: 100%;
  background: #d99000;
  border-radius: 1rem;
}
</style>
