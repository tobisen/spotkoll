<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  Info,
  Leaf,
  MapPin,
  ShieldCheck,
  Sun,
  Zap,
} from '@lucide/vue'
import PriceChart from '../../components/charts/PriceChart.vue'
import { demoDays } from './demo'
import { priceStatistics } from '../../domain/calculations/priceStatistics'
import { usePreferencesStore } from '../../stores/preferences'
import { formatPrice, priceUnitLabel } from '../../utils/format'

const store = usePreferencesStore()
const day = ref<'today' | 'tomorrow'>('today')
const showDemo = ref(true)
const dataset = computed(() => demoDays[day.value])
const stats = computed(() => priceStatistics(dataset.value.intervals)!)
const example = computed(() => dataset.value.intervals[14]!)
const price = (value: number) => formatPrice(value, store.preferences.priceUnit)
const unit = computed(() => priceUnitLabel(store.preferences.priceUnit))
</script>

<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">
        <span class="greeting-dot" aria-hidden="true"></span>VÄLKOMMEN TILL SOLSMART
      </p>
      <h1>Din energi, i balans<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">En tydligare bild av ditt hem. Och energin som driver det.</p>
    </div>
    <RouterLink class="button outlined plant-button" to="/installningar"
      ><MapPin :size="16" aria-hidden="true" />{{ store.preferences.city }} ·
      {{ store.preferences.area }}<ChevronRight :size="15" aria-hidden="true"
    /></RouterLink>
  </header>

  <div class="demo-banner">
    <Info :size="19" aria-hidden="true" />
    <div>
      <strong>En försmak av din energiöversikt</strong
      ><span
        >Alla priser och energivärden nedan är påhittade demodata. Ingen livehämtning eller
        batteristyrning är ansluten.</span
      >
    </div>
    <button class="demo-toggle" :aria-pressed="showDemo" @click="showDemo = !showDemo">
      {{ showDemo ? 'Dölj demodata' : 'Visa demodata' }}
    </button>
  </div>

  <div v-if="!showDemo" class="panel dashboard-empty">
    <Zap :size="32" aria-hidden="true" />
    <h2>Redo för verkliga data</h2>
    <p class="muted">
      Livepriser kommer i Milestone 2. Visa demodata för att utforska gränssnittet under tiden.
    </p>
    <button class="button primary" @click="showDemo = true">Visa demodata</button>
  </div>

  <template v-else>
    <div class="section-kicker">
      <span>DIN ÖVERBLICK</span
      ><span class="small muted">Exempeldygn · {{ dataset.date }} · SE4</span>
    </div>
    <section class="metrics-grid" aria-label="Nyckeltal med demodata">
      <article class="metric-card featured-metric">
        <div class="metric-top">
          <span>Spotpris i exemplet</span
          ><span class="metric-icon"><Zap :size="19" aria-hidden="true" /></span>
        </div>
        <div class="metric-value">
          {{ price(example.priceSekPerKwh) }}<span>{{ unit }}</span>
        </div>
        <div class="metric-footer">
          <span class="price-pill"
            ><ArrowDownRight :size="14" aria-hidden="true" />Lågt i exemplet</span
          ><span>kl. 14:00 · demo</span>
        </div>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span>Dygnets medelpris</span
          ><span class="metric-icon neutral-icon"
            ><ChartNoAxesCombined :size="19" aria-hidden="true"
          /></span>
        </div>
        <div class="metric-value">
          {{ price(stats.average) }}<span>{{ unit }}</span>
        </div>
        <div class="metric-footer muted">
          <span>Tidsviktat genomsnitt</span><span class="mini-tag">Demo</span>
        </div>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span>Solproduktion</span
          ><span class="metric-icon solar-icon"><Sun :size="20" aria-hidden="true" /></span>
        </div>
        <div class="metric-value">{{ day === 'today' ? '32,4' : '38,6' }}<span>kWh</span></div>
        <div class="metric-footer muted">
          <span>Exempel på en solprognos</span><span class="mini-tag">Demo</span>
        </div>
      </article>
      <article class="metric-card">
        <div class="metric-top">
          <span>Batterinivå</span
          ><span class="metric-icon battery-icon"
            ><BatteryCharging :size="20" aria-hidden="true"
          /></span>
        </div>
        <div class="metric-value">62<span>%</span></div>
        <div class="metric-footer muted">
          <span>Exempel · 6,2 av 10 kWh</span><span class="mini-tag">Demo</span>
        </div>
        <div class="battery-meter" aria-hidden="true"><span></span></div>
      </article>
    </section>

    <div class="dashboard-middle">
      <section class="panel price-panel" aria-labelledby="price-heading">
        <div class="panel-heading">
          <div>
            <h2 id="price-heading">Elpriset under dygnet <span class="mini-tag">Demo</span></h2>
            <p class="muted small">Syntetiska spotpriser utan moms, skatt eller avgifter.</p>
          </div>
          <div class="segmented" aria-label="Välj exempeldygn">
            <button :aria-pressed="day === 'today'" @click="day = 'today'">15 juni</button
            ><button :aria-pressed="day === 'tomorrow'" @click="day = 'tomorrow'">16 juni</button>
          </div>
        </div>
        <div class="chart-legend">
          <span><i class="legend-dot low"></i>Lågt</span
          ><span><i class="legend-dot medium"></i>Mellan</span
          ><span><i class="legend-dot high"></i>Högt</span
          ><span class="example-marker">Exempeltid: 14:00</span>
        </div>
        <PriceChart :intervals="dataset.intervals" :example-time="example.startTime" />
        <div class="price-summary">
          <div>
            <span class="muted small"
              ><ArrowDownRight :size="15" aria-hidden="true" />Lägsta pris</span
            ><strong
              >{{ price(stats.min) }} <small>{{ unit }}</small></strong
            >
          </div>
          <div>
            <span class="muted small"
              ><ArrowUpRight :size="15" aria-hidden="true" />Högsta pris</span
            ><strong
              >{{ price(stats.max) }} <small>{{ unit }}</small></strong
            >
          </div>
          <div>
            <span class="muted small">Datakälla</span
            ><strong class="demo-source">Syntetiskt exempel</strong>
          </div>
        </div>
      </section>

      <section class="solar-preview" aria-labelledby="solar-heading">
        <div class="solar-card-heading">
          <span class="eyebrow">TA VARA PÅ SOLEN</span><Sun :size="22" aria-hidden="true" />
        </div>
        <div class="solar-illustration" aria-hidden="true">
          <div class="sun-orbit orbit-one"></div>
          <div class="sun-orbit orbit-two"></div>
          <div class="illustrated-sun"><Sun :size="52" :stroke-width="1.3" /></div>
          <div class="solar-hills hill-back"></div>
          <div class="solar-hills hill-front"></div>
          <div class="panel-drawing">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
        </div>
        <div class="solar-card-copy">
          <span class="mini-tag">Kommande funktion</span>
          <h2 id="solar-heading">Lite mer solsken.<br />Lite bättre framförhållning.</h2>
          <p>Se när solen kan fylla ditt batteri, så att du kan planera för resten.</p>
          <RouterLink class="solar-link" to="/solprognos"
            >Upptäck solprognosen<ArrowRight :size="17" aria-hidden="true"
          /></RouterLink>
        </div>
      </section>
    </div>

    <section class="panel next-steps" aria-labelledby="next-heading">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">NÄSTA STEG FÖR DITT HEM</p>
          <h2 id="next-heading">Mer insikt. Smartare beslut.</h2>
        </div>
        <span class="tag"><Leaf :size="14" aria-hidden="true" />Under utveckling</span>
      </div>
      <div class="insight-grid">
        <RouterLink to="/batteri" class="insight-item"
          ><span class="insight-icon battery-icon"
            ><BatteryCharging :size="22" aria-hidden="true"
          /></span>
          <div>
            <h3>Hitta batteriets potential</h3>
            <p>Jämför laddningsstrategier med hänsyn till förluster och slitage.</p>
            <span
              >Utforska batteri <ArrowUpRight :size="14" aria-hidden="true"
            /></span></div></RouterLink
        ><RouterLink to="/ekonomi" class="insight-item"
          ><span class="insight-icon solar-icon"><Zap :size="22" aria-hidden="true" /></span>
          <div>
            <h3>Förstå hela elpriset</h3>
            <p>Se hur ditt avtal, nätavgifter och moms påverkar kostnaden.</p>
            <span
              >Utforska ekonomi <ArrowUpRight :size="14" aria-hidden="true"
            /></span></div></RouterLink
        ><RouterLink to="/energilogg" class="insight-item"
          ><span class="insight-icon neutral-icon"
            ><ShieldCheck :size="22" aria-hidden="true"
          /></span>
          <div>
            <h3>Samla dina energivärden</h3>
            <p>Följ din förbrukning över tid med en lokal, personlig energilogg.</p>
            <span>Utforska energiloggen <ArrowUpRight :size="14" aria-hidden="true" /></span></div
        ></RouterLink>
      </div>
    </section>
    <p class="dashboard-footnote">
      <CircleHelp :size="15" aria-hidden="true" />Demonstrationen använder en fast sommardag.
      Värdena gäller inte din anläggning eller dagens datum.
    </p>
  </template>
</template>
