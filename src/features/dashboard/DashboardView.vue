<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  Sun,
  ChartNoAxesCombined,
} from '@lucide/vue'
import BatteryRecommendation from './BatteryRecommendation.vue'
import SolarSummary from '../solar/SolarSummary.vue'
import ContextHelp from '../../components/common/ContextHelp.vue'
import PriceBreakdown from '../economics/PriceBreakdown.vue'
import { useEconomics } from '../../composables/useEconomics'
import PriceChart from '../../components/charts/PriceChart.vue'
import PriceControls from '../spot-prices/PriceControls.vue'
import PriceDayNotice from '../spot-prices/PriceDayNotice.vue'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { usePreferencesStore } from '../../stores/preferences'
import { priceStatistics } from '../../domain/calculations/priceStatistics'
import { currentAndNext, rankedPeriods } from '../../domain/spot-prices/analysis'
import { displayDate, intervalTime, stockholmDate } from '../../domain/spot-prices/time'
import { formatPrice, priceUnitLabel } from '../../utils/format'
const prices = useSpotPriceStore()
const preferences = usePreferencesStore()
const mode = ref<'today' | 'tomorrow' | 'both'>('both')
const chargePeriods = ref<{ start: number; end: number }[]>([])
const today = computed(() => prices.day(prices.today))
const tomorrow = computed(() => prices.day(prices.tomorrow))
const all = computed(() => [...today.value.intervals, ...tomorrow.value.intervals])
const results = useEconomics(all)
const current = computed(() => currentAndNext(all.value, prices.now))
const economics = computed(() =>
  current.value.current ? (results.value.get(current.value.current.id) ?? null) : null,
)
const hasEstimate = computed(() =>
  [economics.value?.buy, economics.value?.sell].some(
    (result) => result && result.total !== null && result.estimated,
  ),
)
const stats = computed(() => priceStatistics(today.value.intervals))
const tomorrowStats = computed(() => priceStatistics(tomorrow.value.intervals))
const cheap = computed(() => rankedPeriods(today.value.intervals, 1, 'cheap', 1)[0])
const expensive = computed(() => rankedPeriods(today.value.intervals, 1, 'expensive', 1)[0])
const intervals = computed(() =>
  mode.value === 'both'
    ? all.value
    : mode.value === 'today'
      ? today.value.intervals
      : tomorrow.value.intervals,
)
const shownDates = computed(() =>
  mode.value === 'both'
    ? [prices.today, prices.tomorrow]
    : [mode.value === 'today' ? prices.today : prices.tomorrow],
)
const unit = computed(() => priceUnitLabel(preferences.preferences.priceUnit))
const price = (value: number | null | undefined) =>
  value == null ? '—' : formatPrice(value, preferences.preferences.priceUnit)
