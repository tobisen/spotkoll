<script setup lang="ts">
import ContextHelp from '../../components/common/ContextHelp.vue'
import type { HomeSettings } from '../../domain/economics/settings'

const solar = defineModel<HomeSettings['solarInstallation']>({ required: true })
const descriptions = [
  ['supplier', 'Leverantör'],
  ['panelManufacturer', 'Panelfabrikat'],
  ['panelDesign', 'Paneldesign'],
  ['roofCovering', 'Taktyp'],
  ['roofDeck', 'Undertak'],
  ['originalInverter', 'Ursprunglig växelriktare enligt offert'],
] as const
const specifications = [
  ['panelCount', 'Totalt antal paneler', 'st', 1],
  ['panelWatts', 'Effekt per panel', 'W', 'any'],
  ['capacityKwp', 'Total nominell effekt', 'kWp', 'any'],
  ['panelAreaM2', 'Total panelyta', 'm²', 'any'],
  ['roofCount', 'Antal takytor', 'st', 1],
  ['fuseAmps', 'Säkringsstorlek enligt offert', 'A', 1],
] as const
const amounts = [
  ['originalPriceIncludingVat', 'Ursprungligt pris inklusive moms'],
  ['discount', 'Rabatt'],
  ['discountedPrice', 'Pris efter rabatt'],
  ['greenDeduction', 'Grönt avdrag'],
  ['netInvestment', 'Nettoinvestering för solceller'],
  ['combinedNetInvestment', 'Samlad nettoinvestering inklusive Emaldo-batteriet'],
] as const

function amount(event: Event) {
  const input = event.target as HTMLInputElement
  return Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null
}
</script>

<template>
  <h3>
    Solcellssystemet
    <ContextHelp topic="solar" label="solcellssystemet" />
  </h3>
  <p class="small muted">
    Uppgifterna från E.ON:s offert beskriver hela solcellssystemet. Den ursprungliga växelriktaren
    hör till offerten. Uppgifterna om Emaldo finns under Batteri.
  </p>
  <div class="form-grid">
    <label v-for="[key, label] in descriptions" :key="key">
      {{ label }}
      <input v-model.trim="solar[key]" maxlength="100" placeholder="Okänt" />
    </label>
    <label v-for="[key, label, unit, step] in specifications" :key="key">
      {{ label }}, {{ unit }}
      <input
        :value="solar[key] ?? ''"
        type="number"
        inputmode="decimal"
        :min="step === 1 ? 1 : 0"
        :step="step"
        placeholder="Okänt"
        @input="solar[key] = amount($event)"
      />
    </label>
  </div>

  <h3>Produktion och investering enligt offert</h3>
  <p class="small muted">
    Årsproduktionen är en prognos från offerten. Investeringsbeloppen är offertvärden. Uppmätt
    produktion och slutbetalningar har inte verifierats här.
  </p>
  <div class="form-grid">
    <label>
      Offerten gäller till och med
      <input
        :value="solar.quote.validThrough ?? ''"
        type="date"
        @input="solar.quote.validThrough = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label>
      Avrundad effekt enligt offert, kWp
      <input
        :value="solar.quote.roundedCapacityKwp ?? ''"
        type="number"
        inputmode="decimal"
        min="0"
        step="any"
        placeholder="Okänt"
        @input="solar.quote.roundedCapacityKwp = amount($event)"
      />
    </label>
    <label>
      Prognos för årsproduktion enligt offert, kWh
      <input
        :value="solar.quote.annualProductionKwh ?? ''"
        type="number"
        inputmode="decimal"
        min="0"
        step="any"
        placeholder="Okänt"
        @input="solar.quote.annualProductionKwh = amount($event)"
      />
    </label>
    <label v-for="[key, label] in amounts" :key="key">
      {{ label }}, kr
      <input
        :value="solar.quote[key] ?? ''"
        type="number"
        inputmode="decimal"
        min="0"
        step="0.01"
        placeholder="Okänt"
        @input="solar.quote[key] = amount($event)"
      />
    </label>
  </div>
</template>
