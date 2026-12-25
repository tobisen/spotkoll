<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Tooltip,
  Filler,
  type ChartOptions,
  type Plugin,
  type ChartData,
} from 'chart.js'
import type { SpotPriceInterval } from '../../domain/models/energy'
import { usePreferencesStore } from '../../stores/preferences'
import { resolvedTheme } from '../../composables/useTheme'
import { priceUnitLabel, stockholmTime } from '../../utils/format'
import { intervalTime, stockholmDate } from '../../domain/spot-prices/time'
import { levelLabels, priceLevels } from '../../domain/spot-prices/analysis'
import { useEconomics } from '../../composables/useEconomics'
import ContextHelp from '../common/ContextHelp.vue'
import PriceTable from '../../features/spot-prices/PriceTable.vue'
ChartJS.register(LineElement, PointElement, LinearScale, Tooltip, Filler)
const props = withDefaults(
  defineProps<{
    intervals: SpotPriceInterval[]
    now?: number
    tableInitiallyOpen?: boolean
    chargePeriods?: { start: number; end: number }[]
  }>(),
  { now: 0, tableInitiallyOpen: false, chargePeriods: () => [] },
)
const chartRef = ref<{ chart: ChartJS<'line'> | null } | null>(null)
watch(
  () => props.now,
  () => chartRef.value?.chart?.draw(),
  { flush: 'post' },
)
const settings = usePreferencesStore()
const showTable = ref(props.tableInitiallyOpen)
const unit = computed(() => settings.preferences.priceUnit)
const factor = computed(() => (unit.value === 'ore' ? 100 : 1))
const economics = useEconomics(computed(() => props.intervals))
const show = ref({ spot: true, buy: true, sell: true })
const series = [
  { key: 'buy', label: 'Köppris', color: '#3477aa', dark: '#8ac6f1', dash: [8, 3] },
  { key: 'sell', label: 'Säljpris', color: '#8c539d', dark: '#d9a8e8', dash: [2, 4] },
] as const
const available = computed(() => ({
  buy: [...economics.value.values()].some((row) => row.buy.total !== null),
  sell: [...economics.value.values()].some((row) => row.sell.total !== null),
}))
const estimates = computed(() =>
  [...economics.value.values()].some(
    (row) =>
      (show.value.buy && row.buy.total !== null && row.buy.estimated) ||
      (show.value.sell && row.sell.total !== null && row.sell.estimated),
  ),
)
const level = computed(() => priceLevels(props.intervals))
interface ChartPoint {
  x: number
  y: number
  interval?: SpotPriceInterval
}
const points = computed<ChartPoint[]>(() => {
  const result: ChartPoint[] = []
  for (const i of [...props.intervals].sort(
    (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime),
  )) {
    const start = Date.parse(i.startTime),
      end = Date.parse(i.endTime)
    if (result.length && result.at(-1)!.x < start)
      result.push({ x: result.at(-1)!.x + 1, y: Number.NaN })
    result.push(
      { x: start, y: i.priceSekPerKwh * factor.value, interval: i },
      { x: end, y: i.priceSekPerKwh * factor.value, interval: i },
    )
  }
  return result
})
const data = computed<ChartData<'line', ChartPoint[]>>(() => {
  const palette =
    resolvedTheme.value === 'dark'
      ? { low: '#69b693', normal: '#d5af5d', high: '#df9b86' }
      : { low: '#398268', normal: '#a37b27', high: '#ba624d' }
  return {
    datasets: [
      {
        label: 'Spotpris',
        hidden: !show.value.spot,
        data: points.value,
        parsing: false,
        stepped: 'after',
        spanGaps: false,
        fill: 'origin',
        backgroundColor: '#78978810',
        borderColor: '#8a998e',
        borderWidth: 1,
        pointRadius: 0,
      },
      ...(['low', 'normal', 'high'] as const).map((kind) => ({
        label: levelLabels[kind],
        hidden: !show.value.spot,
        data: points.value.map((p) => ({
          ...p,
          y: p.interval && level.value(p.interval.priceSekPerKwh) === kind ? p.y : Number.NaN,
        })),
        parsing: false as const,
        stepped: 'after' as const,
        spanGaps: false,
        borderColor: palette[kind],
        backgroundColor: palette[kind],
        borderWidth: 2,
        pointRadius: kind === 'high' ? 2 : 1,
        pointStyle:
          kind === 'high'
            ? ('triangle' as const)
            : kind === 'low'
              ? ('circle' as const)
              : ('rect' as const),
        fill: false,
      })),
      ...series
        .filter((entry) => available.value[entry.key] && show.value[entry.key])
        .map((entry) => ({
          label: entry.label,
          data: points.value.map((p) => {
            const value = p.interval ? economics.value.get(p.interval.id)?.[entry.key].total : null
            return { ...p, y: value == null ? Number.NaN : value * factor.value }
          }),
          parsing: false as const,
          stepped: 'after' as const,
          spanGaps: false,
          borderColor: resolvedTheme.value === 'dark' ? entry.dark : entry.color,
          borderDash: [...entry.dash],
          borderWidth: 2,
          pointRadius: 0,
        })),
    ],
  }
})
const options = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { intersect: false, mode: 'index', axis: 'x' },
  plugins: {
    legend: { display: false },
    tooltip: {
      filter: (item) => item.datasetIndex > 0 && Number.isFinite((item.raw as ChartPoint).y),
      callbacks: {
        title: (items) => {
          const i = (items[0]?.raw as ChartPoint | undefined)?.interval
          return i
            ? `${stockholmDate(Date.parse(i.startTime))} · ${intervalTime(i.startTime)}–${intervalTime(i.endTime)}`
            : ''
        },
        label: (item) => {
          const point = item.raw as ChartPoint
          const i = point.interval
          const formatted = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 8 }).format(
            point.y,
          )
          if (item.datasetIndex > 3 && i) {
            const estimated = economics.value.get(i.id)?.[
              item.dataset.label === 'Köppris' ? 'buy' : 'sell'
            ].estimated
            return `${item.dataset.label}: ${formatted} ${priceUnitLabel(unit.value)} · ${estimated ? 'Uppskattat' : 'Beräknat'}`
          }
          return i
            ? `${new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 8 }).format(i.priceSekPerKwh * factor.value)} ${priceUnitLabel(unit.value)} · ${levelLabels[level.value(i.priceSekPerKwh)]}`
            : ''
        },
      },
    },
  },
  scales: {
    x: {
      type: 'linear',
      grid: { display: false },
      border: { display: false },
      afterBuildTicks: (scale) => {
        const step = (scale.max - scale.min > 25 * 3_600_000 ? 6 : 3) * 3_600_000
        const ticks = []
        for (let value = scale.min; value <= scale.max; value += step) ticks.push({ value })
        if (ticks.at(-1)?.value !== scale.max) ticks.push({ value: scale.max })
        scale.ticks = ticks
      },
      ticks: {
        color: resolvedTheme.value === 'dark' ? '#b1c2b9' : '#63756b',
        maxTicksLimit: 7,
        maxRotation: 0,
        callback: (value) => {
          const iso = new Date(Number(value)).toISOString()
          return points.value.at(-1)!.x - points.value[0]!.x > 25 * 3_600_000
            ? `${stockholmDate(Number(value)).slice(5)} ${stockholmTime(iso)}`
            : stockholmTime(iso)
        },
      },
      min: points.value[0]?.x,
      max: points.value.at(-1)?.x,
    },
    y: {
      border: { display: false },
      grid: { color: resolvedTheme.value === 'dark' ? '#32473a' : '#e5ece6' },
      ticks: { color: resolvedTheme.value === 'dark' ? '#b1c2b9' : '#63756b', maxTicksLimit: 6 },
    },
  },
}))
const chargeHighlight: Plugin<'line'> = {
  id: 'charge-highlight',
  beforeDatasetsDraw(chart) {
    const scale = chart.scales.x
    if (!scale) return
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.fillStyle =
      resolvedTheme.value === 'dark' ? 'rgba(125, 196, 150, 0.18)' : 'rgba(59, 145, 95, 0.16)'
    for (const period of props.chargePeriods ?? []) {
      const left = Math.max(chartArea.left, scale.getPixelForValue(period.start))
      const right = Math.min(chartArea.right, scale.getPixelForValue(period.end))
      if (right > left)
        ctx.fillRect(left, chartArea.top, right - left, chartArea.bottom - chartArea.top)
    }
    ctx.restore()
  },
}
const currentTime: Plugin<'line'> = {
  id: 'current-time',
  afterDraw(chart) {
    const x = chart.scales.x
    if (!x || props.now < x.min || props.now > x.max) return
    const pixel = x.getPixelForValue(props.now)
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.strokeStyle = resolvedTheme.value === 'dark' ? '#c1e0ca' : '#244f38'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(pixel, chartArea.top)
    ctx.lineTo(pixel, chartArea.bottom)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = ctx.strokeStyle
    ctx.font = '12px sans-serif'
    ctx.textAlign = pixel > chartArea.right - 30 ? 'right' : 'left'
    ctx.fillText('Nu', pixel + (pixel > chartArea.right - 30 ? -5 : 5), chartArea.top + 13)
    ctx.restore()
  },
}
</script>
<template>
  <div class="series-controls" aria-label="Prislinjer">
    <label class="check-field"><input v-model="show.spot" type="checkbox" /> Spotpris</label>
    <label v-for="entry in series" :key="entry.key" class="check-field">
      <input
        :checked="available[entry.key] && show[entry.key]"
        type="checkbox"
        :disabled="!available[entry.key]"
        @change="show[entry.key] = ($event.target as HTMLInputElement).checked"
      />
      {{ entry.label }}
      <i
        v-if="available[entry.key]"
        class="series-swatch"
        :class="entry.key"
        aria-hidden="true"
      ></i>
    </label>
    <ContextHelp topic="buying" label="prislinjer" />
  </div>
  <p v-if="estimates" class="muted small">
    Ett eller flera beräknade priser bygger på uppskattade uppgifter. Se pristabellen.
  </p>
  <div v-if="show.spot" class="chart-legend live-legend">
    <span><i class="legend-dot low"></i>↓ Lågt</span
    ><span><i class="legend-dot medium"></i>– Normalt</span
    ><span><i class="legend-dot high"></i>↑ Högt</span
    ><span class="example-marker">Relativt visade priser</span>
  </div>
  <div class="chart-unit">{{ priceUnitLabel(unit) }} · spotpris före moms och avgifter</div>
  <div class="price-chart live-chart">
    <Line
      ref="chartRef"
      :data="data"
      :options="options"
      :plugins="[chargeHighlight, currentTime]"
      role="img"
      aria-label="Valda priser över faktisk tid. En streckad linje markerar nu. Grön bakgrund visar föreslagen laddning när ett förslag finns. Luckor visas som avbrott. Exakta tider och värden finns i pristabellen."
    />
  </div>
  <div class="chart-bottom">
    <span class="small muted"
      >Svensk tid · streckad linje = nu<span v-if="chargePeriods?.length">
        · grön bakgrund = föreslagen laddning</span
      ></span
    ><button class="text-link" :aria-expanded="showTable" @click="showTable = !showTable">
      {{ showTable ? 'Dölj pristabell' : 'Visa som tabell' }}
    </button>
  </div>
  <PriceTable
    v-if="showTable"
    :intervals="intervals"
    :economics="economics"
    :show-spot="show.spot"
    :show-buy="show.buy && available.buy"
    :show-sell="show.sell && available.sell"
  />
</template>
