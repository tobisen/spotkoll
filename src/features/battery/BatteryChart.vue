<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Tooltip,
  Legend,
  type ChartOptions,
} from 'chart.js'
import type { SpotPriceInterval } from '../../domain/models/energy'
import type { Scenario } from '../../domain/battery/simulator'
import { stockholmTime } from '../../utils/format'
ChartJS.register(LineElement, PointElement, LinearScale, Tooltip, Legend)
const props = defineProps<{
  points: { time: number; soc: number }[]
  intervals: SpotPriceInterval[]
  scenario: Scenario
}>()
const data = computed(() => ({
  datasets: [
    {
      label: 'Laddningsnivå, %',
      data: props.points.map((p) => ({ x: p.time, y: p.soc })),
      borderColor: '#398268',
      yAxisID: 'soc',
      pointRadius: 2,
    },
    ...(['charge', 'discharge'] as const).map((kind) => ({
      label:
        kind === 'charge'
          ? 'Laddningsperiod · spotpris, kr/kWh'
          : 'Urladdningsperiod · spotpris, kr/kWh',
      data: props.intervals
        .filter(
          (i) =>
            Date.parse(i.startTime) >=
              (kind === 'charge' ? props.scenario.chargeStart : props.scenario.dischargeStart) &&
            Date.parse(i.endTime) <=
              (kind === 'charge' ? props.scenario.chargeEnd : props.scenario.dischargeEnd),
        )
        .flatMap((i) => [
          { x: Date.parse(i.startTime), y: i.priceSekPerKwh },
          { x: Date.parse(i.endTime), y: i.priceSekPerKwh },
        ]),
      borderColor: kind === 'charge' ? '#3477aa' : '#a06d35',
      yAxisID: 'price',
      pointRadius: 0,
    })),
  ],
}))
const options: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  parsing: false,
  animation: false,
  scales: {
    x: {
      type: 'linear',
      ticks: { callback: (value) => stockholmTime(new Date(Number(value)).toISOString()) },
    },
    soc: { min: 0, max: 100, title: { display: true, text: '%' } },
    price: {
      position: 'right',
      grid: { drawOnChartArea: false },
      title: { display: true, text: 'Spotpris kr/kWh' },
    },
  },
  plugins: {
    tooltip: {
      callbacks: {
        title: (items) =>
          items[0]?.parsed.x != null
            ? stockholmTime(new Date(items[0].parsed.x).toISOString())
            : '',
      },
    },
  },
}
</script>
<template>
  <div style="height: 320px">
    <Line
      :data="data"
      :options="options"
      role="img"
      aria-label="Simulerad laddningsnivå och spotpriser under valda laddnings- och urladdningsperioder"
    />
  </div>
  <details>
    <summary>Laddningsnivå i tabell</summary>
    <ul>
      <li v-for="p in points" :key="p.time">
        {{ new Date(p.time).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }) }} ·
        {{ p.soc.toFixed(1) }} %
      </li>
    </ul>
  </details>
</template>
