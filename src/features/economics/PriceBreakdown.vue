<script setup lang="ts">
import { computed } from 'vue'
import { usePreferencesStore } from '../../stores/preferences'
import { formatPrice, priceUnitLabel } from '../../utils/format'
import type { IntervalEconomics } from '../../domain/economics/prices'
import ContextHelp from '../../components/common/ContextHelp.vue'
import { useHomeSettingsStore } from '../../stores/homeSettings'

const props = defineProps<{ economics: IntervalEconomics | null; open?: boolean }>()
const home = useHomeSettingsStore()
const prefs = usePreferencesStore()
const unit = computed(() => priceUnitLabel(prefs.preferences.priceUnit))
const missing = computed(() =>
  Boolean(props.economics?.buy.missing.length || props.economics?.sell.missing.length),
)
const invoiceMonth = computed(() => {
  const month = props.economics?.invoiceMonth
  return month
    ? new Intl.DateTimeFormat('sv-SE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(`${month}-01T00:00:00Z`),
      )
    : null
})
const sides = computed(() =>
  props.economics
    ? [
        { title: 'Köppris', price: props.economics.buy, target: 'elhandel' },
        { title: 'Säljpris', price: props.economics.sell, target: 'forsaljning' },
      ]
    : [],
)
const provenance = { verified: 'Verifierat', manual: 'Manuellt', estimated: 'Uppskattat' }
const pretty = (amount: number) => formatPrice(amount, prefs.preferences.priceUnit)
</script>
<template>
  <div v-if="!home.ready" class="notice" role="status">Läser sparade avtalsuppgifter…</div>
  <div v-else-if="economics" class="economics-breakdown">
    <div v-if="missing" class="notice purchase-notice">
      <p>
        För att visa vad du betalar och får för elen, komplettera
        <RouterLink to="/installningar?del=elhandel">elhandeln</RouterLink>,
        <RouterLink to="/installningar?del=elnat">elnätet</RouterLink> eller
        <RouterLink to="/installningar?del=forsaljning">försäljningen</RouterLink>.
      </p>
    </div>
    <details class="panel settings-panel" :open="open || undefined">
      <summary>Så räknas köp- och säljpriset</summary>
      <p class="muted small">
        Köppriset visas inklusive moms. Säljpriset visar vad du får per såld kilowattimme.
      </p>
      <p v-if="invoiceMonth" class="muted small">
        Senast verifierade fakturaunderlag är från {{ invoiceMonth }}.
      </p>
      <div class="form-grid">
        <section v-for="side in sides" :key="side.title">
          <h3>{{ side.title }} <ContextHelp topic="buying" :label="side.title" /></h3>
          <p v-if="side.price.total === null">
            Ofullständigt.
            <RouterLink :to="`/installningar?del=${side.target}`">Komplettera uppgifter</RouterLink>
          </p>
          <p v-else>
            <strong>{{ pretty(side.price.total) }} {{ unit }}</strong
            >{{ side.price.estimated ? ' · Uppskattat' : ' · Beräknat' }}
          </p>
          <dl class="price-breakdown">
            <div v-for="item in side.price.components" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>
                {{ item.amount === null ? 'Saknas' : `${pretty(item.amount)} ${unit}` }}
                <small v-if="item.quality">
                  <a v-if="item.source" :href="item.source">{{ provenance[item.quality] }}</a>
                  <span v-else>{{ provenance[item.quality] }}</span>
                  <span v-if="item.verifiedAt"> · kontrollerat {{ item.verifiedAt }}</span>
                </small>
              </dd>
            </div>
          </dl>
        </section>
      </div>
      <p v-if="economics.difference !== null">
        {{
          economics.buy.estimated || economics.sell.estimated ? 'Uppskattad skillnad' : 'Skillnad'
        }}
        mellan köp och sälj är {{ pretty(economics.difference) }} {{ unit }}.
      </p>
      <h3>
        Fasta avgifter och effektavgift
        <ContextHelp
          topic="buying"
          label="fasta avgifter och effektavgift"
          :text="'Avgifterna visas separat eftersom de inte debiteras per extra kilowattimme.'"
        />
      </h3>
      <dl class="price-breakdown">
        <div v-for="item in economics.separateFees" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>
            {{ item.amount?.toLocaleString('sv-SE', { maximumFractionDigits: 2 }) ?? 'Okänd' }}
            <small v-if="item.quality">
              <a v-if="item.source" :href="item.source">{{ provenance[item.quality] }}</a>
              <span v-else>{{ provenance[item.quality] }}</span>
              <span v-if="item.verifiedAt"> · kontrollerat {{ item.verifiedAt }}</span>
            </small>
          </dd>
        </div>
      </dl>
      <p class="muted small">
        En årsavgift visas som månadsgenomsnitt. Fakturan kan fördela den efter antal dagar.
        {{ economics.demandTerms }}
      </p>
    </details>
  </div>
</template>
