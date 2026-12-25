<script setup lang="ts">
import type { Measure } from '../../domain/economics/settings'
import ContextHelp from '../../components/common/ContextHelp.vue'
import type { HelpTopic } from '../help/content'
const model = defineModel<Measure | null>({ required: true })
withDefaults(
  defineProps<{
    label: string
    unit: string
    topic: HelpTopic
    help: string
    min?: number
    max?: number
    integer?: boolean
    estimated?: boolean
  }>(),
  { min: 0, max: undefined },
)
function change(input: HTMLInputElement, estimated: boolean) {
  model.value = Number.isFinite(input.valueAsNumber)
    ? {
        amount: input.valueAsNumber,
        quality: estimated ? 'estimated' : (model.value?.quality ?? 'manual'),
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
          :min="min"
          :max="max"
          :step="integer ? 1 : 'any'"
          placeholder="Okänt"
          @input="change($event.target as HTMLInputElement, estimated ?? false)"
        />
      </label>
      <ContextHelp :topic="topic" :label="label" :text="help" />
    </div>
    <label v-if="model && !estimated"
      >Underlag för {{ label.toLocaleLowerCase('sv-SE') }}
      <select v-model="model.quality">
        <option value="manual">Manuellt angivet</option>
        <option value="estimated">Uppskattat</option>
      </select>
    </label>
  </div>
</template>
