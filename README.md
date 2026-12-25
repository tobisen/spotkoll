# spotkoll · Solsmart

En fristående svensk energi-PWA för villaägare med solpaneler och batteri. Produktnamnet är **Solsmart** och repositoryt heter **spotkoll**.

**Version 0.1.0 / Milestone 1:** ett fungerande appskal för granskning. Dashboarden använder tydligt märkta, syntetiska demodata. Verkliga elpriser, ekonomiska kalkyler, optimering, solprognoser och energilogg ingår i kommande milestones. Appen styr ingen utrustning.

## Det som finns

- Responsiv dashboard med prisdiagram, tillgänglig pristabell och val av två fasta exempeldygn.
- Navigation till Översikt, Elpriser, Batteri, Solprognos, Historik, Ekonomi, Energilogg och Inställningar. Kommande vyer har tydliga tomlägen.
- Ljust, mörkt och systemtema. Lokalt sparade inställningar för anläggning, ort, SE1–SE4 och öre/kr per kWh.
- Zod-validerad IndexedDB-lagring med synliga fel vid blockerad lagring.
- PWA-manifest, egna SVG-/PNG-ikoner, maskable-ikon, offline-appskal, uppdateringsmeddelande och installationshjälp.
- CI samt GitHub Pages-workflow med explicit aktivering före publicering.

## Kom igång

Använd Node.js 22 (minst 22.22.2) och npm. `.nvmrc` anger den testade versionen 22.23.5. Node 20 som vissa terminaler använder som standard ska inte användas för detta projekt.

```sh
nvm use
npm ci
npm run dev
```

Öppna adressen som Vite skriver ut, normalt `http://localhost:5173/spotkoll/`. Ingen miljöfil, API-nyckel, inloggning eller backend behövs.

## Tester och build

```sh
npm run lint
npm run format:check
npm run typecheck
npm run test:unit
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run check` kör allt ovan utom Playwright. `npm run test:e2e` testar produktionsbuilden med lokal previewserver på port 4173; kör build först. För Linux kan `npx playwright install --with-deps chromium` behövas. Unit/integration använder deterministiska fixtures och fake-indexeddb, aldrig externa API:er. Playwright kör Chromium i desktop- och Pixel 7-vy.

```sh
npm run preview
```

Öppna `http://localhost:4173/spotkoll/` för att prova produktionsbuildens service worker. Den aktiveras inte i vanlig Vite-utveckling. Besök sidan online först, vänta tills offline-cache är klar och prova därefter omladdning offline.

Ändra loggan i `public/icons/logo.svg` och kör `npm run icons` för att återskapa PNG-ikonerna. `npm run format` formaterar källkod och dokumentation.

## GitHub Pages och CI/CD

Vite base, manifest id/start_url/scope och service worker använder **`/spotkoll/`**. Router använder hash, exempelvis `/spotkoll/#/installningar`, för direkta länkar och omladdning på Pages. Alla lokala asset-sökvägar utgår från samma bas.

CI körs på pull requests och push till main och verifierar lint, formatering, typer, unit/integration, build och Playwright. Deployment kör samma kontroller före publicering och använder officiella Pages Actions, begränsade behörigheter och gemensam concurrency.

**Ingen webbplats har publicerats som del av M1.** Workflowt publicerar inte vid en vanlig push om det inte uttryckligen har aktiverats. Efter granskning och godkännande:

1. Pusha den granskade koden till main.
2. Välj Settings → Pages → Source: GitHub Actions i repositoryt.
3. Kör Actions → Deploy GitHub Pages → Run workflow på main och markera `publish`.
4. För automatiska framtida deployer på main: sätt repository-variabeln `PAGES_DEPLOYMENT_ENABLED` till `true`.

Den förväntade adressen efter publicering är `https://tobisen.github.io/spotkoll/`. Faktisk Pages-publicering och GitHub-hostad workflow-körning är ännu inte verifierade. Inga repository-inställningar ändras automatiskt. Schemalagd datahämtning tillkommer i M2; inget cron-workflow som låtsas hämta data finns i M1.

## Teknik och struktur

Vue 3, Composition API, strict TypeScript, Vite, Vue Router, Pinia, Tailwind CSS, Chart.js/vue-chartjs, Lucide (`@lucide/vue`), Dexie, Zod, Vite PWA/Workbox, Vitest, Vue Test Utils, Playwright, ESLint och Prettier.

`lucide-vue-next` är utfasat; dess rekommenderade efterföljare används. TypeScript 6 och Vue Router 4 väljs för verifierad kompatibilitet. Alla exakta beroendeversioner och transitiva paket finns i package-lock.json. Särskilda säkerhetsöverstyrningar av byggverktygens glob/minimatch dokumenteras i DECISIONS.md. Excel-bibliotek väljs och granskas inför M8, inte i appskalet.

```text
src/app/                  Navigation och featurebeskrivningar
src/components/           Layout, gemensamma tomlägen och prisdiagram
src/features/             Dashboard och inställningar
src/composables/          Tema och anslutningsstatus
src/domain/               Enheter och rena statistikfunktioner
src/router/               Hash-routing och sidtitlar
src/services/api/         Provider-interface, ännu ingen liveintegration
src/services/database/    Dexie schema v1
src/stores/               Pinia och validerade inställningar
tests/                    Unit-, integrations- och e2e-tester
docs/                     Arkitektur, beslut, beräkningar och roadmap
```

## Datakällor, integritet och begränsningar

Elpriset just nu, Open-Meteo och Forecast.Solar har undersökts på dokumentationsnivå; läs [datakällor och kvarvarande verifieringar](docs/DATA_SOURCES.md). Ingen liveintegration, verklig historik eller prognos finns i 0.1.0. Demodata är ett sommarexempel från 15–16 juni 2026 och påverkas inte av vald ort eller elområde.

Ingen telemetri, tredjepartsspårning, extern databas eller filuppladdning finns. Personliga inställningar sparas bara på den aktuella enheten och synkroniseras inte. Webbläsarrensning eller lagringsbegränsning kan radera dem. Backup kommer i M8. En publik Pages-app har publik frontendkod och publika statiska data; personliga data får aldrig publiceras där.

Offline kräver ett lyckat första onlinebesök och webbläsarstöd. Service workers är inte schemalagda jobb när appen är stängd. Full WCAG 2.2 AA-granskning och fysisk installation på Android/iOS återstår till release. Använd inte förhandsvisningen som ekonomiskt beslutsunderlag.

## Dokumentation

- [Användarguide](docs/USER_GUIDE.md)
- [Arkitektur](docs/ARCHITECTURE.md)
- [Beräkningar och enheter](docs/CALCULATIONS.md)
- [Datakällor](docs/DATA_SOURCES.md)
- [Beslut, antaganden och risker](docs/DECISIONS.md)
- [Prioriterad roadmap och acceptanskriterier](docs/ROADMAP.md)
- [Skapad GitHub-backlog](docs/BACKLOG.md)
- [Leverans och verifieringsresultat](docs/RELEASE_0.1.0.md)
- [Instruktioner för framtida utveckling](AGENTS.md)

Nästa föreslagna PR: **`feat: add validated spot price provider and local cache`** (M2). Milestone 1 ska granskas innan det arbetet påbörjas.

## Licensstatus

Ingen projektlicens har valts eller lagts till. Att repositoryt är publikt ger inte automatiskt en öppen källkodslicens. Tredjepartsberoenden har egna licenser; Lucide använder ISC och berörda ramverk huvudsakligen MIT. Datakällornas villkor gäller separat. Välj projektlicens före publik release.
