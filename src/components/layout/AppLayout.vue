<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowUpRight,
  ChevronDown,
  Download,
  Ellipsis,
  Leaf,
  MapPin,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from '@lucide/vue'
import { appVersion } from '../../app/version'
import { mobileNavigation, navigation } from '../../app/navigation'
import { usePreferencesStore } from '../../stores/preferences'
import PwaStatus from './PwaStatus.vue'

const store = usePreferencesStore()
const route = useRoute()
const menuDialog = ref<HTMLDialogElement>()
const installDialog = ref<HTMLDialogElement>()
const logo = `${import.meta.env.BASE_URL}icons/logo.svg`
const themes = {
  system: { label: 'System', icon: Monitor },
  light: { label: 'Ljust', icon: Sun },
  dark: { label: 'Mörkt', icon: Moon },
}
const theme = computed(() => themes[store.preferences.theme])
const moreActive = computed(() =>
  navigation.some((item) => item.path === route.path && !mobileNavigation.includes(item)),
)
function cycleTheme() {
  const next = { system: 'light', light: 'dark', dark: 'system' } as const
  void store.save({ ...store.preferences, theme: next[store.preferences.theme] })
}
function showInstallFromMenu() {
  menuDialog.value?.close()
  installDialog.value?.showModal()
}
function focusContent() {
  const content = document.getElementById('main-content')
  content?.focus()
  content?.scrollIntoView()
}
watch(
  () => route.path,
  () => menuDialog.value?.close(),
)
</script>