const negative = computed(() => today.value.intervals.filter((i) => i.priceSekPerKwh < 0).length)
const periodTime = (time: number) => intervalTime(new Date(time).toISOString())
</script>
<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">
        <span class="greeting-dot" aria-hidden="true"></span>DIN ENERGIÖVERSIKT · {{ prices.area }}
      </p>
      <h1>Din energi, i balans<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">
        {{ displayDate(prices.today) }} · {{ preferences.preferences.city }}. Här ser du dagens
        batteriförslag och elpriser.
      </p>
    </div>
    <span class="tag">Verkliga spotpriser</span>
  </header>
  <BatteryRecommendation @periods="chargePeriods = $event" />
  <SolarSummary />
  <details class="advanced-panel">
    <summary>Ändra visning av elpriser</summary>
    <PriceControls />
  </details>
  <section class="metrics-grid live-metrics current-price-metrics" aria-label="Aktuella priser">
    <article v-for="side in ['buy', 'sell'] as const" :key="side" class="metric-card">
      <div class="metric-top">
        <span>{{ side === 'buy' ? 'Ditt köppris' : 'Ditt säljpris' }}</span>
        <ContextHelp topic="buying" :label="side === 'buy' ? 'köppris' : 'säljpris'" />
      </div>
      <div class="metric-value">
        {{ price(economics?.[side].total) }}<span>{{ unit }}</span>
      </div>
      <p class="metric-footer muted">
        {{
          economics?.[side].total == null
            ? 'Underlag saknas'
            : economics[side].estimated
              ? 'Uppskattat pris'
              : 'Beräknat pris'
        }}
      </p>
    </article>
  </section>
  <p v-if="hasEstimate" class="muted small">
    {{
      economics?.invoiceMonth
        ? 'Beräknat utifrån ditt senast kända elavtal. Det faktiska priset kan skilja sig från fakturan.'
        : 'Beräkningen innehåller uppskattade avtalsuppgifter. Det faktiska priset kan skilja sig från fakturan.'
    }}
  </p>
  <details class="advanced-panel">
    <summary>Så räknas priserna ut</summary>
    <div class="metrics-grid live-metrics">
      <article class="metric-card featured-metric">
        <div class="metric-top">
          <span>Spotpris just nu</span>
          <ContextHelp topic="prices" label="spotpris" />
        </div>
        <div class="metric-value">
          {{ price(current.current?.priceSekPerKwh) }}<span>{{ unit }}</span>
        </div>
        <p class="metric-footer">
          {{
            current.current
              ? `${intervalTime(current.current.startTime)}–${intervalTime(current.current.endTime)}`
              : 'Inget tillgängligt pris för aktuell tid'
          }}
        </p>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span>Skillnad mellan köp och sälj</span>
        </div>
        <div class="metric-value">
          {{ price(economics?.difference) }}<span>{{ unit }}</span>
        </div>
        <p class="metric-footer muted">
          {{
            economics?.difference == null
              ? 'Underlag saknas'
              : hasEstimate
                ? 'Uppskattad skillnad'
                : 'Beräknad skillnad'
          }}
        </p>
      </article>
    </div>
    <PriceBreakdown :economics="economics" />
  </details>
  <PriceDayNotice :date="prices.today" />
  <PriceDayNotice :date="prices.tomorrow" />
  <section class="panel live-price-panel" aria-labelledby="price-heading">
    <div class="panel-heading">
      <div>
        <h2 id="price-heading">Elpriset idag och imorgon</h2>
        <p class="muted">
          Spotpris för {{ prices.area }} · {{ shownDates.map((d) => displayDate(d)).join(' – ') }}
        </p>
      </div>
      <div class="segmented" aria-label="Välj prisdygn">
        <button :aria-pressed="mode === 'today'" @click="mode = 'today'">Idag</button
        ><button :aria-pressed="mode === 'tomorrow'" @click="mode = 'tomorrow'">Imorgon</button
        ><button :aria-pressed="mode === 'both'" @click="mode = 'both'">Båda</button>
      </div>
    </div>
    <PriceChart
      v-if="intervals.length"
      :intervals="intervals"
      :now="prices.now"
      :charge-periods="chargePeriods"
    />
    <div v-else class="price-empty">
      <h3>
        {{
          shownDates.some((d) => prices.day(d).loading) ? 'Hämtar priser…' : 'Inga priser att visa'
        }}
      </h3>
      <p>
        Här visas enbart hämtade spotpriser för det valda dygnet. Inga demopriser används som
        ersättning.
      </p>
    </div>
    <div class="price-summary live-price-summary">
      <div>
        <span class="muted"><ArrowDownRight :size="15" aria-hidden="true" />Dagens lägsta</span
        ><strong
          >{{ price(stats?.min) }} <small>{{ unit }}</small></strong
        >
      </div>
      <div>
        <span class="muted"><ArrowUpRight :size="15" aria-hidden="true" />Dagens högsta</span
        ><strong
          >{{ price(stats?.max) }} <small>{{ unit }}</small></strong
        >
      </div>
      <div>
        <span class="muted">Negativa intervall idag</span
        ><strong
          >{{ today.intervals.length ? negative : '—' }}
          <small>av {{ today.intervals.length }}</small></strong
        >
      </div>
    </div>
  </section>
  <details class="advanced-panel">
    <summary>Mer om dagens och morgondagens priser</summary>
    <section class="metrics-grid live-metrics primary-price-metrics" aria-label="Spotprisstatistik">
      <article class="metric-card">
        <div class="metric-top">
          <span
            >Nästa prisintervall
            <ContextHelp topic="prices" label="nästa spotprisintervall" /></span
          ><Clock3 :size="20" aria-hidden="true" />
        </div>
        <div class="metric-value">
          {{ price(current.next?.priceSekPerKwh) }}<span>{{ unit }}</span>
        </div>
        <p class="metric-footer muted">
          {{ current.next ? `Från ${intervalTime(current.next.startTime)}` : 'Nästa pris saknas' }}
        </p>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span>Dagens medelpris <ContextHelp topic="overview" label="dagens medelpris" /></span
          ><ChartNoAxesCombined :size="20" aria-hidden="true" />
        </div>
        <div class="metric-value">
          {{ price(stats?.average) }}<span>{{ unit }}</span>
        </div>
        <p class="metric-footer muted">Tidsviktat · tillgängliga intervall</p>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span
            >Imorgons medelpris
            <ContextHelp topic="overview" label="morgondagens medelpris" /></span
          ><Sun :size="20" aria-hidden="true" />
        </div>
        <div class="metric-value">
          {{ price(tomorrowStats?.average) }}<span>{{ unit }}</span>
        </div>
        <p class="metric-footer muted">
          {{
            tomorrowStats
              ? 'Publicerade priser'
              : tomorrow.loading
                ? 'Hämtar morgondagens priser…'
                : tomorrow.missing
                  ? 'Ännu inte publicerat'
                  : 'Priser saknas'
          }}
        </p>
      </article>
    </section>
    <section class="panel live-period-panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">PRISBASERAD ÖVERBLICK</p>
          <h2>Dagens timmar att känna till</h2>
        </div>
        <RouterLink class="text-link" to="/elpriser"
          >Se alla perioder <ArrowRight :size="16" aria-hidden="true"
        /></RouterLink>
      </div>
      <div class="insight-grid price-insights">
        <article>
          <span class="eyebrow">↓ BILLIGASTE SAMMANHÄNGANDE TIMMEN</span>
          <h3>
            {{
              cheap
                ? `${periodTime(cheap.start)}–${periodTime(cheap.end)}`
                : 'Tillräckliga priser saknas'
            }}
          </h3>
          <p>{{ price(cheap?.average) }} {{ unit }} i tidsviktat medel</p>
        </article>
        <article>
          <span class="eyebrow">↑ DYRASTE SAMMANHÄNGANDE TIMMEN</span>
          <h3>
            {{
              expensive
                ? `${periodTime(expensive.start)}–${periodTime(expensive.end)}`
                : 'Tillräckliga priser saknas'
            }}
          </h3>
          <p>{{ price(expensive?.average) }} {{ unit }} i tidsviktat medel</p>
        </article>
        <article>
          <span class="eyebrow">PRISSKILLNAD</span>
          <h3>
            {{ price(cheap && expensive ? expensive.average - cheap.average : null) }} {{ unit }}
          </h3>
          <p>Skillnad mellan dyraste och billigaste timmen.</p>
        </article>
      </div>
      <div class="next-cheaper">
        <Clock3 :size="18" aria-hidden="true" />
        <div>
          <strong>Nästa lägre spotpris</strong>
          <p>
            {{
              current.cheaper
                ? `${displayDate(stockholmDate(Date.parse(current.cheaper.startTime)))} kl. ${intervalTime(current.cheaper.startTime)} · ${price(current.cheaper.priceSekPerKwh)} ${unit}`
                : 'Ingen senare billigare period hittad i tillgängliga priser.'
            }}
          </p>
        </div>
      </div>
      <p class="price-disclaimer muted">
        Detta är prisbaserade jämförelser, inte optimerade batteristrategier. Verklig lönsamhet
        beror på elavtal, avgifter, förluster, slitage och förbrukning. Solprognos och
        batteriberäkningar har egna antaganden.
      </p>
    </section>
  </details>
  <p class="attribution">
    Elpriser tillhandahålls av
    <a href="https://www.elprisetjustnu.se/elpris-api" target="_blank" rel="noopener noreferrer"
      >Elpriset just nu.se<span class="sr-only"> (öppnas i ny flik)</span></a
    >. Prisnivåerna i diagrammet jämför visade priser med varandra, inte med ditt totala elpris.
  </p>
</template>
