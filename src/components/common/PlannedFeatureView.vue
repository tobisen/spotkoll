<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, Check, Sprout } from '@lucide/vue'

defineProps<{
  feature: {
    title: string
    eyebrow: string
    description: string
    milestone: string
    version: string
    details: readonly string[]
  }
}>()
</script>

<template>
  <header class="page-heading">
    <div>
      <p class="eyebrow">{{ feature.eyebrow }}</p>
      <h1>{{ feature.title }}</h1>
    </div>
    <span class="tag">Kommande funktion</span>
  </header>
  <section class="panel planned-feature">
    <div class="feature-symbol"><Sprout :size="36" aria-hidden="true" /></div>
    <span class="eyebrow">{{ feature.milestone }} · v{{ feature.version }}</span>
    <h2>En del av din framtida energiöversikt</h2>
    <p class="muted feature-description">{{ feature.description }}</p>
    <ul class="feature-list">
      <li v-for="detail in feature.details" :key="detail">
        <Check :size="17" aria-hidden="true" />{{ detail }}
      </li>
    </ul>
    <p class="muted small">
      Den här funktionen är planerad och innehåller ännu inga verkliga data eller beräkningar.
    </p>
    <RouterLink class="button primary" to="/"
      ><ArrowLeft :size="16" aria-hidden="true" />Till översikten</RouterLink
    >
    <a
      class="text-link roadmap-link"
      href="https://github.com/tobisen/spotkoll/blob/main/docs/ROADMAP.md"
      target="_blank"
      rel="noopener noreferrer"
      >Läs utvecklingsplanen <ArrowUpRight :size="15" aria-hidden="true" /><span class="sr-only">
        (öppnas i ny flik)</span
      ></a
    >
  </section>
</template>
