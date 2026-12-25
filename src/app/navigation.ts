import {
  BatteryCharging,
  ChartNoAxesCombined,
  CircleDollarSign,
  House,
  NotebookPen,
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
  { path: '/energilogg', label: 'Energilogg', icon: NotebookPen },
  { path: '/installningar', label: 'Inställningar', icon: Settings2 },
] as const

export const plannedFeatures = {
  '/elpriser': {
    title: 'Elpriser',
    eyebrow: 'Koll på varje kilowattimme',
    description:
      'Här kommer du att kunna följa dagens och morgondagens spotpriser i ditt elområde.',
    milestone: 'Milestone 2',
    version: '0.2.0',
    details: [
      'Verkliga priser för SE1–SE4',
      'Tim- och kvartspriser med tydliga intervall',
      'Lokal cache och datakällans senaste uppdatering',
    ],
  },
  '/batteri': {
    title: 'Batteri',
    eyebrow: 'Lagra smartare',
    description:
      'Utforska vad ditt batteri kan göra för din ekonomi med en transparent simulator och rekommenderad laddningsstrategi.',
    milestone: 'Milestone 4–5',
    version: '0.4.0–0.5.0',
    details: [
      'Simulera kapacitet, verkningsgrad och slitage',
      'Se nettobesparing och break-even',
      'Rekommendationer med fysisk energibalans',
    ],
  },
  '/solprognos': {
    title: 'Solprognos',
    eyebrow: 'Planera för solen',
    description:
      'Här kommer en uppskattning av solproduktionen utifrån väder, panelernas riktning och din anläggning.',
    milestone: 'Milestone 7',
    version: '0.7.0',
    details: [
      'Instrålningsbaserad produktionsmodell',
      'Prognos för idag, imorgon och sju dagar',
      'Uppskattat överskott och plats i batteriet',
    ],
  },
  '/historik': {
    title: 'Historik',
    eyebrow: 'Förstå mönstren',
    description:
      'Jämför elpriser över tid och upptäck hur dygnets variationer kan påverka ditt hushåll.',
    milestone: 'Milestone 6',
    version: '0.6.0',
    details: [
      'Dag, vecka, månad och egna datumintervall',
      'Tidsviktad statistik med datatäckning',
      'Heatmap och historiska simuleringar',
    ],
  },
  '/ekonomi': {
    title: 'Ekonomi',
    eyebrow: 'Hela bilden av din el',
    description:
      'Följ registrerade kostnader och intäkter med en tydlig skillnad mellan verkliga och simulerade resultat.',
    milestone: 'Milestone 3 och 8',
    version: '0.3.0 / 0.8.0',
    details: [
      'Köp- och säljpris från ditt elavtal',
      'Fasta och rörliga kostnader var för sig',
      'Uppföljning utan dubbelräknade besparingar',
    ],
  },
  '/energilogg': {
    title: 'Energilogg',
    eyebrow: 'Dina värden, samlade',
    description:
      'Här kommer du att kunna registrera energi och kostnader och flytta över dina uppgifter från Excel.',
    milestone: 'Milestone 8',
    version: '0.8.0',
    details: [
      'Manuell registrering och redigering',
      'Lokal import och export av CSV och Excel',
      'Validerad JSON-backup och återställning',
    ],
  },
} as const
