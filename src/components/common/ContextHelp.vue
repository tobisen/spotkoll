<script setup lang="ts">
import { ref, useId } from 'vue'
import { Info } from '@lucide/vue'
import { help, type HelpTopic } from '../../features/help/content'
defineProps<{ topic: HelpTopic; label?: string; text?: string }>()
const dialog = ref<HTMLDialogElement>()
const title = useId()
</script>

<template>
  <span class="context-help">
    <button
      class="icon-button"
      type="button"
      aria-haspopup="dialog"
      :aria-label="`Hjälp om ${label ?? help[topic].title}`"
      @click="dialog?.showModal()"
    >
      <Info :size="17" aria-hidden="true" />
    </button>
    <Teleport to="body">
      <dialog ref="dialog" class="app-dialog context-dialog" :aria-labelledby="title">
        <h2 :id="title">{{ label ?? help[topic].title }}</h2>
        <p>{{ text ?? help[topic].text[0] }}</p>
        <div class="button-row">
          <button type="button" class="button subtle" @click="dialog?.close()">
            Stäng hjälpen
          </button>
          <RouterLink
            class="text-link"
            :to="{ path: '/hjalp', query: { avsnitt: topic } }"
            @click="dialog?.close()"
            >Läs mer i Hjälp &amp; guide</RouterLink
          >
        </div>
      </dialog>
    </Teleport>
  </span>
</template>
