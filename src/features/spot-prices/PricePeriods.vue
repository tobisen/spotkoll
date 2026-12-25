<script setup lang="ts">
import { computed } from 'vue'
import type { SpotPriceInterval } from '../../domain/models/energy'
import { rankedPeriods } from '../../domain/spot-prices/analysis'
import { intervalTime } from '../../domain/spot-prices/time'
import { formatPrice, priceUnitLabel } from '../../utils/format'
import { usePreferencesStore } from '../../stores/preferences'
const props = defineProps<{ intervals: SpotPriceInterval[]; hours: number }>()
const preferences = usePreferencesStore()
const cheap = computed(() => rankedPeriods(props.intervals, props.hours, 'cheap'))
const expensive = computed(() => rankedPeriods(props.intervals, props.hours, 'expensive'))
</script>
<template>
  <div class="period-grid">
    <section v-for="(periods, index) in [cheap, expensive]" :key="index" class="period-list">
      <h3>
        {{ index === 0 ? '↓ Billigaste prisperioderna' : '↑ Dyraste prisperioderna' }} · {{ hours }}
        {{ hours === 1 ? 'timme' : 'timmar' }}
      </h3>
      <ol v-if="periods.length">
        <li v-for="p in periods" :key="p.start">
          <span
            >{{ intervalTime(new Date(p.start).toISOString()) }}–{{
              intervalTime(new Date(p.end).toISOString())
            }}</span
          ><strong
            >{{ formatPrice(p.average, preferences.preferences.priceUnit) }}
            <small>{{ priceUnitLabel(preferences.preferences.priceUnit) }}</small></strong
          >
        </li>
      </ol>
      <p v-else class="muted">
        Det finns inte {{ hours }} sammanhängande timmar med priser i det här dygnet.
      </p>
    </section>
  </div>
</template>
