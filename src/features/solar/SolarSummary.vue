<script setup lang="ts">
import { useSolarForecastStore } from '../../stores/solarForecast'
const solar = useSolarForecastStore()
const number = (value: number | null | undefined) =>
  value == null ? '—' : value.toLocaleString('sv-SE', { maximumFractionDigits: 1 })
</script>
<template>
  <section class="panel settings-panel" aria-labelledby="solar-summary">
    <h2 id="solar-summary">Solproduktion – prognos</h2>
    <p>Ungefärlig produktion, inte uppmätt el.</p>
    <p v-if="solar.loading && !solar.fetchedAt" role="status">Hämtar solprognos…</p>
    <p v-if="solar.error" role="status">{{ solar.error }}</p>
    <div class="metrics-grid">
      <div class="metric-card">
        <span>Idag</span>
        <div class="metric-value">{{ number(solar.days[0]?.total) }} <span>kWh</span></div>
      </div>
      <div class="metric-card">
        <span>Imorgon</span>
        <div class="metric-value">{{ number(solar.days[1]?.total) }} <span>kWh</span></div>
      </div>
    </div>
    <p><RouterLink to="/solprognos">Se solprognosen för sju dagar →</RouterLink></p>
  </section>
</template>
