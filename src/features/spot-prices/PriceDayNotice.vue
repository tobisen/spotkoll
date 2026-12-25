<script setup lang="ts">
import { computed } from 'vue'
import { AlertCircle, Database, RefreshCw } from '@lucide/vue'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { coverage } from '../../domain/spot-prices/analysis'
import { displayDate, intervalTime } from '../../domain/spot-prices/time'
import { number } from '../../utils/format'
const props = defineProps<{ date: string }>()
const prices = useSpotPriceStore()
const state = computed(() => prices.day(props.date))
const covered = computed(() => coverage(state.value.intervals, props.date))
</script>
<template>
  <div class="price-day-notice">
    <p v-if="state.loading" class="data-message" role="status">
      <RefreshCw :size="16" aria-hidden="true" />Hämtar priser för {{ displayDate(date) }}…
    </p>
    <p v-else-if="!state.loaded" class="data-message" role="status">Läser sparade priser…</p>
    <p v-if="state.missing" class="data-message missing-data" role="status">
      <AlertCircle :size="17" aria-hidden="true" />{{
        date === prices.tomorrow
          ? 'Morgondagens priser är ännu inte publicerade.'
          : `Inga publicerade priser hittades för ${displayDate(date)}.`
      }}<span v-if="state.intervals.length">Tidigare sparade priser visas.</span>
    </p>
    <p v-if="state.error" class="data-message error-data" role="status">
      <AlertCircle :size="17" aria-hidden="true" />{{ state.error }}
      {{
        state.intervals.length
          ? `Senast hämtade priser för ${displayDate(date)} visas.`
          : 'Inga priser att visa för det här dygnet.'
      }}
    </p>
    <p
      v-if="state.intervals.length && covered.fraction < 1"
      class="data-message error-data"
      role="status"
    >
      Delvis saknade priser: {{ number(covered.coveredHours, 2) }} av
      {{ number(covered.expectedHours, 0) }} timmar täcks ({{ number(covered.fraction * 100, 1) }}
      %). Statistik gäller endast tillgängliga intervall. Periodförslag går aldrig över luckor.
    </p>
    <div v-if="state.fetchedAt" class="source-line">
      <Database :size="14" aria-hidden="true" /><span
        >{{ state.fromCache ? `${state.source} · sparat på enheten` : state.source }} ·
        {{ displayDate(date) }}</span
      ><span
        >Hämtat
        {{
          new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Europe/Stockholm',
            month: '2-digit',
            day: '2-digit',
          }).format(new Date(state.fetchedAt))
        }}
        {{ intervalTime(state.fetchedAt) }}</span
      ><span v-if="prices.stale(state)" class="stale-label"
        >Behöver uppdateras · äldre än 15 min</span
      >
    </div>
    <p v-if="state.storageError" class="data-message error-data" role="status">
      {{ state.storageError }}
    </p>
  </div>
</template>
