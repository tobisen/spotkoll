<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import type { SpotPriceInterval } from '../../domain/models/energy'
import { formatPrice, priceUnitLabel, stockholmTime } from '../../utils/format'
import { usePreferencesStore } from '../../stores/preferences'
import { resolvedTheme } from '../../composables/useTheme'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)
const props = defineProps<{ intervals: SpotPriceInterval[]; exampleTime?: string }>()
const store = usePreferencesStore()
const showTable = ref(false)
const unit = computed(() => store.preferences.priceUnit)
const price = (value: number) => value * (unit.value === 'ore' ? 100 : 1)
const data = computed(() => ({
  labels: props.intervals.map((i) => stockholmTime(i.startTime)),
  datasets: [
    {
      label: `Demopris (${priceUnitLabel(unit.value)})`,
      data: props.intervals.map((i) => price(i.priceSekPerKwh)),
      backgroundColor: props.intervals.map((i) =>
        i.startTime === props.exampleTime
          ? '#176044'
          : i.priceSekPerKwh < 0
            ? '#3d8d85'
            : i.priceSekPerKwh < 0.35
              ? '#8bb79c'
              : i.priceSekPerKwh < 0.65
                ? '#d9b866'
                : '#c88770',
      ),
      borderRadius: 4,
      maxBarThickness: 26,
      barPercentage: 0.75,
      categoryPercentage: 0.95,
    },
  ],
}))
const options = computed<ChartOptions<'bar'>>(() => {
  const dark = resolvedTheme.value === 'dark'
  const text = dark ? '#b1c2b9' : '#63756b'
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item) =>
            `${formatPrice(Number(item.raw) / (unit.value === 'ore' ? 100 : 1), unit.value)} ${priceUnitLabel(unit.value)} · demo`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: text,
          autoSkip: true,
          maxTicksLimit: 9,
          maxRotation: 0,
          font: { size: 11 },
        },
      },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: dark ? '#2b3c33' : '#edf1ee' },
        ticks: { color: text, maxTicksLimit: 5, padding: 10, font: { size: 11 } },
      },
    },
  }
})
</script>

<template>
  <div class="chart-unit">{{ priceUnitLabel(unit) }} · demodata</div>
  <div class="price-chart">
    <Bar
      :data="data"
      :options="options"
      role="img"
      aria-label="Stapeldiagram med syntetiska spotpriser. Alla värden finns även i pristabellen."
    />
  </div>
  <div class="chart-bottom">
    <span class="small muted">Timintervall · Europe/Stockholm</span
    ><button
      class="text-link"
      :aria-expanded="showTable"
      aria-controls="price-table"
      @click="showTable = !showTable"
    >
      {{ showTable ? 'Dölj pristabell' : 'Visa som tabell' }}
    </button>
  </div>
  <div v-if="showTable" id="price-table" class="table-scroll">
    <table>
      <caption>
        Exempelpriser – syntetiska demodata, inte verkliga spotpriser
      </caption>
      <thead>
        <tr>
          <th scope="col">Intervall</th>
          <th scope="col">{{ priceUnitLabel(unit) }}</th>
          <th scope="col">Prisnivå i exemplet</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="interval in intervals" :key="interval.id">
          <th scope="row">
            {{ stockholmTime(interval.startTime) }}–{{ stockholmTime(interval.endTime) }}
          </th>
          <td>{{ formatPrice(interval.priceSekPerKwh, unit) }}</td>
          <td>
            {{
              interval.priceSekPerKwh < 0
                ? 'Negativt'
                : interval.priceSekPerKwh < 0.35
                  ? 'Lågt'
                  : interval.priceSekPerKwh < 0.65
                    ? 'Mellan'
                    : 'Högt'
            }}{{ interval.startTime === exampleTime ? ' · exempeltid' : '' }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