<template>
  <a class="skip-link" href="#main-content" @click.prevent="focusContent">Hoppa till innehållet</a>
  <div class="app-shell">
    <aside class="sidebar">
      <RouterLink class="brand" to="/" aria-label="Solsmart – till översikten"
        ><img :src="logo" alt="" width="39" height="39" /><span
          >solsmart<span class="brand-dot">.</span><small>DIN ENERGI, SMARTARE</small></span
        ></RouterLink
      >
      <div class="plant-label">
        <span class="plant-icon"><Leaf :size="17" aria-hidden="true" /></span>
        <div>
          <strong>{{ store.preferences.plantName }}</strong><span
            >{{ store.preferences.city }} · {{ store.preferences.area }}</span
          >
        </div>
        <RouterLink to="/installningar" class="plant-edit" aria-label="Ändra anläggning"
          ><ChevronDown :size="16" aria-hidden="true"
        /></RouterLink>
      </div>
      <p class="nav-caption">DIN ÖVERBLICK</p>
      <nav class="desktop-nav" aria-label="Huvudnavigation">
        <RouterLink
          v-for="item in mobileNavigation"
          :key="item.path"
          :to="item.path"
          :exact-active-class="'active'"
          ><component :is="item.icon" :size="20" aria-hidden="true" /><span>{{ item.label }}</span
          ><span v-if="item.path === '/'" class="nav-dot" aria-hidden="true"></span
        ></RouterLink>
      </nav>
      <details class="more-navigation">
        <summary>Fler sidor</summary>
        <nav class="desktop-nav" aria-label="Fler sidor">
          <RouterLink
            v-for="item in navigation.filter((item) => !mobileNavigation.includes(item))"
            :key="item.path"
            :to="item.path"
            exact-active-class="active"
            ><component :is="item.icon" :size="20" aria-hidden="true" />{{ item.label }}</RouterLink
          >
        </nav>
      </details>
      <div class="sidebar-bottom">
        <div class="local-note">
          <ShieldCheck :size="21" aria-hidden="true" /><strong>Bara din energi.</strong>
          <p>Dina uppgifter stannar på din enhet. Ingen inloggning behövs.</p>
        </div>
        <button class="install-link" @click="installDialog?.showModal()">
          <Download :size="18" aria-hidden="true" />Installera appen<ArrowUpRight
            :size="15"
            aria-hidden="true"
          />
        </button>
        <div class="version">
          <span>Solsmart</span><span>v{{ appVersion }}</span>
        </div>
      </div>
    </aside>

    <div class="main-shell">
      <header class="topbar">
        <RouterLink class="mobile-brand" to="/" aria-label="Solsmart – till översikten"
          ><img :src="logo" width="30" height="30" alt="" /><strong>solsmart.</strong></RouterLink
        >
        <div class="breadcrumb">
          <span>Din energi</span><span aria-hidden="true">/</span
          ><strong>{{ route.meta.title }}</strong>
        </div>
        <div class="topbar-actions">
          <RouterLink class="location-link" to="/installningar"
            ><MapPin :size="15" aria-hidden="true" />{{ store.preferences.city
            }}<span class="area-label">{{ store.preferences.area }}</span></RouterLink
          ><span class="toolbar-divider"></span
          ><button
            class="theme-button"
            :disabled="!store.ready"
            :aria-label="`Byt färgtema. Nuvarande tema: ${theme.label}`"
            @click="cycleTheme"
          >
            <component :is="theme.icon" :size="18" aria-hidden="true" /><span>{{
              theme.label
            }}</span></button
          ><button
            class="icon-button mobile-install"
            aria-label="Installera appen"
            @click="installDialog?.showModal()"
          >
            <Download :size="19" aria-hidden="true" />
          </button>
        </div>
      </header>
      <PwaStatus />
      <div v-if="store.storageError" class="notice warning-notice" role="alert">
        {{ store.storageError }}
      </div>
      <main id="main-content" tabindex="-1"><slot /></main>
      <footer class="app-footer">
        <span
          ><span class="footer-dot" aria-hidden="true"></span>Din energi. Dina data. Din
          kontroll.</span
        ><span>Solsmart {{ appVersion }}</span>
      </footer>
    </div>
  </div>

  <nav class="mobile-nav" aria-label="Mobilnavigation">
    <RouterLink
      v-for="item in mobileNavigation"
      :key="item.path"
      :to="item.path"
      exact-active-class="active"
      ><component :is="item.icon" :size="21" aria-hidden="true" /><span>{{
        item.label
      }}</span></RouterLink
    ><button
      :class="{ active: moreActive }"
      aria-haspopup="dialog"
      @click="menuDialog?.showModal()"
    >
      <Ellipsis :size="23" aria-hidden="true" /><span>Mer</span>
    </button>
  </nav>

  <dialog ref="menuDialog" class="app-dialog" aria-labelledby="menu-title">
    <div class="dialog-header">
      <h2 id="menu-title">Alla vyer</h2>
      <button class="icon-button" aria-label="Stäng menyn" @click="menuDialog?.close()">
        <X :size="21" aria-hidden="true" />
      </button>
    </div>
    <nav class="dialog-nav" aria-label="Alla vyer">
      <RouterLink
        v-for="item in navigation"
        :key="item.path"
        :to="item.path"
        exact-active-class="active"
        @click="menuDialog?.close()"
        ><component :is="item.icon" :size="20" aria-hidden="true" />{{ item.label }}</RouterLink
      >
    </nav>
    <button class="button subtle full-width" @click="showInstallFromMenu">
      <Download :size="17" aria-hidden="true" />Installera appen
    </button>
  </dialog>

  <dialog ref="installDialog" class="app-dialog install-dialog" aria-labelledby="install-title">
    <div class="dialog-header">
      <h2 id="install-title">Solsmart, nära till hands</h2>
      <button
        class="icon-button"
        aria-label="Stäng installationshjälpen"
        @click="installDialog?.close()"
      >
        <X :size="21" aria-hidden="true" />
      </button>
    </div>
    <img :src="logo" width="60" height="60" alt="" />
    <p class="muted">
      Installera appen för att öppna den direkt från hemskärmen och använda det sparade appskalet
      offline.
    </p>
    <dl class="install-instructions">
      <dt>iPhone och iPad</dt>
      <dd>Öppna i Safari. Välj Dela → Lägg till på hemskärmen.</dd>
      <dt>Android</dt>
      <dd>Öppna webbläsarens meny och välj Installera app eller Lägg till på startskärmen.</dd>
      <dt>Dator</dt>
      <dd>
        I Chrome eller Edge: välj installationsikonen i adressfältet eller Installera i webbläsarens
        meny.
      </dd>
    </dl>
    <p class="small muted">
      Installation kräver HTTPS eller localhost och en webbläsare med PWA-stöd. Besök appen online
      först. Ingen datahämtning sker när appen är stängd.
    </p>
    <button class="button primary full-width" @click="installDialog?.close()">Jag förstår</button>
  </dialog>
</template>
