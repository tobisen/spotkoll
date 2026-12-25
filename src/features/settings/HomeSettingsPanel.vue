<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { emptyContract, homeSettingsSchema } from '../../domain/economics/settings'
import { dateError, saveError } from './formErrors'
import { datedContract } from '../../domain/economics/prices'
import { addDays, stockholmDate } from '../../domain/spot-prices/time'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import ContractFields from './ContractFields.vue'
import EquipmentFields from './EquipmentFields.vue'
import ContextHelp from '../../components/common/ContextHelp.vue'

const store = useHomeSettingsStore()
const route = useRoute()
const draft = ref(homeSettingsSchema.parse(store.settings))
const selected = ref(0)
const message = ref('')
const error = ref('')
const saving = ref(false)
const contract = computed(() => draft.value.contracts[selected.value]!)
const contractSections = [
  ['elhandel', 'Elhandel', 'retail'],
  ['elnat', 'Elnät', 'network'],
  ['forsaljning', 'Försäljning av el', 'sale'],
] as const
const equipmentSections = [
  ['batteri', 'Batteri', 'battery'],
  ['solpaneler', 'Solpaneler', 'solar'],
  ['forbrukning', 'Hushållets förbrukning', 'household'],
] as const

watch(
  () => store.settings,
  (state) => {
    draft.value = homeSettingsSchema.parse(state)
    if (selected.value >= state.contracts.length) selected.value = 0
  },
)
watch(
  () => route.query.del,
  (key) => {
    if (typeof key === 'string')
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          document.getElementById(`settings-${key}`)?.focus()
        }),
      )
  },
  { immediate: true },
)

function addPeriod() {
  const suggested = addDays(stockholmDate(), 1)
  const base = datedContract(draft.value.contracts, suggested) ?? contract.value ?? emptyContract()
  const next = homeSettingsSchema.parse({ ...draft.value, contracts: [base] }).contracts[0]!
  next.from = suggested
  next.observedFrom = null
  next.through = null
  draft.value.contracts.push(next)
  selected.value = draft.value.contracts.length - 1
  message.value = ''
}

async function submit() {
  error.value = ''
  message.value = ''
  const parsed = homeSettingsSchema.safeParse(draft.value)
  if (!parsed.success) {
    error.value = parsed.error.issues.some((i) => i.path[0] === 'contracts') ? dateError : saveError
    return
  }
  saving.value = true
  const saved = await store.save(parsed.data)
  if (saved) message.value = 'Avtal och utrustning har sparats på den här enheten.'
  saving.value = false
}
</script>

<template>
  <form class="settings-form" aria-label="Avtal och utrustning" @submit.prevent="submit">
    <p v-if="!store.ready" role="status">Läser sparade avtal och utrustning…</p>
    <fieldset class="panel settings-panel" :disabled="!store.ready || saving">
      <legend class="sr-only">Avtalsperiod</legend>
      <h2 id="settings-avtal" tabindex="-1">Avtalsperiod</h2>
      <p class="muted">
        Välj uppgifterna som hör till ett visst datum. När villkoren ändras, kopiera perioden och
        kontrollera vilka uppgifter som gäller i den nya perioden. En ny period tar över vid sitt
        startdatum. Utan startdatum används uppgifterna från första sparade dagen och priset märks
        som uppskattat.
      </p>
      <div class="form-grid">
        <label
          >Redigera period<select v-model.number="selected">
            <option v-for="(period, index) in draft.contracts" :key="index" :value="index">
              {{ period.from ?? period.observedFrom ?? 'Utan startdatum' }} –
              {{ period.through ?? 'tills vidare' }}
            </option>
          </select></label
        >
        <label
          >Gäller från<input
            :value="contract.from ?? ''"
            type="date"
            @input="contract.from = ($event.target as HTMLInputElement).value || null"
        /></label>
        <label
          >Gäller till och med<input
            :value="contract.through ?? ''"
            type="date"
            :min="contract.from ?? undefined"
            @input="contract.through = ($event.target as HTMLInputElement).value || null"
        /></label>
        <ContextHelp topic="settings" label="avtalsperiod" />
      </div>
      <button type="button" class="button subtle" @click="addPeriod">
        Kopiera till ny avtalsperiod
      </button>
      <RouterLink class="text-link" to="/kom-igang">Öppna installationsguiden</RouterLink>
      <p class="small muted">Guiden är frivillig. Du kan fylla i uppgifterna direkt här.</p>
    </fieldset>
    <fieldset
      v-for="[id, title, section] in contractSections"
      :key="id"
      class="panel settings-panel"
      :disabled="!store.ready || saving"
    >
      <legend class="sr-only">{{ title }}</legend>
      <h2 :id="`settings-${id}`" tabindex="-1">{{ title }}</h2>
      <ContractFields v-model="draft.contracts[selected]!" :section="section" />
    </fieldset>
    <fieldset
      v-for="[id, title, section] in equipmentSections"
      :key="id"
      class="panel settings-panel"
      :disabled="!store.ready || saving"
    >
      <legend class="sr-only">{{ title }}</legend>
      <h2 :id="`settings-${id}`" tabindex="-1">{{ title }}</h2>
      <EquipmentFields v-model="draft" :section="section" />
    </fieldset>
    <div class="settings-save">
      <p v-if="error || store.storageError" class="warning-notice" role="alert">
        {{ error || store.storageError }}
      </p>
      <p v-if="message" class="save-message" role="status">{{ message }}</p>
      <button class="button primary" :disabled="!store.ready || saving" type="submit">
        {{ saving ? 'Sparar…' : 'Spara avtal och utrustning' }}
      </button>
    </div>
  </form>
</template>
