<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { preferencesSchema, usePreferencesStore } from '../../stores/preferences'
import { homeSettingsSchema } from '../../domain/economics/settings'
import { datedContract } from '../../domain/economics/prices'
import { stockholmDate } from '../../domain/spot-prices/time'
import { useHomeSettingsStore } from '../../stores/homeSettings'
import ContractFields from './ContractFields.vue'
import EquipmentFields from './EquipmentFields.vue'
import { dateError, saveError } from './formErrors'

const router = useRouter()
const store = useHomeSettingsStore()
const general = usePreferencesStore()
const draft = ref(homeSettingsSchema.parse(store.settings))
const preferences = ref({ ...general.preferences })
const stepHeading = ref<HTMLElement>()
const saving = ref(false)
const error = ref('')
const step = computed(() => draft.value.guide.step)
const today = stockholmDate()
const contractIndex = computed(() => {
  const index = draft.value.contracts.indexOf(
    datedContract(draft.value.contracts, today) ?? draft.value.contracts[0]!,
  )
  return index < 0 ? 0 : index
})
const contract = computed(() => draft.value.contracts[contractIndex.value]!)
const steps = [
  'Var bor du?',
  'Vilket elbolag har du?',
  'Vilket elnätsbolag har du?',
  'Vad står det på dina elräkningar?',
  'Vilka solpaneler har du?',
  'Vilket batteri har du?',
  'Sammanfattning',
]

watch(
  () => store.ready,
  (ready) => {
    if (ready) draft.value = homeSettingsSchema.parse(store.settings)
  },
  { immediate: true },
)
watch(
  () => general.ready,
  (ready) => {
    if (ready) preferences.value = { ...general.preferences }
  },
  { immediate: true },
)

async function move(to: number, discard = false, finish = false) {
  error.value = ''
  const next = discard ? { ...store.settings } : { ...draft.value }
  const parsed = homeSettingsSchema.safeParse({
    ...next,
    guide: { step: to, complete: finish || store.settings.guide.complete },
  })
  if (!parsed.success) {
    error.value = parsed.error.issues.some((i) => i.path[0] === 'contracts') ? dateError : saveError
    return
  }
  const prefs = preferencesSchema.safeParse(preferences.value)
  if (step.value === 0 && !discard && !prefs.success) {
    error.value = 'Skriv din ort eller hoppa över steget.'
    return
  }
  saving.value = true
  if (step.value === 0 && !discard && prefs.success) await general.save(prefs.data)
  const saved = await store.save(parsed.data)
  draft.value = homeSettingsSchema.parse(store.settings)
  if (discard) preferences.value = { ...general.preferences }
  saving.value = false
  if (finish && saved) await router.push('/')
  else {
    await nextTick()
    stepHeading.value?.focus()
  }
}
</script>
<template>
  <header class="page-heading">
    <div>
      <h1>Kom igång<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">
        Guiden är frivillig. Fyll i det du vet och fortsätt när det passar.
      </p>
    </div>
  </header>
  <p v-if="!store.ready || !general.ready" role="status">Läser dina sparade uppgifter…</p>
  <form
    v-else
    class="panel settings-panel"
    @submit.prevent="move(Math.min(step + 1, 6), false, step === 6)"
  >
    <p class="muted">Steg {{ step + 1 }} av {{ steps.length }}</p>
    <progress
      :value="step + 1"
      :max="steps.length"
      aria-label="Installationsguidens förlopp"
    ></progress>
    <h2 ref="stepHeading" tabindex="-1">{{ steps[step] }}</h2>
    <fieldset :disabled="saving" class="guide-fields">
      <div v-if="step === 0" class="form-grid">
        <label
          >Ort<input v-model.trim="preferences.city" maxlength="60" autocomplete="address-level2"
        /></label>
        <label
          >Elområde<select v-model="preferences.area">
            <option v-for="area in ['SE1', 'SE2', 'SE3', 'SE4']" :key="area">{{ area }}</option>
          </select></label
        >
      </div>
      <ContractFields
        v-if="step === 1"
        v-model="draft.contracts[contractIndex]!"
        section="retail"
        simple
      />
      <ContractFields
        v-if="step === 2"
        v-model="draft.contracts[contractIndex]!"
        section="network"
        simple
      />
      <template v-if="step === 3">
        <p>
          Utgå från elhandelsfakturan och elnätsfakturan. Du kan även fylla i säljavtalet i
          Inställningar.
        </p>
        <p v-if="contract.from && contract.through">
          Du redigerar perioden {{ contract.from }} – {{ contract.through }}.
          <RouterLink to="/installningar?del=avtal">Välj eller lägg till en annan period</RouterLink
          >.
        </p>
        <p><RouterLink to="/hjalp?avsnitt=invoice">Så läser du fakturorna</RouterLink></p>
        <ContractFields v-model="draft.contracts[contractIndex]!" section="retail" />
        <h3>Elnät</h3>
        <ContractFields v-model="draft.contracts[contractIndex]!" section="network" />
      </template>
      <EquipmentFields v-if="step === 4" v-model="draft" section="solar" />
      <EquipmentFields v-if="step === 5" v-model="draft" section="battery" />
      <dl v-if="step === 6" class="price-breakdown">
        <div>
          <dt>Ort och elområde</dt>
          <dd>{{ preferences.city }} · {{ preferences.area }}</dd>
        </div>
        <div>
          <dt>Elhandel</dt>
          <dd>{{ contract.retail.provider || 'Okänt' }}</dd>
        </div>
        <div>
          <dt>Elnät</dt>
          <dd>{{ contract.network.provider || 'Okänt' }}</dd>
        </div>
        <div>
          <dt>Panelgrupper</dt>
          <dd>{{ draft.panels.length || 'Inga angivna' }}</dd>
        </div>
        <div>
          <dt>Batteri</dt>
          <dd>
            {{
              draft.battery.model ||
              (draft.battery.usable
                ? draft.battery.usable.amount + ' kWh användbar kapacitet'
                : draft.battery.nominal
                  ? draft.battery.nominal.amount + ' kWh total kapacitet'
                  : 'Inga kapacitetsuppgifter')
            }}
          </dd>
        </div>
      </dl>
    </fieldset>
    <p v-if="error || store.storageError || general.storageError" role="alert">
      {{ error || store.storageError || general.storageError }}
    </p>
    <p class="muted small">Uppgifter och framsteg sparas på den här enheten när du går vidare.</p>
    <div class="button-row">
      <button
        v-if="step > 0"
        class="button subtle"
        type="button"
        :disabled="saving"
        @click="move(step - 1, true)"
      >
        Tillbaka
      </button>
      <button
        v-if="step < 6"
        class="button subtle"
        type="button"
        :disabled="saving"
        @click="move(step + 1, true)"
      >
        Hoppa över
      </button>
      <button class="button primary" type="submit" :disabled="saving">
        {{ step === 6 ? 'Slutför guiden' : 'Spara och fortsätt' }}
      </button>
    </div>
    <div class="button-row">
      <RouterLink class="text-link" to="/">Till översikten</RouterLink>
      <RouterLink class="text-link" to="/installningar">Till inställningarna</RouterLink>
    </div>
  </form>
</template>
