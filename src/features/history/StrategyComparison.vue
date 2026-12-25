<script setup lang="ts">
import { computed } from 'vue'
import { compareStrategies, type PricedMeasurement } from '../../domain/history/economics'
import { strategyLabels } from '../../domain/history/models'
import { number } from '../../utils/format'
const props = defineProps<{ rows: PricedMeasurement[] }>()
const comparisons = computed(() => compareStrategies(props.rows))
const display = (value: number | null) => (value === null ? 'Okänt' : number(value, 2))
</script>
<template>
  <section class="panel settings-panel">
    <h2>Jämför batteristrategier</h2>
    <p>
      Registrerade dygn i valt datumintervall. Skillnader kan bero på väder, priser och förbrukning;
      siffrorna visar inte vilken strategi som är bäst. Ekonomin är beräknad från registrerad energi
      och historiska priser, inte uppmätt besparing.
    </p>
    <div v-for="item in comparisons" :key="item.strategy">
      <h3>{{ strategyLabels[item.strategy] }} · {{ item.dayCount }} registrerade dygn</h3>
      <p v-if="!item.dayCount">Inga registrerade dygn.</p>
      <div v-else class="history-scroll">
        <table>
          <caption>
            Registrerade intervall per dygn,
            {{
              strategyLabels[item.strategy]
            }}
          </caption>
          <thead>
            <tr>
              <th>Dag</th>
              <th>Täckning</th>
              <th>Netto kr</th>
              <th>Köpt kWh</th>
              <th>Sålt kWh</th>
              <th>Solel kWh</th>
              <th>Förbrukning kWh</th>
              <th>Batteri laddat / urladdat kWh</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="day in item.days" :key="day.key">
              <th>{{ day.key }}</th>
              <td>{{ number(day.coveredHours, 1) }} / {{ number(day.expectedHours, 0) }} h</td>
              <td>{{ display(day.net) }}{{ day.estimated ? ' · uppskattat' : '' }}</td>
              <td>{{ display(day.bought) }}</td>
              <td>{{ display(day.sold) }}</td>
              <td>{{ display(day.solar) }}</td>
              <td>{{ display(day.consumption) }}</td>
              <td>{{ display(day.batteryCharged) }} / {{ display(day.batteryDischarged) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <p class="small muted">
      Delvis registrerade dygn visar bara registrerade intervall. Okända värden räknas inte som
      noll; olika strategier samma dag redovisas separat.
    </p>
  </section>
</template>
<style scoped>
.history-scroll {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 0.5rem;
  text-align: left;
  white-space: nowrap;
}
</style>
