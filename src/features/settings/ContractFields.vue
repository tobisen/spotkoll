<script setup lang="ts">
import { computed } from 'vue'
import type { Contract } from '../../domain/economics/settings'
import { profileCosts } from '../../domain/economics/prices'
import { stockholmDate } from '../../domain/spot-prices/time'
import { profiles } from '../../composables/useEconomics'
import { eonNetwork, eonRetail } from '../../services/profiles/profiles'
import ContextHelp from '../../components/common/ContextHelp.vue'
import MoneyField from './MoneyField.vue'
import MeasureField from './MeasureField.vue'
import VatField from './VatField.vue'
const contract = defineModel<Contract>({ required: true })
const props = withDefaults(
  defineProps<{ section: 'retail' | 'network' | 'sale'; simple?: boolean }>(),
  { simple: false },
)
const today = stockholmDate()
const sampleDate = computed(() => {
  const { from, through } = contract.value
  return from && from > today ? from : through && through < today ? through : today
})
const defaults = computed(() => profileCosts(contract.value.network, sampleDate.value, profiles))
const subscriptionOptions = [
  ['apartment', 'Lägenhet'],
  ['low', '16 A · upp till 8 000 kWh/år'],
  ['high', '16 A · över 8 000 kWh/år'],
  ['standard', 'Säkringsabonnemang 20–63 A'],
]
const fuseOptions = computed(() => {
  const type = contract.value.network.subscription
  if (type === 'apartment') return [16, 20, 25]
  if (type === 'low' || type === 'high') return [16]
  if (type === 'standard') return [20, 25, 35, 50, 63]
  return []
})
const eonSelected = computed(() => contract.value.network.provider === eonNetwork.name)
const eonSubscription = computed(
  () =>
    eonSelected.value &&
    (contract.value.network.profile ||
      subscriptionOptions.some(([id]) => id === contract.value.network.subscription)),
)
const retail = computed(() => contract.value.retail)
const network = computed(() => contract.value.network)
const sale = computed(() => contract.value.export)
</script>
<template>
  <template v-if="props.section === 'retail'">
    <div class="form-grid">
      <label
        >Elhandelsbolag<input v-model.trim="retail.provider" maxlength="100" placeholder="Okänt"
      /></label>
      <div class="field-action">
        <button type="button" class="button subtle" @click="retail.provider = eonRetail.name">
          Välj E.ON som elhandlare
        </button>
      </div>
    </div>
    <template v-if="!simple">
      <div class="form-grid">
        <label
          >Elhandelsavtal<input v-model.trim="retail.product" maxlength="100" placeholder="Okänt"
        /></label>
        <label
          >Avtalstyp<select v-model="retail.model">
            <option value="unknown">Okänt</option>
            <option value="quarter">Kvartspris</option>
            <option value="hour">Timpris</option>
            <option value="monthly">Rörligt månadspris</option>
            <option value="fixed">Fast pris</option>
            <option value="other">Annat</option>
          </select></label
        >
        <ContextHelp
          topic="prices"
          label="avtalstyp"
          :text="
            eonRetail.name +
            ' gick över från timpris till kvartspris den 1 oktober 2025. Kontrollera vilken modell ditt eget avtal har.'
          "
        />
        <label v-if="retail.model === 'hour'"
          >Timprismodell<select v-model="retail.hourlyModel">
            <option value="unknown">Okänd</option>
            <option value="published">Publicerat timpris</option>
            <option value="average">Medelvärde av fyra kvartar enligt mitt avtal</option>
          </select></label
        >
        <VatField
          v-if="retail.model === 'quarter' || retail.model === 'hour'"
          v-model="retail.marketVat"
          label="Moms för spotdelen"
          spot
        />
        <MoneyField
          v-if="retail.model === 'fixed'"
          v-model="retail.fixedPrice"
          label="Fast avtalat energipris"
          help="Ange det avtalade priset per kWh. Avgifter som redan ingår ska inte anges en gång till."
          signed
        />
        <template v-if="retail.model === 'monthly'">
          <label
            >Månad för elhandelspriset<input
              :value="retail.monthlyMonth ?? ''"
              type="month"
              @input="retail.monthlyMonth = ($event.target as HTMLInputElement).value || null"
          /></label>
          <MoneyField
            v-model="retail.monthlyPrice"
            label="Avtalat månadspris per kWh"
            help="Ange månadens pris från fakturan. Om priset redan innehåller påslag och rörliga kostnader anger du 0 för dessa."
            signed
          />
        </template>
        <MoneyField
          v-model="retail.markup"
          label="Elhandelspåslag"
          help="Påslag per kWh enligt elhandelsavtalet. Ange 0 om det redan ingår i ditt angivna energipris."
        />
        <MoneyField
          v-model="retail.other"
          label="Övriga rörliga elhandelskostnader"
          help="Summera exempelvis inköpskostnader och elcertifikat som betalas per kWh. Ändras de från månad till månad kan du skapa en ny period."
        />
        <MoneyField
          v-model="retail.monthlyFee"
          label="Fast elhandelsavgift"
          unit="kr/månad"
          help="Fast belopp från elhandelsfakturan. Dela en årsavgift med 12."
        />
        <label v-if="retail.monthlyFee"
          >Underlag för månadsavgiften<select v-model="retail.monthlyFeeBasis">
            <option value="monthly">Fast belopp per månad</option>
            <option value="annualAverage">Månadsgenomsnitt från årsavgift</option>
          </select></label
        >
        <MoneyField
          v-model="retail.monthlyDiscount"
          label="Kampanjrabatt"
          unit="kr/månad"
          help="Ange rabatten som ett positivt belopp. Den dras från fasta avgifter under den giltiga avtalsperioden, som längst till rabattens slutdatum."
        />
        <label v-if="retail.monthlyDiscount"
          >Rabattens slutdatum<input
            :value="retail.monthlyDiscountThrough ?? ''"
            type="date"
            @input="
              retail.monthlyDiscountThrough = ($event.target as HTMLInputElement).value || null
            "
        /></label>
      </div>
      <p v-if="retail.provider === eonRetail.name" class="small">
        <a :href="eonRetail.source">E.ON:s villkor från 1 juli 2026</a>. Påslag och andra belopp
        läses från ditt avtal.
      </p>
    </template>
  </template>
  <template v-if="props.section === 'network'">
    <div class="form-grid">
      <label
        >Elnätsbolag<input v-model.trim="network.provider" maxlength="100" placeholder="Okänt"
      /></label>
      <div class="field-action">
        <button type="button" class="button subtle" @click="network.provider = eonNetwork.name">
          Välj E.ON som elnätsbolag
        </button>
      </div>
    </div>
    <template v-if="!simple">
      <label v-if="eonSelected" class="check-field"
        ><input v-model="network.profile" type="checkbox" /> Använd E.ON:s verifierade
        standardtariff där jag lämnar beloppen tomma</label
      >
      <div class="form-grid">
        <template v-if="eonSubscription">
          <label
            >Nätområde<select v-model="network.region">
              <option value="">Okänt</option>
              <option>Syd</option>
              <option>Stockholm</option>
              <option>Nord</option>
            </select></label
          >
          <label
            >Abonnemangstyp<select v-model="network.subscription">
              <option value="">Okänt</option>
              <option v-for="[value, label] in subscriptionOptions" :key="value" :value="value">
                {{ label }}
              </option>
            </select></label
          >
          <label
            >Säkringsstorlek<select
              :value="network.fuse?.amount ?? ''"
              @change="
                network.fuse = ($event.target as HTMLSelectElement).value
                  ? {
                      amount: Number(($event.target as HTMLSelectElement).value),
                      quality: 'manual',
                    }
                  : null
              "
            >
              <option value="">Okänd</option>
              <option v-for="fuse in fuseOptions" :key="fuse" :value="fuse">{{ fuse }} A</option>
            </select></label
          >
        </template>
        <template v-else>
          <label
            >Nätområde<input v-model.trim="network.region" maxlength="100" placeholder="Okänt"
          /></label>
          <label
            >Abonnemangstyp<input
              v-model.trim="network.subscription"
              maxlength="100"
              placeholder="Okänt"
          /></label>
          <MeasureField
            v-model="network.fuse"
            label="Säkringsstorlek"
            unit="A"
            topic="invoice"
            help="Huvudsäkringen står på nätfakturan och påverkar abonnemangsavgiften."
            integer
            :min="1"
          />
        </template>
        <ContextHelp
          topic="invoice"
          label="nätområde och säkring"
          text="Nätområdet står på nätfakturan. E.ON:s nätområde Syd är ett nätprisområde, medan SE4 är ett elbörsområde."
        />
        <MoneyField
          v-model="network.transfer"
          label="Rörlig nätavgift"
          help="Elöverföringsavgift per kWh. Lägg energiskatten i det separata fältet."
          :suggested="defaults.transfer"
        />
        <MoneyField
          v-model="network.monthlyFee"
          label="Fast nätavgift"
          unit="kr/månad"
          help="Abonnemangsavgift på nätfakturan, ofta beroende på säkring."
          :suggested="defaults.monthlyFee"
        />
        <label
          >Underlag för energiskatt<select v-model="network.taxProfile">
            <option value="manual">Eget belopp eller okänd</option>
            <option value="standard">Ordinarie skatt enligt Skatteverket</option>
            <option value="reduced">Nedsatt skatt enligt min faktura</option>
          </select></label
        >
        <MoneyField
          v-model="network.tax"
          label="Energiskatt"
          help="Ange skatten från nätfakturan eller välj en verifierad sats. Nedsättningen gäller vissa kommuner."
          :suggested="defaults.tax"
        />
        <label
          >Tidsdifferentierad nätavgift<select v-model="network.timeModel">
            <option value="unknown">Okänd eller enligt vald nätprofil</option>
            <option value="flat">Samma hela dygnet</option>
            <option value="daily">Särskild avgift samma timmar varje dag</option>
            <option value="other">Annan tidsregel</option>
          </select></label
        >
        <ContextHelp
          topic="buying"
          label="tidsdifferentierad nätavgift"
          text="Välj dagligt tidsfönster bara när samma regel gäller alla dagar. För helg- eller säsongsregler som inte stöds väljer du Annan tidsregel."
        />
        <template v-if="network.timeModel === 'daily'">
          <label
            >Från klockslag, hel timme<input
              :value="network.timeStart ?? ''"
              type="number"
              min="0"
              max="23"
              step="1"
              @input="
                network.timeStart = Number.isNaN(($event.target as HTMLInputElement).valueAsNumber)
                  ? null
                  : ($event.target as HTMLInputElement).valueAsNumber
              "
          /></label>
          <label
            >Till klockslag, hel timme<input
              :value="network.timeEnd ?? ''"
              type="number"
              min="0"
              max="23"
              step="1"
              @input="
                network.timeEnd = Number.isNaN(($event.target as HTMLInputElement).valueAsNumber)
                  ? null
                  : ($event.target as HTMLInputElement).valueAsNumber
              "
          /></label>
          <MoneyField
            v-model="network.timeTransfer"
            label="Nätavgift under tidsfönstret"
            help="Den här avgiften ersätter ordinarie överföringsavgift under de valda timmarna. Sluttimmen ingår inte."
          />
        </template>
        <MoneyField
          v-model="network.demandFee"
          label="Effektavgift"
          unit="kr/kW"
          help="Ange tariffens pris per kW. Den faktiska avgiften kräver uppgifter om effekttoppar och räknas inte fram här."
        />
        <label
          >Villkor för effektavgift<input
            v-model.trim="network.demandTerms"
            maxlength="100"
            placeholder="Exempelvis månadens tre högsta toppar"
        /></label>
      </div>
      <p v-if="eonSelected && network.profile" class="small muted">
        Profilvärden visas för {{ sampleDate }}. Egna belopp har företräde. Standardlistor gäller
        från oktober 2026 och under 2027. <a :href="profiles.network.source">Prislistor</a> ·
        <a :href="eonNetwork.effectSource">E.ON:s effektavgifter</a>
      </p>
    </template>
  </template>
  <template v-if="props.section === 'sale'">
    <div class="form-grid">
      <label
        >Köpare av överskottsel<input v-model.trim="sale.buyer" maxlength="100" placeholder="Okänd"
      /></label>
      <div class="field-action">
        <button type="button" class="button subtle" @click="sale.buyer = eonRetail.name">
          Välj E.ON som köpare
        </button>
      </div>
      <label
        >Produktionsavtal<input v-model.trim="sale.product" maxlength="100" placeholder="Okänt"
      /></label>
      <label
        >Nätavtal för inmatning<input
          v-model.trim="sale.networkProduct"
          maxlength="100"
          placeholder="Okänt"
      /></label>
      <label
        >Modell för försäljning<select v-model="sale.model">
          <option value="unknown">Okänd</option>
          <option value="quarter">Spotpris per kvart</option>
          <option value="hour">Spotpris per timme</option>
          <option value="fixed">Fast ersättning</option>
          <option value="other">Annan</option>
        </select></label
      >
      <ContextHelp topic="buying" label="modell för försäljning" />
      <label v-if="sale.model === 'hour'"
        >Timmodell för försäljning<select v-model="sale.hourlyModel">
          <option value="unknown">Okänd</option>
          <option value="published">Publicerat timpris</option>
          <option value="average">Medelvärde av fyra kvartar enligt mitt avtal</option>
        </select></label
      >
      <template v-if="sale.model === 'quarter' || sale.model === 'hour'">
        <MeasureField
          v-model="sale.spotPercent"
          label="Andel av spotpris"
          unit="%"
          topic="buying"
          help="Ange 100 om avtalet bygger på hela spotpriset. Lägg till påslag och avdrag separat."
        />
        <VatField v-model="sale.marketVat" label="Moms på spotersättningen" spot />
      </template>
      <MoneyField
        v-if="sale.model === 'fixed'"
        v-model="sale.fixedPrice"
        label="Fast ersättningspris"
        help="Avtalad ersättning per exporterad kWh. Ange hur eventuell moms redovisas."
        signed
      />
      <MoneyField
        v-model="sale.markup"
        label="Försäljningspåslag"
        help="Tillägg från elhandlaren per exporterad kWh."
      />
      <MoneyField
        v-model="sale.deduction"
        label="Försäljningsavdrag"
        help="Avdrag i elhandelsavtalet. Ange som positivt belopp."
      />
      <label
        >Modell för nätnytta<select v-model="sale.gridBenefitModel">
          <option value="unknown">Okänd</option>
          <option value="fixed">Fast belopp eller egen uppskattning</option>
          <option value="spot">Fast del plus andel av kvartspris</option>
          <option value="monthlyAverage">Månadens genomsnitt enligt fakturan</option>
        </select></label
      >
      <label v-if="sale.gridBenefitModel === 'monthlyAverage'"
        >Månad för nätnyttan<input
          :value="sale.gridBenefitMonth ?? ''"
          type="month"
          @input="sale.gridBenefitMonth = ($event.target as HTMLInputElement).value || null"
      /></label>
      <MoneyField
        v-if="sale.gridBenefitModel !== 'unknown'"
        v-model="sale.gridBenefit"
        label="Nätnyttoersättning"
        help="Ersättning från nätbolaget. För en spotbaserad modell anger du den fasta delen per kWh. Ett fakturagenomsnitt används som uppskattning för enskilda kvartar i den månaden."
        signed
      />
      <MeasureField
        v-if="sale.gridBenefitModel === 'spot'"
        v-model="sale.gridBenefitPercent"
        label="Nätnyttans andel av kvartspriset"
        unit="%"
        topic="buying"
        help="Använd procentsatsen för just din anslutning. Den kan variera mellan anläggningar."
      />
      <MoneyField
        v-model="sale.fees"
        label="Övriga försäljningsavgifter"
        help="Övriga avgifter per exporterad kWh. Ange som positivt belopp."
      />
      <label
        >Anteckning om skatt och moms<input
          v-model.trim="sale.taxNotes"
          maxlength="100"
          placeholder="Frivillig anteckning från ditt underlag"
      /></label>
    </div>
    <p class="small muted">
      Årsbaserad skatt och eventuell historisk skattereduktion ingår inte i säljpriset.
      <a :href="eonRetail.exportInformation">E.ON:s produktionsavtal</a> ·
      <a :href="eonNetwork.exportSource">Så bestäms nätnyttan</a>
    </p>
  </template>
</template>
