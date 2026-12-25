# spotkoll · Solsmart

En fristående svensk energi-PWA för villaägare med solpaneler och batteri. Produktnamnet är **Solsmart**, repositoryt heter **spotkoll** och Pages-bas är **`/spotkoll/`**.

**0.2.0 / Milestone 2 är förberedd för granskning på en separat branch.** [Publicerad app](https://tobisen.github.io/spotkoll/) kör den godkända [version 0.1.0](https://github.com/tobisen/spotkoll/releases/tag/v0.1.0). M2 ska inte mergas eller publiceras före granskning.

## Funktioner i 0.2.0

- Verkliga spotpriser från Elpriset just nu för SE1–SE4, idag, imorgon, igår och valfria historiska datum när källan har data.
- Dashboard med aktuellt/nästa pris, tidsviktat medel, min/max, morgondagens medel, negativa intervall, billigaste/dyraste sammanhängande timme och nästa lägre pris.
- Interaktivt diagram med tim-/kvartsintervall över faktisk tid, negativa priser, tydlig luckhantering, nuläge, exakta tooltips och tabellalternativ.
- Elprisvy med datumval, sortering och billigaste/dyraste perioder om en till fyra faktiska timmar.
- IndexedDB-cache, metadata, offline, timeout, begränsade återförsök, tydliga tom-/fel-/laddningslägen och ålders-/täckningsmärkning.
- Uppdatering vid start, områdesbyte, återgång och efter 15 minuter i synlig app, samt manuell uppdatering.
- Responsiv layout, svenska, öre/kr per kWh, system-/ljust-/mörkt tema och lokala inställningar.
- PWA med offline-appskal, ikoner, uppdateringsprompt och installationshjälp. Ingen backend, inloggning, spårning eller hårdvarustyrning.

Priserna är **spotpriser utan moms, skatt eller avtalstillägg**. Prisbaserade periodförslag är inte optimerade batteristrategier. Batteri, solprognos, faktisk köp-/säljpriskalkyl och energilogg kommer i senare milestones. Dashboarden visar inga demoenergivärden i M2.

## Lokal utveckling

Node 22 krävs, minst 22.22.2. Testad version finns i `.nvmrc`. Inga hemligheter, API-nycklar eller miljöfiler behövs.

```sh
nvm use
npm ci
npm run dev
```

Öppna normalt `http://localhost:5173/spotkoll/`.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

`check` kör lint, formatering, strict typecheck, unit/integration och build. Playwright testar sedan produktionsbuilden på desktop och Pixel 7-profil. På Linux: `npx playwright install --with-deps chromium`. Automatiska tester använder deterministiska fixtures och inga verkliga API-anrop.

```sh
npm run preview
```

Öppna `http://localhost:4173/spotkoll/` för att testa service worker/offline. Service worker är avstängd i vanlig Vite-utveckling. Besök online först. `npm run format` formaterar, `npm run icons` genererar PNG från den egna SVG-loggan.

## Data och publicering

[API-verifieringen](docs/API_VERIFICATION.md) dokumenterar verkliga svar, browser-CORS från Pages, historik och DST. [Datakällor](docs/DATA_SOURCES.md) beskriver kontrakt, villkor, cache och begränsningar. Fallback är direkt API → publicerad prisfil → lokal cache → tomläge. Gamla filer får aldrig en ny falsk hämtningstid.

Kör hämtningsskriptet manuellt mot en temporär katalog:

```sh
node scripts/fetch-prices.ts /tmp/spotkoll-prices
```

Det hämtar och validerar åtta publika prisfiler. Det publicerar ingenting på egen hand och tar inga personliga data som indata.

CI körs på PR och main. Pages-workflow kräver att kontroller passerar och att publicering aktiveras med manuell `publish=true` eller repository-variabeln `PAGES_DEPLOYMENT_ENABLED=true`. Hash-routing ger direkta länkar som `/spotkoll/#/elpriser` utan server-rewrites. Manifest, ikoner och worker har samma bas.

Efter godkänd M2-granskning:

1. Merga M2 till main enligt skyddsregler.
2. Kör Deploy GitHub Pages på main med `publish=true` för att skapa och publicera app-artifact `solsmart-app`.
3. Kör Fetch public energy data manuellt en gång. Därefter kör cron vid angivna UTC-tider.

Dataworkflow återanvänder app-artifact och lägger till validerade snapshots utan nytt appbygge. Ordinarie app-deploy återanvänder senaste snapshots. Båda delar en publiceringslåsning. Fel bevarar den senast publicerade siten. Ingen automatisk commit görs. App-artifact lagras 90 dagar och data-artifact sju dagar; när app-artifact löper ut krävs en ny app-publicering. En utgången data-artifact kan byggas upp av nästa lyckade hämtning. Inga personliga inställningar eller loggar publiceras. Exakt schemalagd exekvering garanteras inte.

**Faktiskt verifierat på Pages gäller 0.1.0.** M2:s nya schemalagda datapublicering behöver sin första GitHub-körning efter granskning/merge; den beskrivs inte som redan driftsatt.

## Arkitektur och kvalitet

Vue 3, Composition API, strict TypeScript, Vite, Vue Router, Pinia, Tailwind, Chart.js/vue-chartjs, Lucide, Dexie, Zod, Vite PWA/Workbox, Vitest, Vue Test Utils, Playwright, ESLint och Prettier. Exakta versioner är låsta. Inga nya beroenden krävs för M2.

Domänfunktioner i `src/domain`, providers i `src/services/api`, transaktionell cache i `src/services/database`, tillstånd i `src/stores` och vyer i `src/features`. Dexie v2 migrerar v1:s inställningar utan dataförlust. Se [arkitektur](docs/ARCHITECTURE.md) och [beslut](docs/DECISIONS.md), inklusive tidigare granskade säkerhetsöverstyrningar av byggverktygens glob/minimatch.

- [Leveransrapport 0.2.0 och skärmbilder](docs/RELEASE_0.2.0.md)
- [Användarguide](docs/USER_GUIDE.md)
- [Beräkningar och prisnivåer](docs/CALCULATIONS.md)
- [Roadmap och acceptanskriterier](docs/ROADMAP.md)
- [GitHub-backlog](docs/BACKLOG.md)
- [AGENTS.md](AGENTS.md)

Nästa föreslagna PR efter granskning: **`feat: add tariff settings and marginal electricity prices`** (M3).

## Integritet och begränsningar

Inställningar och hämtade priser sparas bara i den aktuella webbläsaren. De synkas inte mellan enheter och kan raderas när webbläsardata rensas. Backup kommer i M8. Publik frontend och marknadsdata är tillgängliga för alla; personlig data ska aldrig följa med till repository/artifacts.

Ingen API-tillgänglighet eller fullständig historik garanteras. Ingen fysisk PWA-installation eller full WCAG 2.2 AA-granskning påstås verifierad. Offline kräver ett lyckat första onlinebesök och sparade data för önskat datum/område.

## Licensstatus

Ingen projektlicens har valts. Publikt repository innebär inte automatiskt en öppen källkodslicens. Tredjepartsberoenden och datakällor har egna villkor; välj projektlicens före 1.0-release.
