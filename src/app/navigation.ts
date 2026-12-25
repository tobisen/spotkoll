import {
  BatteryCharging,
  ChartNoAxesCombined,
  CircleDollarSign,
  House,
  BookOpen,
  Settings2,
  Sun,
  Zap,
} from '@lucide/vue'

export const navigation = [
  { path: '/', label: 'Översikt', icon: House },
  { path: '/elpriser', label: 'Elpriser', icon: Zap },
  { path: '/batteri', label: 'Batteri', icon: BatteryCharging },
  { path: '/solprognos', label: 'Solprognos', icon: Sun },
  { path: '/historik', label: 'Historik', icon: ChartNoAxesCombined },
  { path: '/ekonomi', label: 'Ekonomi', icon: CircleDollarSign },
  { path: '/installningar', label: 'Inställningar', icon: Settings2 },
  { path: '/hjalp', label: 'Hjälp & guide', icon: BookOpen },
] as const

export const mobileNavigation = navigation.filter(({ path }) =>
  ['/', '/elpriser', '/batteri', '/historik'].includes(path),
)
