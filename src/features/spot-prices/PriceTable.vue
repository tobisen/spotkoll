<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SpotPriceInterval } from '../../domain/models/energy'
import { intervalTime, stockholmDate } from '../../domain/spot-prices/time'
import { levelLabels, priceLevels } from '../../domain/spot-prices/analysis'
import { usePreferencesStore } from '../../stores/preferences'
import { priceUnitLabel } from '../../utils/format'
const props = defineProps<{ intervals: SpotPriceInterval[] }>()
const settings = usePreferencesStore()
const sort = ref<'time' | 'price'>('time')
const descending = ref(false)
const levels = computed(() => priceLevels(props.intervals))
const sorted = computed(() =>
  [...props.intervals].sort((a, b) => {
    const difference =
      sort.value === 'time'
        ? Date.parse(a.startTime) - Date.parse(b.startTime)
        : a.priceSekPerKwh - b.priceSekPerKwh
    return (
      (descending.value ? -difference : difference) ||
      Date.parse(a.startTime) - Date.parse(b.startTime)
    )
  }),
)
function changeSort(key: 'time' | 'price') {
  descending.value = sort.value === key ? !descending.value : false
  sort.value = key
}
const exactPrice = (value: number) =>
  new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 8 }).format(
    value * (settings.preferences.priceUnit === 'ore' ? 100 : 1),
  )
</script>
<template>
  <div class="table-scroll live-price-table">
    <table>
      <caption>
        Spotpriser utan moms, skatt eller avgifter. Tider anges i Europe/Stockholm med UTC-offset.
      </caption>
      <thead>
        <tr>
          <th
            scope="col"
            :aria-sort="sort === 'time' ? (descending ? 'descending' : 'ascending') : 'none'"
          >
            <button @click="changeSort('time')">
              Tid {{ sort === 'time' ? (descending ? '↓' : '↑') : '↕' }}
            </button>
          </th>
          <th
            scope="col"
            :aria-sort="sort === 'price' ? (descending ? 'descending' : 'ascending') : 'none'"
          >
            <button @click="changeSort('price')">
              Pris ({{ priceUnitLabel(settings.preferences.priceUnit) }})
              {{ sort === 'price' ? (descending ? '↓' : '↑') : '↕' }}
            </button>
          </th>
          <th scope="col">Längd</th>
          <th scope="col">Prisnivå</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="i in sorted" :key="i.id">
          <th scope="row">
            <span class="table-date">{{ stockholmDate(Date.parse(i.startTime)) }}</span>{{
              intervalTime(i.startTime)
            }}–{{ intervalTime(i.endTime) }}
          </th>
          <td>{{ exactPrice(i.priceSekPerKwh) }}</td>
          <td>{{ (Date.parse(i.endTime) - Date.parse(i.startTime)) / 60_000 }} min</td>
          <td>
            <span class="level-label" :class="levels(i.priceSekPerKwh)"
              >{{
                levels(i.priceSekPerKwh) === 'low'
                  ? '↓'
                  : levels(i.priceSekPerKwh) === 'high'
                    ? '↑'
                    : '–'
              }}
              {{ levelLabels[levels(i.priceSekPerKwh)] }}</span
            ><span v-if="i.priceSekPerKwh < 0" class="negative-label">Negativt</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
