<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SimulationRow, summarizeSimulationDays } from '../../domain/battery/simulator'
import { displayDate, intervalTime, stockholmDate } from '../../domain/spot-prices/time'
import { number } from '../../utils/format'

const props = defineProps<{
  rows: SimulationRow[]
  days: ReturnType<typeof summarizeSimulationDays>
  destination: 'home' | 'sell'
  source: 'grid' | 'solar'
}>()
const selectedDate = ref('')
const date = computed({
  get: () =>
    props.days.some((day) => day.date === selectedDate.value)
      ? selectedDate.value
      : (props.days[0]?.date ?? ''),
  set: (value: string) => {
    selectedDate.value = value
  },
})
const shownRows = computed(() =>
  props.rows.filter((row) => stockholmDate(row.start) === date.value),
)
const money = (value: number | null) => (value === null ? 'Okänt' : number(value, 2))
const activities = {
  'charge-grid': 'Laddar från elnätet',
  'charge-solar': 'Laddar från solel',
  'discharge-home': 'Till hushållet',
  'discharge-sell': 'Till försäljning',
  idle: 'Vilar',
}
</script>

<template>
  <h3>Simulerad dygnsuppföljning</h3>
  <p>
    {{ destination === 'home' ? 'Egen användning' : 'Försäljning' }} jämförs med samma hushåll utan
    batterianvändning. Förbrukning, batteriflöden och kostnader är simulerade. Underlaget för
    spotpris är hämtat från prisleverantören. Köp- och säljpris beräknas från dina avtal. Uppmätta
    energivärden saknas.
  </p>
  <p class="small muted">
    Angivet hushållseffektbehov antas gälla hela de visade dygnen. Batteriet vilar utanför valda
    perioder.
    <template v-if="source === 'solar'"
      >Vid solelsladdning antas solen först täcka hushållet under laddningsperioden, följt av det
      angivna överskottet. Övrig tid antas hushållet köpa sin el från nätet. Referensen säljer hela
      samma solelöverskott direkt.</template
    >
  </p>
  <div class="ledger-scroll" role="region" aria-label="Simulerad dygnsuppföljning" tabindex="0">
    <table>
      <caption>
        Simulerade dygn · jämförelse utan batteri
      </caption>
      <thead>
        <tr>
          <th scope="col">Dygn och täckning</th>
          <th scope="col">Förbrukning, kWh</th>
          <th scope="col">Laddat / urladdat, kWh</th>
          <th scope="col">Nätköp utan / med batteri, kWh</th>
          <th scope="col">Elkostnad utan batteri, kr</th>
          <th scope="col">Elkostnad med batteri, kr</th>
          <th scope="col">Kostnad för använd startenergi, kr</th>
          <th scope="col">Ekonomisk förändring före slitage detta dygn, kr</th>
          <th scope="col">Ekonomisk förändring efter slitage detta dygn, kr</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="day in days" :key="day.date">
          <th scope="row">
            {{ displayDate(day.date) }}<br />
            {{ day.complete ? 'Helt dygn' : 'Del av dygn' }} · {{ number(day.hours, 2) }} av
            {{ number(day.expectedHours, 0) }} timmar
          </th>
          <td>{{ number(day.consumption, 2) }}</td>
          <td>{{ number(day.input, 2) }} / {{ number(day.output, 2) }}</td>
          <td>{{ number(day.baselineImport, 2) }} / {{ number(day.gridImport, 2) }}</td>
          <td>{{ money(day.baselineCost) }}</td>
          <td>{{ money(day.electricityCost) }}</td>
          <td>{{ money(day.initialValue) }}</td>
          <td>{{ money(day.beforeWear) }}</td>
          <td>{{ money(day.afterWear) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-if="days.some((day) => !day.complete)" class="warning-notice" role="status">
    Ofullständigt prisunderlag. Summorna för del av dygn gäller endast de visade intervallen.
  </p>
  <p class="small muted">
    Elkostnad är nätköp minus försäljningsintäkt. Positiva och negativa dygnsvärden är periodiserade
    ekonomiska flöden. De utgör inte en självständig dygnsbesparing när laddning och urladdning sker
    på olika dygn. Förändringen drar även av kostnaden för använd startenergi. Kvarvarande
    batterienergi har inte värderats. Jämför hela scenariot och den slutliga laddningsnivån för att
    bedöma lönsamheten.
  </p>
  <h3>Simulerade värden per prisintervall</h3>
  <label for="ledger-date">Visa dygn</label>
  <select id="ledger-date" v-model="date">
    <option value="" disabled>Välj dygn</option>
    <option v-for="day in days" :key="day.date" :value="day.date">
      {{ displayDate(day.date) }}
    </option>
  </select>
  <p class="small muted">
    Tabellen följer prisunderlagets intervall, exempelvis 15 eller 60 minuter. Laddning och
    urladdning anges på batteriets AC-sida. Laddningsnivån gäller intervallets slut. Förbättringen
    visas före slitage.
  </p>
  <div class="ledger-scroll" role="region" aria-label="Simulerade prisintervall" tabindex="0">
    <table>
      <caption>
        Simulerade prisintervall ·
        {{
          date ? displayDate(date) : ''
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Tid</th>
          <th scope="col">Spotpris, kr/kWh</th>
          <th scope="col">Köppris, kr/kWh</th>
          <th scope="col">Säljpris, kr/kWh</th>
          <th scope="col">Batteriaktivitet</th>
          <th scope="col">Laddningsnivå, %</th>
          <th scope="col">Laddat / urladdat, kWh</th>
          <th scope="col">Förbrukning, kWh</th>
          <th scope="col">Nätköp / försäljning, kWh</th>
          <th scope="col">Elkostnad utan batteri, kr</th>
          <th scope="col">Elkostnad med batteri, kr</th>
          <th scope="col">Förbättring före slitage, kr</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in shownRows" :key="row.start">
          <th scope="row">
            {{ intervalTime(new Date(row.start).toISOString()) }}–{{
              intervalTime(new Date(row.end).toISOString())
            }}
          </th>
          <td>{{ money(row.spot ?? null) }}</td>
          <td>{{ money(row.buy) }}</td>
          <td>{{ money(row.sell) }}</td>
          <td>{{ activities[row.activity] }}</td>
          <td>{{ number(row.soc, 1) }}</td>
          <td>{{ number(row.input, 2) }} / {{ number(row.output, 2) }}</td>
          <td>{{ number(row.consumption, 2) }}</td>
          <td>{{ number(row.gridImport, 2) }} / {{ number(row.gridExport, 2) }}</td>
          <td>{{ money(row.baselineCost) }}</td>
          <td>{{ money(row.electricityCost) }}</td>
          <td>{{ money(row.beforeWear) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.ledger-scroll {
  overflow-x: auto;
  margin-block: 1rem;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}
th,
td {
  padding: 0.8rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
  min-width: 7rem;
}
th:first-child {
  min-width: 11rem;
}
caption {
  text-align: left;
  font-weight: 600;
  margin-bottom: 0.75rem;
}
</style>
