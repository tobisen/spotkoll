<script setup lang="ts">
import { computed } from 'vue'
import { RefreshCw } from '@lucide/vue'
import { usePreferencesStore } from '../../stores/preferences'
import { useSpotPriceStore } from '../../stores/spotPrices'
import type { ElectricityArea } from '../../domain/models/energy'
const preferences = usePreferencesStore()
const prices = useSpotPriceStore()
const busy = computed(() =>
  [prices.today, prices.tomorrow, ...(prices.selectedDate ? [prices.selectedDate] : [])].some(
    (d) => prices.day(d).loading,
  ),
)
function areaChanged(event: Event) {
  void preferences.save({
    ...preferences.preferences,
    area: (event.target as HTMLSelectElement).value as ElectricityArea,
  })
}
</script>
<template>
  <div class="price-controls">
    <label class="control-field"
      >Elområde<select
        :value="preferences.preferences.area"
        :disabled="!preferences.ready"
        @change="areaChanged"
      >
        <option value="SE1">SE1 · Norra Sverige</option>
        <option value="SE2">SE2 · Norra Mellansverige</option>
        <option value="SE3">SE3 · Södra Mellansverige</option>
        <option value="SE4">SE4 · Södra Sverige</option>
      </select></label
    >
    <div class="segmented unit-switch" aria-label="Prisenhet">
      <button
        :aria-pressed="preferences.preferences.priceUnit === 'ore'"
        :disabled="!preferences.ready"
        @click="preferences.save({ ...preferences.preferences, priceUnit: 'ore' })"
      >
        Öre/kWh</button
      ><button
        :aria-pressed="preferences.preferences.priceUnit === 'sek'"
        :disabled="!preferences.ready"
        @click="preferences.save({ ...preferences.preferences, priceUnit: 'sek' })"
      >
        Kr/kWh
      </button>
    </div>
    <button
      class="button primary refresh-prices"
      :disabled="busy || !preferences.ready || !prices.online"
      @click="prices.refresh(true)"
    >
      <RefreshCw :size="16" aria-hidden="true" />{{ busy ? 'Hämtar priser…' : 'Uppdatera data' }}
    </button>
  </div>
</template>
