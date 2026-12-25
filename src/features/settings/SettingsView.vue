<script setup lang="ts">
import { ref, watch } from 'vue'
import { Check, Info, MapPin, Palette, Save, ShieldCheck } from '@lucide/vue'
import HomeSettingsPanel from './HomeSettingsPanel.vue'
import BackupPanel from './BackupPanel.vue'
import { preferencesSchema, usePreferencesStore } from '../../stores/preferences'

function showBackup() {
  document.getElementById('backup')?.scrollIntoView({ behavior: 'smooth' })
}
const store = usePreferencesStore()
const form = ref({ ...store.preferences })
const message = ref('')
const invalid = ref(false)
const saving = ref(false)
watch(
  () => ({ ...store.preferences }),
  (value) => {
    form.value = { ...value }
    message.value = ''
  },
)
async function submit() {
  const result = preferencesSchema.safeParse(form.value)
  invalid.value = !result.success
  if (!result.success) {
    message.value = 'Kontrollera att namn och ort är ifyllda (högst 60 tecken).'
    return
  }
  saving.value = true
  const saved = await store.save(result.data)
  message.value = saved
    ? 'Inställningarna har sparats på den här enheten.'
    : 'Ändringarna gäller nu, men kunde inte sparas på enheten.'
  saving.value = false
}
</script>

<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">GÖR SOLSMART TILL DITT</p>
      <h1>Inställningar<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Din anläggning och hur du vill se din energi.</p>
    </div>
  </header>
  <nav class="help-index settings-index" aria-label="Inställningskategorier">
    <RouterLink to="/installningar?del=allmant">Allmänt</RouterLink>
    <RouterLink to="/installningar?del=avtal">Avtalsperiod</RouterLink>
    <RouterLink to="/installningar?del=elhandel">Elhandel</RouterLink>
    <RouterLink to="/installningar?del=elnat">Elnät</RouterLink>
    <RouterLink to="/installningar?del=forsaljning">Försäljning</RouterLink>
    <RouterLink to="/installningar?del=batteri">Batteri</RouterLink>
    <RouterLink to="/installningar?del=solpaneler">Solpaneler</RouterLink>
    <RouterLink to="/installningar?del=forbrukning">Förbrukning</RouterLink>
    <RouterLink to="/installningar?del=standard">Standardvärden</RouterLink>
    <a href="#backup" @click.prevent="showBackup">Säkerhetskopia</a>
  </nav>
  <p v-if="!store.ready" class="notice" role="status">Läser dina lokala inställningar…</p>
  <form class="settings-form" @submit.prevent="submit">
    <fieldset class="panel settings-panel" :disabled="!store.ready || saving">
      <legend class="sr-only">Allmänna inställningar</legend>
      <div class="settings-section-heading">
        <MapPin :size="21" aria-hidden="true" />
        <div>
          <h2 id="settings-allmant" tabindex="-1">Din anläggning</h2>
          <p class="muted small">
            Ändra ort och elområde om de sparade uppgifterna behöver uppdateras.
          </p>
        </div>
      </div>
      <div class="form-grid">
        <label
          >Anläggningens namn<input
            v-model="form.plantName"
            name="plantName"
            required
            maxlength="60"
            autocomplete="organization"
            placeholder="Min villa" /></label
        ><label
          >Ort<input
            v-model="form.city"
            name="city"
            required
            maxlength="60"
            autocomplete="address-level2"
            placeholder="Växjö" /></label
        ><label
          >Elområde<select v-model="form.area" name="area">
            <option value="SE1">SE1 · Norra Sverige</option>
            <option value="SE2">SE2 · Norra Mellansverige</option>
            <option value="SE3">SE3 · Södra Mellansverige</option>
            <option value="SE4">SE4 · Södra Sverige</option>
          </select></label
        >
        <div class="field-note">
          <Info :size="17" aria-hidden="true" />
          <p>
            Elområdet används direkt när spotpriser hämtas. Kontrollera vilket område ditt elavtal
            tillhör.
          </p>
        </div>
      </div>
    </fieldset>
    <fieldset class="panel settings-panel" :disabled="!store.ready || saving">
      <legend class="sr-only">Utseende och enheter</legend>
      <div class="settings-section-heading">
        <Palette :size="21" aria-hidden="true" />
        <div>
          <h2>Utseende och enheter</h2>
          <p class="muted small">Välj det som känns tydligast för dig.</p>
        </div>
      </div>
      <div class="form-grid">
        <label
          >Färgtema<select v-model="form.theme" name="theme">
            <option value="system">Följ systemet</option>
            <option value="light">Ljust</option>
            <option value="dark">Mörkt</option>
          </select></label
        ><label
          >Prisenhet<select v-model="form.priceUnit" name="priceUnit">
            <option value="ore">Öre per kWh</option>
            <option value="sek">Kronor per kWh</option>
          </select></label
        >
      </div>
      <p class="small muted settings-currency">Valuta: SEK · Tidszon: Europe/Stockholm</p>
    </fieldset>
    <div class="settings-save">
      <p :role="invalid ? 'alert' : 'status'" class="save-message">
        <Check v-if="message && !invalid" :size="17" aria-hidden="true" />{{ message }}
      </p>
      <button class="button primary" type="submit" :disabled="!store.ready || saving">
        <Save :size="17" aria-hidden="true" />{{ saving ? 'Sparar…' : 'Spara inställningar' }}
      </button>
    </div>
  </form>
  <HomeSettingsPanel />
  <BackupPanel />
  <aside class="privacy-panel">
    <ShieldCheck :size="24" aria-hidden="true" />
    <div>
      <h2>Dina uppgifter stannar hos dig</h2>
      <p>
        Inställningar sparas bara i den här webbläsaren. De synkroniseras inte mellan enheter och
        kan försvinna om du rensar webbläsardata. Ladda ner en säkerhetskopia för att kunna
        återställa dem.
      </p>
    </div>
  </aside>
</template>
