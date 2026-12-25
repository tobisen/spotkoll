<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { homeSettingsSchema, type HomeSettings } from '../../domain/economics/settings'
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
const selected = ref(activePeriodIndex(draft.value))
const message = ref('')
const error = ref('')
const saving = ref(false)
const restoreDialog = ref<HTMLDialogElement>()
const restoreMessage = ref('')
const restoreFailed = ref(false)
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

function activePeriodIndex(state: HomeSettings) {
  const active = datedContract(state.contracts, stockholmDate())
  return active ? state.contracts.indexOf(active) : 0
}

watch(
  () => store.settings,
  (state) => {
    draft.value = homeSettingsSchema.parse(state)
    if (selected.value >= state.contracts.length) selected.value = 0
  },
)
watch(
  () => store.ready,
  (ready) => {
    if (ready) selected.value = activePeriodIndex(store.settings)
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
  const base = contract.value
  const next = homeSettingsSchema.parse({ ...draft.value, contracts: [base] }).contracts[0]!
  next.from = suggested
  next.observedFrom = null
  next.through = null
  draft.value.contracts.push(next)
  selected.value = draft.value.contracts.length - 1
  message.value = ''
}

async function restore() {
  restoreDialog.value?.close()
  error.value = ''
  message.value = ''
  restoreMessage.value = ''
  saving.value = true
  const saved = await store.restoreInstallation()
  selected.value = activePeriodIndex(store.settings)
  restoreFailed.value = !saved
  restoreMessage.value = saved
    ? 'Anläggningens standardvärden har sparats på den här enheten.'
    : store.storageError || 'Det gick inte att läsa in standardvärdena. Försök igen.'
  saving.value = false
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
        <label
          >Senaste kontrollerade fakturans månad<input
            :value="contract.invoiceMonth ?? ''"
            type="month"
            @input="contract.invoiceMonth = ($event.target as HTMLInputElement).value || null"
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
      <details :open="route.query.del === id" class="settings-details">
        <summary>Visa och ändra {{ title.toLocaleLowerCase('sv-SE') }}</summary>
        <ContractFields v-model="draft.contracts[selected]!" :section="section" />
      </details>
    </fieldset>
    <fieldset
      v-for="[id, title, section] in equipmentSections"
      :key="id"
      class="panel settings-panel"
      :disabled="!store.ready || saving"
    >
      <legend class="sr-only">{{ title }}</legend>
      <h2 :id="`settings-${id}`" tabindex="-1">{{ title }}</h2>
      <details :open="route.query.del === id" class="settings-details">
        <summary>Visa och ändra {{ title.toLocaleLowerCase('sv-SE') }}</summary>
        <EquipmentFields v-model="draft" :section="section" />
      </details>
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
  <section class="panel settings-panel" aria-labelledby="settings-standard">
    <h2 id="settings-standard" tabindex="-1">Anläggningens standardvärden</h2>
    <div class="button-row">
      <button
        type="button"
        class="button subtle"
        :disabled="!store.ready || saving"
        @click="restoreDialog?.showModal()"
      >
        Läs in anläggningens standardvärden
      </button>
      <ContextHelp
        topic="settings"
        label="installationens standardvärden"
        text="Standardvärdena kan läsas in för det gällande elavtalet, batteriet, växelriktaren och solcellssystemet. Du får se vad som ersätts innan du bekräftar."
      />
    </div>
    <p
      v-if="restoreMessage"
      :class="restoreFailed ? 'warning-notice' : 'save-message'"
      :role="restoreFailed ? 'alert' : 'status'"
    >
      {{ restoreMessage }}
    </p>
    <Teleport to="body">
      <dialog ref="restoreDialog" class="app-dialog" aria-labelledby="restore-installation-title">
        <h2 id="restore-installation-title">Läs in anläggningens standardvärden?</h2>
        <p>Du ersätter följande uppgifter när du bekräftar.</p>
        <ul>
          <li>Uppgifterna för elhandel, elnät och försäljning från dagens datum.</li>
          <li>Förifyllda batteri- och växelriktaruppgifter, garantier och offertbelopp.</li>
          <li>
            Uppgifterna och offertvärdena för solcellssystemet som helhet samt uppvärmningsform.
          </li>
        </ul>
        <p>
          Övriga avtalsperioder, sparade spotpriser, panelgrupper, förbrukning och utseende sparas
          som tidigare. Osparade ändringar i formuläret för avtal och utrustning försvinner.
        </p>
        <div class="button-row">
          <button type="button" class="button subtle" autofocus @click="restoreDialog?.close()">
            Avbryt
          </button>
          <button type="button" class="button primary" @click="restore">Läs in och spara</button>
        </div>
      </dialog>
    </Teleport>
  </section>
</template>
