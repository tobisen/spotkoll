<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import IllustratedGuide from './IllustratedGuide.vue'
import { appVersion } from '../../app/version'
import { glossary, help, type HelpTopic } from './content'

const route = useRoute()
const search = ref('')
const needle = computed(() => search.value.trim().toLocaleLowerCase('sv-SE'))
const sections = computed(() =>
  (Object.keys(help) as HelpTopic[]).flatMap((key) => {
    const section = help[key]
    return [section.title, ...section.text]
      .join(' ')
      .toLocaleLowerCase('sv-SE')
      .includes(needle.value)
      ? [{ key, ...section }]
      : []
  }),
)
const terms = computed(() =>
  Object.entries(glossary).filter(([term, definition]) =>
    `${term} ${definition}`.toLocaleLowerCase('sv-SE').includes(needle.value),
  ),
)

watch(
  () => route.query.avsnitt,
  (key) => {
    if (typeof key !== 'string') return
    search.value = ''
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.getElementById(`help-${key}`)?.focus()
      }),
    )
  },
  { immediate: true },
)
</script>

<template>
  <header class="page-heading">
    <div>
      <h1>Hjälp &amp; guide<span class="heading-dot">.</span></h1>
      <p class="page-subtitle">Hitta svaret och fortsätt där du var.</p>
    </div>
  </header>
  <div class="panel help-panel">
    <label class="control-field"
      >Sök i hjälpen <input v-model="search" type="search" placeholder="Till exempel nätnytta"
    /></label>
    <IllustratedGuide v-if="!needle && !route.query.avsnitt" />
    <h2>Fler frågor och ordlista</h2>
    <nav aria-label="Innehållsförteckning" class="help-index">
      <RouterLink
        v-for="section in sections"
        :key="section.key"
        :to="{ query: { avsnitt: section.key } }"
        >{{ section.title }}</RouterLink
      >
      <RouterLink v-if="terms.length" :to="{ query: { avsnitt: 'glossary' } }">Ordlista</RouterLink>
    </nav>
    <p v-if="needle" role="status">
      {{ sections.length }} avsnitt och {{ terms.length }} ord hittades.
    </p>
    <details :open="Boolean(route.query.avsnitt) || Boolean(needle)" class="help-details">
      <summary>Visa alla hjälpavsnitt och ord</summary>
      <section v-for="section in sections" :key="section.key">
        <h2 :id="`help-${section.key}`" tabindex="-1">{{ section.title }}</h2>
        <p v-if="section.key === 'update'" class="small muted">
          Aktuell version på den här enheten: <strong>{{ appVersion }}</strong>
        </p>
        <p v-for="paragraph in section.text" :key="paragraph">{{ paragraph }}</p>
        <p v-if="'link' in section">
          <RouterLink :to="section.link.path">{{ section.link.label }}</RouterLink>
        </p>
        <ul v-if="'sources' in section">
          <li v-for="source in section.sources" :key="source.url">
            <a :href="source.url">{{ source.label }}</a>
          </li>
        </ul>
      </section>
      <section v-if="terms.length">
        <h2 id="help-glossary" tabindex="-1">Ordlista</h2>
        <dl>
          <template v-for="[term, description] in terms" :key="term"
            ><dt>{{ term }}</dt>
            <dd>{{ description }}</dd></template
          >
        </dl>
      </section>
    </details>
  </div>
</template>
