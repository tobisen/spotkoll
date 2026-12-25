<script setup lang="ts">
import { computed } from 'vue'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import { useEconomics } from '../../composables/useEconomics'
import { currentAndNext } from '../../domain/spot-prices/analysis'
import { batteryMissing } from '../../domain/economics/prices'
import PriceBreakdown from './PriceBreakdown.vue'
import PriceDayNotice from '../spot-prices/PriceDayNotice.vue'

const prices = useSpotPriceStore()
const home = useHomeSettingsStore()
const intervals = computed(() => prices.day(prices.today).intervals)
const results = useEconomics(intervals)
const current = computed(() => currentAndNext(intervals.value, prices.now).current)
const economics = computed(() =>
  current.value ? (results.value.get(current.value.id) ?? null) : null,
)
const missing = computed(() => batteryMissing(home.settings))
</script>
<template>
  <header class="page-heading">
    <div>
      <h1>Ekonomi<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Se vad som ingår i ditt beräknade köp- och säljpris.</p>
    </div>
  </header>
  <PriceDayNotice :date="prices.today" />
  <PriceBreakdown v-if="economics" :economics="economics" open />
  <p v-else-if="!prices.day(prices.today).loading" class="notice">
    Det finns inget tillgängligt pris för den aktuella tiden.
    <RouterLink to="/elpriser">Visa elpriser</RouterLink>
  </p>
  <section class="panel settings-panel">
    <h2>Underlag för batteriberäkningar</h2>
    <p>Simulera batteriets lönsamhet med de uppgifter som finns i Inställningar.</p>
    <template v-if="missing.length">
      <p>Följande uppgifter saknas:</p>
      <ul>
        <li v-for="field in missing" :key="field">{{ field }}</li>
      </ul>
    </template>
    <p v-else>Uppgifterna om batteri och uppskattad förbrukning är ifyllda.</p>
    <RouterLink to="/batteri">Till batterisimulatorn</RouterLink> ·
    <RouterLink to="/installningar?del=batteri">Batteriinställningar</RouterLink>
  </section>
</template>
