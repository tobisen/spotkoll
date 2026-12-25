<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import { useSpotPriceStore } from '../../stores/spotPrices'
import { useEconomics } from '../../composables/useEconomics'
import { datedContract } from '../../domain/economics/prices'
import { simulateBattery, type Scenario } from '../../domain/battery/simulator'
import { number } from '../../utils/format'
import ContextHelp from '../../components/common/ContextHelp.vue'
import PriceDayNotice from '../spot-prices/PriceDayNotice.vue'
import BatteryChart from './BatteryChart.vue'
import SimulationLedger from './SimulationLedger.vue'

const home = useHomeSettingsStore()
const prices = useSpotPriceStore()
const intervals = computed(() =>
  [...prices.day(prices.today).intervals, ...prices.day(prices.tomorrow).intervals].sort(
    (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime),
  ),
)
const economics = useEconomics(intervals)
const scenario = ref<Scenario>({
  currentSoc: home.settings.battery.currentSoc?.amount ?? null,
  targetSoc: home.settings.battery.maxSoc?.amount ?? null,
  source: 'grid',
  chargeStart: NaN,
  chargeEnd: NaN,
  dischargeStart: NaN,
  dischargeEnd: NaN,
  householdPower: null,
  solarPower: null,
  initialCost: null,
})
watch(
  () => home.ready,
  () => {
    scenario.value.currentSoc = home.settings.battery.currentSoc?.amount ?? null
    scenario.value.targetSoc = home.settings.battery.maxSoc?.amount ?? null
  },
)
const windows = [
  ['chargeStart', 'Laddning från', 'startTime'],
  ['chargeEnd', 'Laddning till', 'endTime'],
  ['dischargeStart', 'Urladdning från', 'startTime'],
  ['dischargeEnd', 'Urladdning till', 'endTime'],
] as const
const fuse = computed(() => {
  const dates = intervals.value.filter(
    (i) =>
      Date.parse(i.endTime) > scenario.value.chargeStart &&
      Date.parse(i.startTime) < scenario.value.dischargeEnd,
  )
  const values = dates.map(
    (i) =>
      datedContract(
        home.settings.contracts,
        new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(
          new Date(i.startTime),
        ),
      )?.network.fuse?.amount,
  )
  return !values.length || values.some((v) => v == null) ? null : Math.min(...(values as number[]))
})
const result = computed(() =>
  simulateBattery(
    home.settings.battery,
    fuse.value,
    intervals.value.map((i) => ({
      start: Date.parse(i.startTime),
      end: Date.parse(i.endTime),
      buy: economics.value.get(i.id)?.buy.total ?? null,
      sell: economics.value.get(i.id)?.sell.total ?? null,
      spot: i.priceSekPerKwh,
    })),
    scenario.value,
  ),
)
const destination = ref<'home' | 'sell'>('home')
const selected = computed(() => (result.value.ok ? result.value[destination.value] : null))
const money = (value: number | null) => (value === null ? 'Okänt' : number(value, 2) + ' kr')
const label = (time: string | number) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(time))
function numeric(event: Event) {
  const value = (event.target as HTMLInputElement).valueAsNumber
  return Number.isFinite(value) ? value : null
}
const rows = computed(() =>
  result.value.ok
    ? ([
        [
          'Laddningskostnad / solelens alternativkostnad',
          result.value.home.cost,
          result.value.sell.cost,
        ],
        [
          'Undviken elkostnad / försäljningsintäkt',
          result.value.home.benefit,
          result.value.sell.benefit,
        ],
        [
          'Kostnad för använd energi från startnivån',
          result.value.home.initialValue,
          result.value.sell.initialValue,
        ],
        ['Netto före slitage', result.value.home.beforeWear, result.value.sell.beforeWear],
        ['Netto efter slitage', result.value.home.afterWear, result.value.sell.afterWear],
      ] as const)
    : [],
)
</script>

