import { createRouter, createWebHashHistory } from 'vue-router'
import { nextTick } from 'vue'
import DashboardView from '../features/dashboard/DashboardView.vue'
import PlannedFeatureView from '../components/common/PlannedFeatureView.vue'
import SettingsView from '../features/settings/SettingsView.vue'
import NotFoundView from '../components/common/NotFoundView.vue'
import { plannedFeatures } from '../app/navigation'

export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: DashboardView, meta: { title: 'Översikt' } },
    ...Object.entries(plannedFeatures).map(([path, feature]) => ({
      path,
      component: PlannedFeatureView,
      props: { feature },
      meta: { title: feature.title },
    })),
    { path: '/installningar', component: SettingsView, meta: { title: 'Inställningar' } },
    { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Sidan finns inte' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach(async (to, from) => {
  document.title = `${String(to.meta.title)} · Solsmart`
  if (from.matched.length) {
    await nextTick()
    document.querySelector<HTMLElement>('#main-content')?.focus()
  }
})
