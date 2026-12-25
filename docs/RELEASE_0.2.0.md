# Solsmart 0.2.0 · Milestone 2

Datum: 25 december 2026. Branch: `feat/milestone-2-spot-prices`. **PR #10 är mergad och M2 är publicerad på GitHub Pages.**

## Milestone 1 slutförd

[PR #9](https://github.com/tobisen/spotkoll/pull/9) granskades mot tidigare leverans och mergades normalt efter passerad GitHub CI. Skyddsregler kringgicks inte och repositoryts synlighet ändrades inte. [v0.1.0](https://github.com/tobisen/spotkoll/releases/tag/v0.1.0) är publicerad på [GitHub Pages](https://tobisen.github.io/spotkoll/).

På den faktiska Pages-adressen verifierades HTTP 200, direkta hashlänkar/omladdning, ikoner, manifestets start_url/scope, aktiv service worker och offline-appskal. Ett browser-fetch från Pages-originen till pris-API:t lyckades. Detaljer och körningslänkar finns i [API_VERIFICATION.md](API_VERIFICATION.md).

## Implementerat i M2

- Generellt `SpotPriceProvider`, direkt Elprisetjustnu-provider, statisk provider och ordnad fallback.
- Zod och semantisk validering, normalisering till SEK/kWh och UTC-stämplade intervall med faktisk längd, källnamn och fetchedAt.
- Tim-/kvartspriser, negativa/nollpriser, 23-/25-timmarsdygn, luckor, dubbletter och överlapp. Konflikter avvisas, luckor markeras med täckningsgrad.
- Dexie v2 med transaktionell dygnsersättning, index och källmetadata. Migration från v1 bevarar inställningar. Lokal cache visas före nätverksuppdatering och fungerar offline.
- Åtta sekunders timeout per försök och högst två återförsök vid tillfälliga fel; ingen retry på 404, 429 eller ogiltiga svar. Pågående anrop dedupliceras.
- Automatisk kontroll vid start, områdesbyte, återgång till appen och efter 15 minuter i synlig app. Klocka och ålder kontrolleras var 30:e sekund; browserthrottling kan fördröja uppdateringar. Manuellt uppdateringsflöde med tio sekunders spärr mot täta upprepningar.
- Verkliga dashboardpriser: aktuellt/nästa intervall, min/max, tidsviktat medel, morgondagens medel, negativt intervallantal, billigaste/dyraste sammanhängande timme, skillnaden samt nästa lägre pris. Inga demoenergivärden eller optimerade batteriråd.
- Stegdiagram över faktisk tid med båda dygnen, nuläge, negativa värden, luckor, precisa tooltips och tillgänglig tabell. Färg, pilar, punktformer och text kompletterar varandra. Mörkt/ljust tema och öre/kr stöds.
- Separat elprisvy med datumval, igår/idag/imorgon, SE1–SE4, sortering och perioder om en till fyra timmar. Sökningen integrerar faktiska intervall och går aldrig över dataluckor.
- Datum-, källa-, uppdaterings-, täcknings- och åldersmärkning samt tom-, laddnings-, nätfels-, offline- och saknad-morgondag-lägen. Sparade priser kan aldrig flyttas till ett annat datum/område.
- Schemalagt/manuellt workflow för validerade publika snapshots. Samma provider används i Node 22 utan nya beroenden. Senast fungerande filer bevaras vid fel. App-artifact återanvänds utan appbygge och samma Pages-concurrency skyddar app/data från att skriva över varandra.

## Verifierade datakällor

[Elpriset just nu](https://www.elprisetjustnu.se/elpris-api) är den faktiska spotpriskällan. Dokumentation och verkliga svar verifierade endpoint, fält, enheter och tidsformat; browser-CORS verifierades från den publicerade origin som appen ska använda. Moms/skatt/avgifter ingår inte enligt källdokumentationen. Inga API-nycklar används.

Produktionsskriptet kördes lokalt och hämtade **åtta fullständiga, validerade SE1–SE4-filer för idag/imorgon**. Historiska anrop verifierade både timdata, kvartsdata, negativa priser, vårdygn med 23 timmar/92 kvartar och höstdygn med 100 kvartar. Historik testades för oktober/november 2022 och senare datum. Detta är inte ett löfte om fullständig historik för alla datum. Se [observationstabellen](API_VERIFICATION.md) och [villkor/cache](DATA_SOURCES.md).

## Ändrade och skapade filer

| Område                 | Filer                                                                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domän                  | `src/domain/spot-prices/time.ts`, `analysis.ts`: kalendergränser, täckning, aktuellt/nästa pris, periodintegral och relativa nivåer                                         |
| Integration            | `src/services/api/providers.ts`, `http.ts`, `spotPriceValidation.ts`, `spotPrices.ts`: kontrakt, svarskontroll, timeout/retry och fallback                                  |
| Beständighet/tillstånd | `src/services/database/database.ts`, `spotPriceCache.ts`, `src/stores/spotPrices.ts`, `src/composables/usePriceRefresh.ts`                                                  |
| UI                     | `src/features/dashboard/DashboardView.vue`, fem komponenter/vyer i `src/features/spot-prices`, `src/components/charts/PriceChart.vue`, `src/assets/main.css`                |
| App                    | `src/App.vue`, `src/router/index.ts`, `src/components/layout/AppLayout.vue`, `PwaStatus.vue`, `src/features/settings/SettingsView.vue`, package.json/lock och tsconfig.json |
| Publicering            | `.github/workflows/deploy.yml`, `fetch-energy-data.yml`, `scripts/fetch-prices.ts`, `download-artifact.mjs`, `.gitignore`                                                   |
| Tester                 | Nya fixture-, analys-, provider-, cache-, store- och snapshots-tester, e2e-helper och elpristester; M1:s e2e-flöden bevaras med prisfixtures i stället för demoantaganden   |
| Dokumentation          | README, AGENTS, arkitektur, källor, beräkningar, beslut, användarguide, roadmap, uppföljning av M1, API_VERIFICATION och denna rapport med fyra PNG-bilder                  |

## Test- och buildresultat

Miljö: Node 22.23.5, npm 10.9.9, macOS ARM64, Chromium via Playwright med desktop- och Pixel 7-profil.

| Kontroll                | Resultat                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------- |
| Lint och format:check   | Godkända                                                                                |
| Strict typecheck        | Godkänd                                                                                 |
| Vitest unit/integration | 63 godkända tester i nio filer                                                          |
| Playwright              | 30 godkända flödestester på mobil och desktop mot slutlig produktionsbuild              |
| Produktionsbuild        | Godkänd; separata route-/diagramchunks, ingen 500 kB-varning, 21 Workbox-precacheposter |
| npm audit               | 0 kända sårbarheter vid kontroll 25 december 2026; inga nya beroenden                   |
| Verklig API-hämtning    | Åtta validerade områdes-/dygnsfiler, samt historik/DST och browser-CORS                 |
| GitHub CI för M2        | Godkänd på main (körning 51804654456)                                                   |

Automatiska tester gör inga externa API-anrop. Fixtureklockan är låst så att kontrollen av framtida hämtningstider är oberoende av kördatum. De täcker API-schema, normalisering, tim-/kvartsdata, noll/negativa priser, tidsviktning, sammanhängande perioder inklusive start inne i timintervall, DST, luckor, överlapp, dubbletter, cache, migration, timeout/retry, nätfel, statisk fallback, offline med/utan cache, områdesbyten, enheter, synlighet, uppdatering och gammal data.

Webbläsartesterna hittade ett reaktivitetsfel vid första skapandet av prisdygn. Det är rättat och skyddas av regressionstest. Klocktesterna väntar på slutförd manuell hämtning och nästa ålderskontroll, vilket motsvarar appens verkliga schemaläggning.

## Skärmbilder

Bilderna är från lokal produktionsbuild med **verkliga API-data** den 25 december 2026, standardanläggning och SE4. De är inte skärmbilder av en redan publicerad 0.2.0 och inte personliga anläggningsmätningar.

- [Desktop](screenshots/0.2.0-desktop.png)
- [Mobil](screenshots/0.2.0-mobile.png)
- [Mörkt läge](screenshots/0.2.0-dark.png)
- [Elprisvy](screenshots/0.2.0-elpriser.png)

## Beslut och begränsningar

Providergränser och explicit IndexedDB-cache väljs framför service worker-cache av API-svar så att gammalt nätverkssvar inte får en ny fetchedAt. Diagrammet använder verklig tidsaxel. Relativa nivåer är tidsviktade tredjedelar, inte lönsamhetsgränser. Perioder jämför bara spotpris och är inte batterioptimering. Formler och urval dokumenteras i [CALCULATIONS.md](CALCULATIONS.md).

Data-artifact hålls sju dagar och snapshots begränsas till senaste sju kalenderdygnen plus imorgon. App-artifact hålls 90 dagar; efter utgång krävs ny app-deployment. Första godkända M2-app-publiceringen måste skapa app-artifact innan dataworkflow kan köras. Inga personliga data publiceras, inga automatiska commits görs och inga appresurser tas bort vid datapublicering.

Ingen garanterad historiktäckning, exakt publiceringstid, API-kapacitet eller fysisk PWA-installation påstås verifierad. Full WCAG 2.2 AA-, iOS-/Android- och övriga browsermotorgranskningar återstår enligt releaseplan. Lokal lagring synkas inte och kan raderas. Se driftsverifieringen nedan för datumfelet som upptäcktes efter granskningen.

## Driftsverifiering efter merge

- [PR #10](https://github.com/tobisen/spotkoll/pull/10) mergades till `main` som `2972bb3d11d0e5a0120e25be77b2107ca5aa8ed0` den 25 december 2026. [CI på main](https://github.com/tobisen/spotkoll/actions/runs/51804654456) passerade.
- Den automatiska publiceringen hoppades över. Efter uttryckligt godkännande lyckades [den manuella Pages-publiceringen](https://github.com/tobisen/spotkoll/actions/runs/51805095370) av 0.2.0 från samma commit.
- I Chromium öppnades den publicerade 0.1.0, ort och mörkt tema sparades i en tillfällig profil, och appen uppdaterades via knappen **Uppdatera appen**. Ort och tema fanns kvar efter att 0.2.0 tagit över. Elprisvyn hämtade priser efter uppdateringen.
- Regressionstest med svensk midnatt reproducerade ett fel i den publicerade versionens källkod. **Idag** bytte inte datum när dygnet växlade. Den lokala rättningen följer dagens datum medan ett manuellt valt historiskt datum ligger kvar. Testet passerade på både desktop och mobil. Rättningen ingår i granskningsarbetet efter den publicerade 0.2.0.
- [Fetch public energy data](https://github.com/tobisen/spotkoll/actions/runs/51805430033) kördes manuellt efter app-publiceringen. Åtta publicerade JSON-filer för 25–26 december validerades mot produktionsschemat. Varje dygn hade 96 kvartar och full täckning i SE1–SE4.
- HTML, manifest, service worker och övriga resurser som appskalet refererade till (17 filer) hämtades före och efter datapubliceringen. Bytejämförelsen gav inga skillnader.
- Från den publicerade adressen verifierades direkt API, publicerad prisfil när direktanropet blockerades i webbläsaren samt offline-omladdning med samma dygn i IndexedDB. Reservkällan och cacheläget märktes i prisvyn.
- Den lokala datumrättningen har passerat lint, formatering, typkontroll, 63 unit-/integrationstester, produktionsbuild och 32 Playwright-flöden på desktop och mobil.