<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">SIMULERAT SCENARIO</p>
      <h1>Batterisimulator<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Jämför vad lagrad el kan vara värd för ditt hushåll.</p>
    </div>
  </header>
  <section class="panel settings-panel">
    <h2>Ditt batteri <ContextHelp topic="simulation" label="batterisimulering" /></h2>
    <p>
      {{ home.settings.battery.manufacturer }} {{ home.settings.battery.model }} ·
      {{
        home.settings.battery.usable
          ? number(home.settings.battery.usable.amount, 2) + ' kWh användbar kapacitet'
          : 'Användbar kapacitet okänd'
      }}
    </p>
    <p class="muted">
      Simuleringen bygger på dina batteriantaganden och köp- och säljpriser. Uppskattade
      avtalsvärden kan ingå.
      <RouterLink to="/installningar?del=batteri">Ändra batteriuppgifter</RouterLink>
    </p>
    <p v-if="!home.ready" role="status">Läser batteriinställningar…</p>
    <fieldset class="guide-fields" :disabled="!home.ready">
      <legend class="sr-only">Simuleringsantaganden</legend>
      <div
        class="battery-meter"
        role="img"
        :aria-label="
          scenario.currentSoc === null
            ? 'Aktuell laddningsnivå okänd'
            : 'Aktuell laddningsnivå ' + scenario.currentSoc + ' procent'
        "
      >
        <div :style="{ width: (scenario.currentSoc ?? 0) + '%' }"></div>
        <strong>{{ scenario.currentSoc === null ? 'Okänt' : scenario.currentSoc + ' %' }}</strong>
      </div>
      <div class="form-grid">
        <div
          v-for="[key, title] in [
            ['currentSoc', 'Aktuell laddningsnivå'],
            ['targetSoc', 'Önskad laddningsnivå'],
          ] as const"
          :key="key"
        >
          <label
            >{{ title }}, %<input
              :value="scenario[key] ?? ''"
              type="number"
              min="0"
              max="100"
              placeholder="Okänt"
              @input="scenario[key] = numeric($event)"
          /></label>
          <input
            :aria-label="title + ', reglage'"
            :value="scenario[key] ?? 0"
            type="range"
            min="0"
            max="100"
            @input="scenario[key] = numeric($event)"
          />
        </div>
        <label
          >Ladda från<select v-model="scenario.source" aria-label="Ladda från">
            <option value="grid">Elnätet</option>
            <option value="solar">Solpanelernas överskott</option>
          </select></label
        >
        <label
          >Hushållets samtidiga effektbehov, kW<input
            :value="scenario.householdPower ?? ''"
            type="number"
            min="0"
            step="any"
            placeholder="Okänt"
            @input="scenario.householdPower = numeric($event)"
        /></label>
        <label v-if="scenario.source === 'solar'"
          >Tillgängligt solelöverskott, kW<input
            :value="scenario.solarPower ?? ''"
            type="number"
            min="0"
            step="any"
            placeholder="Okänt"
            @input="scenario.solarPower = numeric($event)"
        /></label>
        <details class="advanced-panel">
          <summary>Mer om energi som redan finns i batteriet</summary>
          <label
            >Kostnad för redan lagrad energi, kr/lagrad kWh<input
              :value="scenario.initialCost ?? ''"
              type="number"
              step="any"
              placeholder="Okänt"
              @input="scenario.initialCost = numeric($event)"
          /></label>
        </details>
      </div>
      <p class="small muted">
        Hushållets effektbehov antas konstant hela de visade dygnen. Solelöverskottet antas konstant
        under laddningsperioden. Kostnaden för redan lagrad energi behövs bara om startnivåns energi
        används. Nivåerna och periodvalen gäller detta besök.
      </p>
    </fieldset>
  </section>
  <section class="panel settings-panel">
    <h2>Välj prisperioder</h2>
    <PriceDayNotice :date="prices.today" /><PriceDayNotice :date="prices.tomorrow" />
    <button class="button subtle" type="button" @click="prices.refresh(true)">
      Uppdatera priser
    </button>
    <p v-if="!intervals.length" role="status">
      Vänta på priser eller försök uppdatera för att välja perioder.
    </p>
    <div v-else class="form-grid">
      <label v-for="[key, title, edge] in windows" :key="key"
        >{{ title }}
        <select v-model="scenario[key]" :aria-label="title">
          <option :value="NaN">Välj tid</option>
          <option
            v-for="interval in intervals"
            :key="interval.id"
            :value="Date.parse(interval[edge])"
          >
            {{ label(interval[edge]) }} · köp
            {{
              economics.get(interval.id)?.buy.total == null
                ? 'okänt'
                : number(economics.get(interval.id)!.buy.total!, 2)
            }}
            / sälj
            {{
              economics.get(interval.id)?.sell.total == null
                ? 'okänt'
                : number(economics.get(interval.id)!.sell.total!, 2)
            }}
            kr/kWh
          </option>
        </select>
      </label>
    </div>
    <p class="small muted">
      Laddningen sker först, följd av urladdningen. Varje val omfattar hela prisintervallet. Tider
      visas i svensk tid.
    </p>
  </section>
  <section class="panel settings-panel" aria-labelledby="simulation-result">
    <h2 id="simulation-result">Simulerat resultat</h2>
    <div v-if="!result.ok" role="status">
      <p>Komplettera för att simulera.</p>
      <ul>
        <li v-for="item in result.missing" :key="item">{{ item }}</li>
      </ul>
    </div>
    <template v-else>
      <p>
        Huvudsäkring {{ fuse }} A ger cirka {{ number(result.gridPower, 2) }} kW vid balanserad
        trefaslast och 230 V per fas. Laddningen begränsas till
        {{ number(result.availableChargePower, 2) }} kW. Ojämn faslast och Emaldos energilägen kan
        minska utrymmet.
      </p>
      <p>
        Beräknad tid till önskad nivå
        {{
          result.requiredChargeHours === null
            ? 'kan inte beräknas vid noll tillgänglig effekt'
            : number(result.requiredChargeHours, 2) + ' timmar'
        }}. Aktiv laddning under vald period {{ number(result.home.chargeHours, 2) }} timmar.
      </p>
      <p
        v-if="
          result.requiredChargeHours === null ||
          result.requiredChargeHours > (scenario.chargeEnd - scenario.chargeStart) / 3600000
        "
        class="warning-notice"
      >
        Önskad nivå nås inte under vald laddningsperiod.
      </p>
      <label
        >Visa kurva och uppföljning för<select
          v-model="destination"
          aria-label="Visa kurva och uppföljning för"
        >
          <option value="home">Egen användning</option>
          <option value="sell">Försäljning</option>
        </select></label
      >
      <BatteryChart
        v-if="selected"
        :points="selected.points"
        :intervals="intervals"
        :scenario="scenario"
      />
      <div class="simulation-table">
        <table>
          <caption>
            Ekonomisk jämförelse i kronor
          </caption>
          <thead>
            <tr>
              <th scope="col">Resultat</th>
              <th scope="col">Egen användning</th>
              <th scope="col">Försäljning</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="[title, own, sale] in rows" :key="title">
              <th scope="row">{{ title }}</th>
              <td>{{ money(own) }}</td>
              <td>{{ money(sale) }}</td>
            </tr>
            <tr>
              <th scope="row">Levererad energi</th>
              <td>{{ number(result.home.output, 2) }} kWh</td>
              <td>{{ number(result.sell.output, 2) }} kWh</td>
            </tr>
            <tr>
              <th scope="row">Energiförluster</th>
              <td>{{ number(result.home.losses, 2) }} kWh</td>
              <td>{{ number(result.sell.losses, 2) }} kWh</td>
            </tr>
            <tr>
              <th scope="row">Slutnivå</th>
              <td>{{ number(result.home.finalSoc) }} %</td>
              <td>{{ number(result.sell.finalSoc) }} %</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template v-if="selected">
        <p>
          {{ number(selected.input, 2) }} kWh laddas in. {{ number(selected.output, 2) }} kWh
          levereras efter förluster. {{ number(selected.remainingAddedKwh, 2) }} kWh av tillförd
          lagrad energi finns kvar vid slutet och värderas inte i nettot.
        </p>
        <p
          v-if="selected.beforeWear !== null"
          :class="selected.beforeWear < 0 ? 'warning-notice' : ''"
        >
          Scenariot ger {{ money(selected.beforeWear) }} före slitage.
          {{
            selected.beforeWear < 0
              ? 'Scenariot är olönsamt med dessa antaganden.'
              : 'Resultatet gäller de valda perioderna.'
          }}
        </p>
        <p v-else class="warning-notice">
          Ekonomiskt netto är okänt. Kontrollera köp- och säljpriser samt kostnaden för använd
          energi från startnivån.
        </p>
        <p v-if="selected.breakEven !== null">
          För att täcka laddningskostnaden och använd startenergi behövs i genomsnitt
          {{ number(selected.breakEven, 3) }} kr per levererad kWh före slitage.
        </p>
        <p v-if="selected.afterWear !== null && selected.afterWear < 0" class="warning-notice">
          Efter angivet slitage är scenariot olönsamt.
        </p>
      </template>
      <p v-if="home.settings.battery.wear === null">
        Slitagekostnad är okänd. Ange den i batteriinställningarna för netto efter slitage.
      </p>
      <p v-if="scenario.source === 'grid'" class="warning-notice">
        Försäljning av nätladdad batteriel är ett villkorat scenario tills dina avtalsvillkor har
        bekräftats. Säljpriset används som ett kalkylantagande.
      </p>
      <p class="small muted">
        Vid solelsladdning räknas den uteblivna försäljningsintäkten som kostnad. Egen användning
        begränsas av angivet effektbehov. Olika slutnivåer innebär att scenarierna levererar olika
        mängd energi. Fasta avgifter, nya effektavgifter och intäkter från stödtjänster ingår inte.
      </p>
      <details class="advanced-panel">
        <summary>Visa detaljerad dygnsuppföljning</summary>
        <SimulationLedger
          v-if="selected"
          :rows="selected.rows"
          :days="selected.days"
          :destination="destination"
          :source="scenario.source"
        />
      </details>
    </template>
  </section>
</template>

<style scoped>
.battery-meter {
  position: relative;
  max-width: 24rem;
  height: 5rem;
  border: 3px solid var(--text-muted, #698078);
  border-radius: 1rem;
  overflow: hidden;
  margin: 1.5rem 0;
}
.battery-meter div {
  height: 100%;
  background: #75b895;
}
.battery-meter strong {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #162f26;
  text-shadow: 0 0 5px white;
  font-size: 1.7rem;
}
.simulation-table {
  overflow-x: auto;
  margin: 1.5rem 0;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 0.8rem;
  text-align: left;
  border-bottom: 1px solid var(--border, #b8c5bc);
}
</style>
