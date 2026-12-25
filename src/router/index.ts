import { createRouter, createWebHashHistory } from 'vue-router'
import { nextTick } from 'vue'
import NotFoundView from '../components/common/NotFoundView.vue'

export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('../features/dashboard/DashboardView.vue'),
      meta: { title: 'Översikt' },
    },
    {
      path: '/elpriser',
      component: () => import('../features/spot-prices/SpotPricesView.vue'),
      meta: { title: 'Elpriser' },
    },
    {
      path: '/batteri',
      component: () => import('../features/battery/BatteryView.vue'),
      meta: { title: 'Batteri' },
    },
    {
      path: '/historik',
      component: () => import('../features/history/HistoryView.vue'),
      meta: { title: 'Historik' },
    },
    {
      path: '/solprognos',
      component: () => import('../features/solar/SolarForecastView.vue'),
      meta: { title: 'Solprognos' },
    },
    { path: '/energilogg', redirect: '/historik' },
    {
      path: '/installningar',
      component: () => import('../features/settings/SettingsView.vue'),
      meta: { title: 'Inställningar' },
    },
    {
      path: '/hjalp',
      component: () => import('../features/help/HelpView.vue'),
      meta: { title: 'Hjälp & guide' },
    },
    {
      path: '/kom-igang',
      component: () => import('../features/settings/SetupView.vue'),
      meta: { title: 'Kom igång' },
    },
    {
      path: '/ekonomi',
      component: () => import('../features/economics/EconomicsView.vue'),
      meta: { title: 'Ekonomi' },
    },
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
