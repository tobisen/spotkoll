<script setup lang="ts">
import type { HomeSettings } from '../../domain/economics/settings'
import { emptyPanel } from '../../domain/economics/settings'
import ContextHelp from '../../components/common/ContextHelp.vue'
import MeasureField from './MeasureField.vue'
const home = defineModel<HomeSettings>({ required: true })
defineProps<{ section: 'battery' | 'solar' | 'household' }>()
const battery = [
  ['nominal', 'Nominell kapacitet', 'kWh', 'Batteriets totala kapacitet i produktbladet.'],
  ['usable', 'Användbar kapacitet', 'kWh', 'Den del av kapaciteten som batteriet kan använda.'],
  ['chargePower', 'Maximal laddningseffekt', 'kW', 'Högsta laddningseffekt enligt produktbladet.'],
  [
    'dischargePower',
    'Maximal urladdningseffekt',
    'kW',
    'Högsta urladdningseffekt enligt produktbladet.',
  ],
  ['minSoc', 'Lägsta laddningsnivå', '%', 'Nivån batteriet ska kunna stanna vid som reserv.', 100],
  ['maxSoc', 'Högsta laddningsnivå', '%', 'Nivån upp till vilken batteriet kan laddas.', 100],
  [
    'currentSoc',
    'Aktuell laddningsnivå',
    '%',
    'Läs av nivån på displayen eller i tillverkarens app.',
    100,
  ],
  [
    'wear',
    'Uppskattat batterislitage',
    'kr/laddad kWh',
    'Uppskattad värdeminskning per kWh energi in i batteriet.',
  ],
] as const
const panelFields = [
  [
    'capacity',
    'Installerad effekt',
    'kWp',
    'Panelgruppens toppeffekt enligt offerten.',
    undefined,
    false,
  ],
  ['count', 'Antal paneler', 'st', 'Antal paneler som hör till gruppen.', undefined, true],
  [
    'watts',
    'Effekt per panel',
    'W',
    'Märkeffekt per panel enligt produktbladet.',
    undefined,
    false,
  ],
  ['tilt', 'Lutning', 'grader', '0° är plant och 90° är lodrätt.', 90, false],
  [
    'inverter',
    'Växelriktarens maximala effekt',
    'kW',
    'Växelriktarens effektgräns enligt produktbladet.',
    undefined,
    false,
  ],
  [
    'losses',
    'Systemförluster',
    '%',
    'Uppskattade förluster mellan panelerna och den el du kan använda.',
    100,
    false,
  ],
] as const
</script>
<template>
  <div v-if="section === 'battery'" class="form-grid">
    <label
      >Tillverkare<input
        v-model.trim="home.battery.manufacturer"
        maxlength="100"
        placeholder="Frivilligt"
    /></label>
    <label
      >Modell<input v-model.trim="home.battery.model" maxlength="100" placeholder="Frivilligt"
    /></label>
    <MeasureField
      v-for="[key, label, unit, help, max] in battery"
      :key="key"
      v-model="home.battery[key]"
      :label="label"
      :unit="unit"
      :help="help"
      :max="max"
      topic="battery"
      :estimated="key === 'wear'"
    />
    <label
      >Verkningsgrad anges som<select v-model="home.battery.efficiencyModel">
        <option value="roundTrip">Total rundreseverkningsgrad</option>
        <option value="separate">Laddning och urladdning separat</option>
      </select></label
    >
    <MeasureField
      v-if="home.battery.efficiencyModel === 'roundTrip'"
      v-model="home.battery.roundTrip"
      label="Rundreseverkningsgrad"
      unit="%"
      topic="battery"
      help="Andelen som återstår efter laddning och urladdning tillsammans."
      :max="100"
    />
    <template v-else>
      <MeasureField
        v-model="home.battery.chargeEfficiency"
        label="Laddningsverkningsgrad"
        unit="%"
        topic="battery"
        help="Andelen energi som når batteriet vid laddning."
        :max="100"
      />
      <MeasureField
        v-model="home.battery.dischargeEfficiency"
        label="Urladdningsverkningsgrad"
        unit="%"
        topic="battery"
        help="Andelen lagrad energi som levereras vid urladdning."
        :max="100"
      />
    </template>
  </div>
  <template v-if="section === 'solar'">
    <p v-if="home.panels.length === 0" class="muted">Du har inga sparade panelgrupper ännu.</p>
    <fieldset v-for="(panel, index) in home.panels" :key="index" class="equipment-group">
      <legend>Panelgrupp {{ index + 1 }}</legend>
      <div class="form-grid">
        <label
          >Väderstreck<input
            v-model.trim="panel.orientation"
            maxlength="100"
            placeholder="Exempelvis sydväst"
        /></label>
        <MeasureField
          v-for="[key, label, unit, help, max, integer] in panelFields"
          :key="key"
          v-model="panel[key]"
          :label="label"
          :unit="unit"
          :help="help"
          :max="max"
          :integer="integer"
          :min="integer ? 1 : 0"
          topic="solar"
          :estimated="key === 'losses'"
        />
      </div>
      <button type="button" class="button subtle" @click="home.panels.splice(index, 1)">
        Ta bort panelgrupp {{ index + 1 }}
      </button>
    </fieldset>
    <button
      type="button"
      class="button subtle"
      :disabled="home.panels.length >= 30"
      @click="home.panels.push(emptyPanel())"
    >
      Lägg till panelgrupp
    </button>
  </template>
  <div v-if="section === 'household'" class="form-grid">
    <MeasureField
      v-model="home.household.yearly"
      label="Uppskattad årsförbrukning"
      unit="kWh"
      topic="settings"
      help="Årsuppskattningen finns ofta på fakturan eller i nätbolagets app."
      estimated
    />
    <MeasureField
      v-model="home.household.daily"
      label="Uppskattad dygnsförbrukning"
      unit="kWh"
      topic="settings"
      help="Ange ungefär hur många kWh hushållet använder på ett vanligt dygn."
      estimated
    />
    <label
      >Uppskattad förbrukningsprofil<select v-model="home.household.pattern">
        <option value="unknown">Ingen profil vald</option>
        <option value="even">Jämnt över dygnet</option>
        <option value="morningEvening">Mest morgon och kväll</option>
        <option value="daytime">Mest dagtid</option>
      </select></label
    >
    <ContextHelp
      topic="settings"
      label="förbrukningsprofil"
      text="Det här är en uppskattning av när hushållet använder el. Solsmart läser ingen mätare."
    />
  </div>
</template>
