# Leverans 0.1.0 · Milestone 1

Uppföljning: M1 är godkänd, mergad via PR #9 och publicerad som v0.1.0. Se [faktisk Pages-verifiering](API_VERIFICATION.md). Nedanstående är den ursprungliga granskningsrapporten.

Datum: 25 december 2026. **Klar för granskning av M1. M2 är inte påbörjad.**

## Implementerat

- Vue 3/Composition API, strict TypeScript, Vite, Tailwind, Router och Pinia.
- Responsivt applikationsskal med desktopmeny, mobil bottennavigation, meny i native dialog, skip-länk, sidtitlar och fokus efter navigation.
- Svensk dashboard med syntetiska prisintervall, tidsviktad statistik, Chart.js och tillgängligt tabellalternativ. Alla energi-/prisvärden är märkta demo och kan döljas.
- Åtta huvudvyer. Sex framtida featurevyer har tydliga tomlägen och leveransversioner, inte skenbart fungerande funktioner.
- IndexedDB via Dexie schema v1, Zod-validerade inställningar, läs-/skrivfel och beständigt val av anläggningsnamn, ort, elområde, prisenhet och tema.
- System-/ljust-/mörkt tema inklusive diagram, nätverksstatus och information om lokal lagring.
- PWA-manifest, egna SVG- och PNG-ikoner med maskable-variant, genererad Workbox-service worker, precache, uppdateringsprompt och svenska installationsinstruktioner.
- GitHub Actions CI och Pages-konfiguration med `/spotkoll/`, hash-routing, begränsade behörigheter och publicering som kräver aktivering.
- Provider-interface för kommande spot- och väderdata; dokumenterad källundersökning utan påstådd liveintegration.
- Roadmap, användarguide, beräkningsspecifikation, tekniska risker, AGENTS.md och [åtta GitHub-issues med milestones](BACKLOG.md).

## Filer

Repositoryt innehöll ursprungligen bara README.md. Den uppdaterades. Nya filer grupperas så här:

| Område                | Filer                                                                                                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Verktyg               | package.json/package-lock.json, .nvmrc, .npmrc, .gitignore, tsconfig.json, vite.config.ts, vitest.config.ts, playwright.config.ts, eslint.config.js, Prettier-konfiguration, index.html |
| App                   | src/main.ts, App.vue, app/navigation.ts, router/index.ts, assets/main.css                                                                                                               |
| UI                    | components/layout, components/common, components/charts, features/dashboard och features/settings                                                                                       |
| Tillstånd och gränser | stores/preferences.ts, composables/useTheme.ts/useConnectivity.ts, services/database, services/api/providers.ts, domain/models och domain/calculations, utils/format.ts                 |
| PWA                   | public/icons/logo.svg, pwa-192.png, pwa-512.png, maskable-512.png, apple-touch-icon.png, scripts/generate-icons.mjs                                                                     |
| Kvalitet              | tests/setup.ts, tests/unit, tests/integration, tests/e2e, .github/workflows/ci.yml, deploy.yml, feature- och PR-mallar                                                                  |
| Dokumentation         | AGENTS.md, README.md, docs/ARCHITECTURE.md, ROADMAP.md, DATA_SOURCES.md, CALCULATIONS.md, USER_GUIDE.md, DECISIONS.md, BACKLOG.md och denna rapport                                     |

## Verifiering

Miljö: macOS ARM64, Node 22.23.5, npm 10.9.9. Chromium körs via Playwright med desktop- och Pixel 7-profil. Resultat nedan gäller lokal körning; GitHub-hostad CI och faktisk Pages-publicering är inte verifierade.

| Kontroll             | Resultat                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| npm ci               | Godkänd                                                                                                    |
| npm run lint         | Godkänd                                                                                                    |
| npm run format:check | Godkänd                                                                                                    |
| npm run typecheck    | Godkänd                                                                                                    |
| npm run test:unit    | 21 godkända tester i fyra filer                                                                            |
| npm run build        | Godkänd, Workbox precachar 16 resurser                                                                     |
| npm run test:e2e     | 14 godkända tester: sju flöden på desktop och mobil                                                        |
| npm audit            | 0 kända sårbarheter efter scoped overrides                                                                 |
| Visuell kontroll     | Dashboard 1440 px, 390 px och mörkt läge; ingen horisontell överströmning eller observerade JavaScript-fel |

Tester täcker bland annat första appstart, demo-/tomläge, tabellalternativ, negativa priser, tim-/kvartsviktning, 23-/25-timmarsdygn, luckor, svensk formatering, beständiga inställningar, korrupt lagring, blockerad lagring, skrivfel, validering och ordnade skrivningar. Webbläsartester verifierar alla huvudvyer, direkta hashlänkar, omladdning, ändrat elområde och enhet, tema/systemtema, tangentbordets skip-länk, dialog och Escape, manifest/ikoner/scope samt omladdning och inställningar offline.

Initiala kontroller fångade bland annat en hashkonflikt i skip-länken och en CSS-regel som visade två installationsknappar på desktop. Dessa rättades och de berörda flödena passerar. Testsökningar för formulär använder precisa rollnamn för att undvika kollision med temaknappen.

## Beslut och antaganden

Appnamnet Solsmart behålls; repository, npm-paket och Pages-bas heter spotkoll. Växjö/SE4 är förvalda. Bibliotek som inte behövs i M1, särskilt Excel-import, införs senare. Lucides underhållna efterföljare används eftersom det namngivna paketet är utfasat. TypeScript 6 väljs för lintverktygens kompatibilitet. Databasen börjar med endast inställningar. Se DECISIONS.md för avvägningar och säkerhetsöverstyrningarnas kompatibilitetsrisk.

Inga verkliga priser, skattesatser, momsantaganden, elavtal, rekommenderade strategier eller solmodeller är implementerade. Sol- och batterinyckeltalen är påhittade UI-exempel. Ingen automatisk hämtning eller dataworkflow aktiveras före M2.

## Kvarvarande begränsningar och nästa steg

Live-CORS, historik, svarskontrakt och rate limits måste provas inför M2/M7. Full WCAG 2.2 AA-granskning, fysisk Android/iOS-installation, uppdatering mellan två skarpa appversioner och övriga webbläsarmotorer återstår. PWA-stöd varierar. Lokal lagring synkas inte och kan raderas; backup kommer i M8. Projektlicens är inte vald.

Inga blockerande problem har identifierats för granskning av M1. Inget har pushats eller publicerats och inga Pages-inställningar har ändrats. GitHub-backlog är skapad enligt uppdragets uttryckliga villkor.

Nästa PR efter granskning: **feat: add validated spot price provider and local cache**. M2 omfattar verkliga spotpriser, Zod, IndexedDB-cache, SE1–SE4, idag/imorgon, faktisk intervallängd, uppdateringsflöde, täckning och tydlig fel-/källmärkning. Planera statisk datahämtning som separat PR med säkert bevarande av giltiga snapshots och app-artifact.
