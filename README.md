# spotkoll · Solsmart

En personlig energi-PWA för en villaägares anläggning med solpaneler och batteri i Växjö. Produktnamnet är **Solsmart**, repositoryt heter **spotkoll** och Pages-bas är **`/spotkoll/`**.

[Den publicerade appen](https://tobisen.github.io/spotkoll/) kör **0.3.0 / Milestone 3**. [M2:s driftsverifiering](docs/RELEASE_0.2.0.md) dokumenterar uppgraderingen, riktiga prisfiler och offline.

M4 / 0.4.0 förbereds för granskning med manuell batterisimulator, energibalans och jämförelse mellan egen användning och försäljning.

## Funktioner i 0.3.0

- Spotpris från Elpriset just nu för SE1–SE4, idag, imorgon och historiska datum med tillgängliga priser. Diagram, pristabell, tidsviktad statistik, sammanhängande perioder och källmärkt offline-cache.
- Beräknade köp- och säljpriser i översikt och elprisvy, med valbara prislinjer, kostnadsuppdelning och periodjämförelser där avtalsuppgifterna räcker.
- Lokala inställningar för elhandel, elnät, överskottsförsäljning, hushållets uppskattade förbrukning, batteri och panelgrupper. Daterade avtalsuppgifter, moms per post, profiler från officiella källor och manuella åsidosättningar.
- Frivillig installationsguide i sju steg med lokalt sparade framsteg. **Hjälp & guide** har sökning, ordlista, fakturaexempel och kontextuell hjälp. Hjälpen fungerar offline efter första onlinebesöket.
- Svenska, prisenhet i öre eller kr per kWh, ljust och mörkt tema, responsivt gränssnitt och installerbart appskal.

Installationsstandarderna ligger i `src/config/installation.ts`. Giltiga lokalt sparade uppgifter har företräde. Obekräftade avtals- och utrustningsuppgifter lämnas tomma.

Beräknade värden beskriver en ytterligare köpt eller såld kWh. Fasta avgifter, effekttariffer och batteriscenarier hanteras separat. Läs mer i [användarguiden](docs/USER_GUIDE.md).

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
npx playwright install chromium webkit
npm run test:e2e:full
```

`check` kör lint, formatering, strict typecheck, unit/integration och build. `npm run test:e2e` kör Chromium på desktop och `npm run test:e2e:critical` kör samma urval som ordinarie CI. Den fullständiga sviten lägger till Pixel 7-profil i Chromium och iPhone 13-profil i WebKit. Den kan även köras med **Run workflow** i GitHub Actions under **CI**. På Linux används `npx playwright install --with-deps chromium webkit` för den fullständiga sviten. Automatiska tester använder deterministiska fixtures och inga verkliga API-anrop.

```sh
npm run preview
```

Öppna `http://localhost:4173/spotkoll/` för att testa service worker/offline. Service worker är avstängd i vanlig Vite-utveckling. Besök online först. Testerna för PWA-uppdateringar växlar mellan två produktionsbyggen på samma lokala origin. `npm run format` formaterar, `npm run icons` genererar PNG från den egna SVG-loggan.

## Data och publicering

[API-verifieringen](docs/API_VERIFICATION.md) dokumenterar verkliga svar, browser-CORS från Pages, historik och DST. [Datakällor](docs/DATA_SOURCES.md) beskriver kontrakt, villkor, cache och begränsningar. Fallback är direkt API → publicerad prisfil → lokal cache → tomläge. Gamla filer får aldrig en ny falsk hämtningstid.

Kör hämtningsskriptet manuellt mot en temporär katalog:

```sh
node scripts/fetch-prices.ts /tmp/spotkoll-prices
```

Det hämtar och validerar åtta publika prisfiler. Det publicerar ingenting på egen hand och tar inga personliga data som indata.

CI körs på PR och main. Pages använder produktionsbygget från en godkänd CI-körning för aktuell `main`. Publicering aktiveras med manuell `publish=true` eller repository-variabeln `PAGES_DEPLOYMENT_ENABLED=true`. CI-bygget för `main` sparas i 30 dagar och kan förnyas genom att köra om CI-körningen för pushen. Hash-routing ger direkta länkar som `/spotkoll/#/elpriser` utan server-rewrites. Manifest, ikoner och worker har samma bas.

Det verifierade dataworkflowt återanvänder app-artifact och lägger till validerade snapshots för idag och imorgon. App-artifact lagras i 90 dagar och data-artifact i sju dagar. Efter att en app-artifact löpt ut behövs en ny godkänd app-publicering. Inga personliga inställningar följer med.

## Arkitektur och kvalitet

Vue 3, Composition API, strict TypeScript, Vite, Vue Router, Pinia, Tailwind, Chart.js/vue-chartjs, Lucide, Dexie, Zod, Vite PWA/Workbox, Vitest, Vue Test Utils, Playwright, ESLint och Prettier. Exakta versioner är låsta. M3 använder befintliga beroenden.

Domänfunktioner i `src/domain`, providers i `src/services/api`, transaktionell cache i `src/services/database`, tillstånd i `src/stores` och vyer i `src/features`. Dexie v3 lägger till avtals- och utrustningsdata samtidigt som tidigare inställningar och priscache bevaras. Se [arkitektur](docs/ARCHITECTURE.md) och [beslut](docs/DECISIONS.md), inklusive tidigare granskade säkerhetsöverstyrningar av byggverktygens glob/minimatch.

- [Leveransrapport 0.3.0 och skärmbilder](docs/RELEASE_0.3.0.md)
- [Driftsverifiering 0.2.0](docs/RELEASE_0.2.0.md)
- [Användarguide](docs/USER_GUIDE.md)
- [Beräkningar och prisnivåer](docs/CALCULATIONS.md)
- [Roadmap och acceptanskriterier](docs/ROADMAP.md)
- [GitHub-backlog](docs/BACKLOG.md)
- [AGENTS.md](AGENTS.md)

## Integritet och begränsningar

Inställningar och hämtade priser sparas bara i den aktuella webbläsaren. De synkas inte mellan enheter och kan raderas när webbläsardata rensas. Backup kommer i M8. Publik frontend och marknadsdata är tillgängliga för alla; personlig data ska aldrig följa med till repository/artifacts.

Ingen API-tillgänglighet eller fullständig historik garanteras. Ingen fysisk PWA-installation eller full WCAG 2.2 AA-granskning påstås verifierad. Offline kräver ett lyckat första onlinebesök och sparade data för önskat datum/område.

## Licensstatus

Ingen projektlicens har valts. Publikt repository innebär inte automatiskt en öppen källkodslicens. Tredjepartsberoenden och datakällor har egna villkor; välj projektlicens före 1.0-release.
