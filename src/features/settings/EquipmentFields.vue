<script setup lang="ts">
import type { HomeSettings } from '../../domain/economics/settings'
import { emptyPanel } from '../../domain/economics/settings'
import ContextHelp from '../../components/common/ContextHelp.vue'
import MeasureField from './MeasureField.vue'
import BatteryInstallationFields from './BatteryInstallationFields.vue'
import SolarInstallationFields from './SolarInstallationFields.vue'
const home = defineModel<HomeSettings>({ required: true })
defineProps<{ section: 'battery' | 'solar' | 'household' }>()
const battery = [
  [
    'usable',
    'Användbar kapacitet',
    'kWh',
    'Energimängden som ryms mellan lägsta och högsta laddningsnivå. Använd värdet direkt när den användbara kapaciteten redan är känd.',
  ],
  [
    'depthOfDischarge',
    'Urladdningsdjup',
    '%',
    'Andelen av nominell kapacitet som får laddas ur. Kan härleda användbar kapacitet om den saknas.',
    100,
  ],
  ['chargePower', 'Maximal laddningseffekt', 'kW', 'Antagen högsta laddningseffekt i kalkylen.'],
  [
    'dischargePower',
    'Maximal urladdningseffekt',
    'kW',
    'Antagen högsta urladdningseffekt i kalkylen.',
  ],
  ['minSoc', 'Lägsta laddningsnivå', '%', 'Nivån batteriet ska kunna stanna vid som reserv.', 100],
  ['maxSoc', 'Högsta laddningsnivå', '%', 'Nivån upp till vilken batteriet kan laddas.', 100],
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
  <template v-if="section === 'battery'">
    <div class="form-grid">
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
        v-model="home.battery.nominal"
        label="Nominell kapacitet"
        unit="kWh"
        help="Batteriets totala kapacitet enligt installationsunderlaget."
        topic="battery"
      />
      <MeasureField
        v-model="home.battery.currentSoc"
        label="Aktuell laddningsnivå"
        unit="%"
        topic="battery"
        help="Läs av nivån på displayen eller i tillverkarens app."
        :max="100"
      />
    </div>
    <h3>Kalkylantaganden</h3>
    <p class="small muted">Ändra antagandena när du har bättre underlag för ditt batteri.</p>
    <div class="form-grid">
      <MeasureField
        v-for="[key, label, unit, help, max] in battery"
        :key="key"
        v-model="home.battery[key]"
        :label="label"
        :unit="unit"
        :help="help"
        :max="max"
        topic="battery"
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
      <MeasureField
        v-model="home.battery.referenceCycles"
        label="Referens för fulla laddningscykler"
        unit="cykler"
        topic="battery"
        help="Antal fulla cykler i den förenklade investeringskalkylen. Batteriets verkliga livslängd kan variera."
        integer
        :min="1"
      />
      <MeasureField
        v-model="home.battery.referenceRemainingCapacity"
        label="Referens för kvarvarande garantikapacitet"
        unit="%"
        topic="battery"
        help="Referens från tillverkarens villkor. Den används inte som en extra minskning av kapaciteten i investeringskalkylen."
        :max="100"
      />
      <MeasureField
        v-model="home.battery.wear"
        label="Uppskattat batterislitage"
        unit="kr/laddad kWh"
        help="Uppskattad kostnad för slitage från ytterligare en laddad kWh. Investeringens pris per genomströmmad kWh beräknas separat."
        topic="battery"
        estimated
      />
    </div>
    <h3>Växelriktare</h3>
    <div class="form-grid">
      <label
        >Växelriktarens tillverkare<input
          v-model.trim="home.inverter.manufacturer"
          maxlength="100"
          placeholder="Okänd"
      /></label>
      <label
        >Växelriktarens modell<input
          v-model.trim="home.inverter.model"
          maxlength="100"
          placeholder="Okänd"
      /></label>
      <MeasureField
        v-model="home.inverter.apparentPower"
        label="Maximal skenbar uteffekt"
        unit="kVA"
        topic="solar"
        help="Ange växelriktarens skenbara uteffekt från produktbladet. Batteriets laddnings- och urladdningseffekt anges separat i kW."
      />
      <label
        >Växelriktarens faser<select v-model="home.inverter.phases">
          <option :value="null">Okänt</option>
          <option :value="1">Enfas</option>
          <option :value="3">Trefas</option>
        </select></label
      >
    </div>
    <BatteryInstallationFields v-model="home" />
  </template>
  <template v-if="section === 'solar'">
    <SolarInstallationFields v-model="home.solarInstallation" />
    <h3>Panelgrupper per takyta</h3>
    <p class="small muted">
      Ange panelantal, väderstreck och lutning per takyta när du har underlag. Lämna fälten tomma
      när uppgifterna är okända.
    </p>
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
    <label
      >Uppvärmningsform<select v-model="home.household.heating">
        <option value="unknown">Okänd</option>
        <option value="groundSource">Bergvärme</option>
        <option value="other">Annan uppvärmning</option>
      </select></label
    >
    <p class="small muted">
      Bergvärme är bekräftad för anläggningen. Värmepumpens modell, effekt och förbrukning är
      okända.
    </p>
    <MeasureField
      v-model="home.household.yearly"
      label="Uppskattad årsförbrukning"
      unit="kWh"
      topic="settings"
      help="Räkna med både köpt el och egenproducerad el som hushållet använder. Fakturans köpta el visar bara uttaget från nätet."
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
