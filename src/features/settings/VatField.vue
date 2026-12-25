<script setup lang="ts">
import type { Vat } from '../../domain/economics/settings'
const model = defineModel<Vat | null>({ required: true })
defineProps<{ label: string; spot?: boolean }>()
function update(mode: string) {
  model.value =
    mode === 'included' || mode === 'excluded' || mode === 'none'
      ? { mode, percent: mode === 'none' ? 0 : model.value?.percent || 25 }
      : null
}
</script>
<template>
  <div class="field-pair">
    <label
      >{{ label }}
      <select
        :value="model?.mode ?? ''"
        @change="update(($event.target as HTMLSelectElement).value)"
      >
        <option value="">Okänd moms</option>
        <option v-if="!spot" value="included">Inklusive moms</option>
        <option value="excluded">Exklusive moms</option>
        <option value="none">Ingen moms</option>
      </select>
    </label>
    <label v-if="model && model.mode !== 'none'"
      >Momssats, %
      <input v-model.number="model.percent" type="number" min="0" max="100" step="any" required
    /></label>
  </div>
</template>
