<script setup lang="ts">
import type { Charge } from '../../domain/economics/settings'
import type { Cost } from '../../domain/economics/prices'
import ContextHelp from '../../components/common/ContextHelp.vue'
import VatField from './VatField.vue'
const model = defineModel<Charge | null>({ required: true })
withDefaults(
  defineProps<{
    label: string
    unit?: string
    help: string
    suggested?: Cost | null
    signed?: boolean
  }>(),
  { unit: 'kr/kWh', signed: false, suggested: null },
)
function change(input: HTMLInputElement) {
  model.value = Number.isFinite(input.valueAsNumber)
    ? {
        amount: input.valueAsNumber,
        quality: model.value?.quality ?? 'manual',
        vat: model.value?.vat ?? null,
      }
    : null
}
</script>

<template>
  <div class="advanced-field">
    <div class="field-with-help">
      <label
        >{{ label }}, {{ unit }}
        <input
          :value="model?.amount ?? ''"
          type="number"
          inputmode="decimal"
          :min="signed ? undefined : 0"
          step="any"
          placeholder="Okänt"
          @input="change($event.target as HTMLInputElement)"
        />
      </label>
      <ContextHelp topic="buying" :label="label" :text="help" />
    </div>
    <p v-if="!model && suggested" class="muted small">
      {{ suggested.quality === 'verified' ? 'Verifierat värde' : 'Uppskattat abonnemang' }} ·
      {{ suggested.amount.toLocaleString('sv-SE') }} {{ unit }}
      {{ suggested.vat?.mode === 'included' ? 'inkl. moms' : 'exkl. moms' }}.
      <a v-if="suggested.source" :href="suggested.source">Källa</a>
    </p>
    <template v-if="model">
      <label
        >Underlag för {{ label.toLocaleLowerCase('sv-SE') }}
        <select v-model="model.quality">
          <option value="manual">Manuellt angivet</option>
          <option value="estimated">Uppskattat</option>
        </select>
      </label>
      <VatField v-model="model.vat" :label="`Moms för ${label.toLocaleLowerCase('sv-SE')}`" />
    </template>
  </div>
</template>
