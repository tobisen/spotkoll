<script setup lang="ts">
import { computed } from 'vue'
import { installation } from '../../config/installation'
import {
  batteryInvestmentPerThroughputKwh,
  quotedBatteryAmounts,
} from '../../domain/economics/batteryInvestment'
import type { BatteryQuote, HomeSettings } from '../../domain/economics/settings'
import ContextHelp from '../../components/common/ContextHelp.vue'
import { number } from '../../utils/format'
import MeasureField from './MeasureField.vue'

const home = defineModel<HomeSettings>({ required: true })
const details = computed(() => home.value.batteryInstallation)
const quote = computed(() => quotedBatteryAmounts(details.value.quote))
const throughputPrice = computed(() =>
  batteryInvestmentPerThroughputKwh(
    quote.value.netInvestment,
    home.value.battery.referenceCycles?.amount ?? null,
    home.value.battery.usable?.amount ?? null,
  ),
)
const product = installation.batteryProduct
const matchingProduct = computed(
  () =>
    home.value.battery.manufacturer === product.manufacturer &&
    home.value.battery.model === product.model &&
    home.value.inverter.model === product.inverterModel,
)
const moduleCount = computed(() => {
  const capacity = home.value.battery.nominal?.amount
  if (!capacity) return null
  const count = capacity / product.moduleKwh
  return Number.isInteger(count) && count >= 1 && count <= product.maxModules ? count : null
})
const quoteFields = [
  ['priceExcludingVat', 'Pris exklusive moms'],
  ['vat', 'Momsbelopp'],
  ['greenDeduction', 'Beräknat grönt avdrag'],
] as const

function updateQuote(key: keyof BatteryQuote, input: HTMLInputElement) {
  details.value.quote[key] = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null
}
</script>

<template>
  <h3>Installation och garantier</h3>
  <div class="form-grid">
    <label
      >Installatör<input v-model.trim="details.installer" maxlength="100" placeholder="Okänd"
    /></label>
    <label
      >Driftsättningsdatum<input
        :value="details.commissionedOn ?? ''"
        type="date"
        @input="details.commissionedOn = ($event.target as HTMLInputElement).value || null"
    /></label>
    <MeasureField
      v-model="details.productWarrantyYears"
      label="Produktgaranti enligt offert"
      unit="år"
      topic="battery"
      help="Garantitid enligt offerten. Den används inte för att förutsäga livslängden."
      integer
      :min="1"
    />
    <MeasureField
      v-model="details.installationWarrantyYears"
      label="Installationsgaranti"
      unit="år"
      topic="battery"
      help="Installationsgarantin räknas från driftsättningsdatum."
      integer
      :min="1"
    />
  </div>

  <details v-if="matchingProduct">
    <summary>Verifierade produktuppgifter för Power Core AI 2</summary>
    <dl class="price-breakdown">
      <div>
        <dt>Batterikemi</dt>
        <dd>{{ product.chemistry }}</dd>
      </div>
      <div>
        <dt>Kapacitet per modul</dt>
        <dd>{{ number(product.moduleKwh, 2) }} kWh</dd>
      </div>
      <div v-if="moduleCount">
        <dt>Antal moduler enligt nominell kapacitet</dt>
        <dd>{{ moduleCount }}</dd>
      </div>
      <div>
        <dt>Nominell batterispänning</dt>
        <dd>{{ number(product.nominalVoltage) }} V</dd>
      </div>
      <div>
        <dt>Maximal laddnings- och urladdningsström</dt>
        <dd>
          Upp till {{ product.maxChargeCurrent }} A respektive {{ product.maxDischargeCurrent }} A
        </dd>
      </div>
      <div>
        <dt>Maximal och europeisk växelriktarverkningsgrad</dt>
        <dd>
          {{ product.inverterMaxEfficiency }} % respektive
          {{ product.inverterEuropeanEfficiency }} %
        </dd>
      </div>
    </dl>
    <p class="small muted">
      Strömgränserna gäller produktens batterisida och beror på modulantalet.
      <a :href="product.source">Emaldos datablad</a>
    </p>
  </details>

  <h3>
    Investeringskostnad enligt offert
    <ContextHelp topic="battery" label="investeringskostnad" />
  </h3>
  <p class="small muted">Kalkylen använder offertbelopp. Slutlig faktura kan visa andra belopp.</p>
  <div class="form-grid">
    <label v-for="[key, label] in quoteFields" :key="key">
      {{ label }}, kr
      <input
        :value="details.quote[key] ?? ''"
        type="number"
        inputmode="decimal"
        min="0"
        step="0.01"
        placeholder="Okänt"
        @input="updateQuote(key, $event.target as HTMLInputElement)"
      />
    </label>
  </div>
  <dl class="price-breakdown">
    <div>
      <dt>Pris inklusive moms</dt>
      <dd>
        {{
          quote.priceIncludingVat === null ? 'Okänt' : number(quote.priceIncludingVat, 2) + ' kr'
        }}
      </dd>
    </div>
    <div>
      <dt>Offererad nettoinvestering</dt>
      <dd>{{ quote.netInvestment === null ? 'Okänt' : number(quote.netInvestment, 2) + ' kr' }}</dd>
    </div>
    <div v-if="throughputPrice !== null">
      <dt>Uppskattad investering per genomströmmad kWh</dt>
      <dd>{{ number(throughputPrice, 2) }} kr/kWh före omvandlingsförluster</dd>
    </div>
  </dl>
  <p
    v-if="
      quote.priceIncludingVat !== null &&
      details.quote.greenDeduction !== null &&
      quote.netInvestment === null
    "
    class="warning-notice"
    role="status"
  >
    Det gröna avdraget överstiger priset inklusive moms. Kontrollera offertbeloppen.
  </p>
</template>
