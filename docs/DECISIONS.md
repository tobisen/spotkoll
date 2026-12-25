# Beslut, antaganden och risker

## ADR 001 · Leveransomfång

Första sessionen levererar endast M1, version 0.1.0. Övriga funktioner blir ärliga tomlägen. Ingen riktig prisintegration, rekommenderad laddning, batterikalkyl eller import byggs i förtid. Specifikationen kräver granskning innan M2.

## ADR 002 · Namn och routing

Repositoryt heter **spotkoll** enligt användarens korrigering, npm-paketet likaså. Produktnamnet Solsmart behålls från specifikationen. GitHub Pages får `/spotkoll/`, med hash-routing så att direkta länkar och omladdning fungerar utan serverspecifika rewrite-regler. Förväntad adress efter godkänd publicering är `https://tobisen.github.io/spotkoll/`.

## ADR 003 · Lagring

Dexie schema v1 innehåller bara userSettings. Skapa övriga tabeller först när domänmodellerna är klara; spekulativa tomma tabeller skulle låsa modellen för tidigt. Zod validerar det sparade objektet. Fel ger standardvärden och varning; korrupta/framtida data raderas inte under läsning. Inga localStorage-dubbletter behövs. Databasen rensas inte av service worker-uppdateringar.

## ADR 004 · Beroenden och ikoner

Node 22 krävs enligt uppdraget; den tillgängliga 22.23.5 används i .nvmrc och CI. Strict TypeScript 6 används eftersom lintverktygens peer-kontrakt ännu inte stödjer TypeScript 7. Vue Router 4 väljs som stabil, fristående router utan nya datalagerberoenden. Tailwind 4 används via Vite; delade CSS-variabler håller tema och komponentytor konsekventa.

`lucide-vue-next` är utfasat på npm och hänvisar till **@lucide/vue**, som används i stället. Ikonfamiljen är fortfarande Lucide. ESLint 10 används då 9 anges som ej underhållen. Exakta installerade versioner låses i package-lock.json. Inga onödiga Excel-beroenden läggs till före M8; välj då aktivt underhållna läs-/skrivbibliotek efter licens-, release- och sårbarhetskontroll. Använd inte en övergiven npm-version av SheetJS av bekvämlighet.

SVG-loggan är egen, med grönt sol-/blixtmotiv. PNG-ikoner genereras reproducerbart med Sharp i `scripts/generate-icons.mjs`. Maskable-varianten har extra bakgrund och säker marginal.

Initial npm audit hittade sårbarheter i bygg-/testverktygens transitiva glob och minimatch. Scoped overrides i package.json uppgraderar glob till 15.0.12 för Workbox och js-beautify, samt minimatch till 11.0.23 för editorconfig. Detta går utanför leverantörernas ursprungliga majorintervall och ska omprövas när leverantörerna uppdaterat sina beroenden. Produktionsbuild, Workbox-precache, Vue Test Utils och offlinetest verifierar de använda kodvägarna. Ingen global överstyrning av äldre konsumenter görs. Slutlig audit rapporteras i leveransrapporten.

## ADR 005 · PWA och publicering

Workbox genereras av Vite PWA med prompt för uppdatering. Inga schemalagda bakgrundsjobb förutsätts. Ingen runtime-cache för externa svar aktiveras förrän färskhetsregler och provider finns. Allt appskal precachas; alla routes finns i samma bundle i M1.

Deploy-workflow är skyddat bakom manuell publish-input eller explicit repository-variabel. Det förbereds lokalt, men ingen Pages-inställning ändras och inget publiceras under sessionen. En push till main kör CI. Första godkända manuella publiceringen kan följas av automatisk publicering genom PAGES_DEPLOYMENT_ENABLED=true. Schemalagda data tillkommer i M2, efter verifiering av hur app- och datapublicering samverkar.

## Tekniska risker

| Risk                                 | Hantering / verifiering                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API-kontrakt och CORS                | Dokumentation läst; praktisk kontrakts- och originverifiering återstår i M2/M7. Ingen integration påstås fungera.                                        |
| Kvartspriser, DST och luckor         | Start/end med offset, faktisk tid, tidsviktning; tester för 23/25 timmar. Provider-validering och full täckningsanalys i M2.                             |
| Ekonomiska fel                       | Rena funktioner, testade enheter/moms och tidsversionerade tariffer innan verkliga kalkyler. Ingen skattereduktion eller skattesats används automatiskt. |
| Negativa priser och batterifysik     | Energibalans, reserv, terminalnivå och effektgränser måste testas innan M5 levereras.                                                                    |
| Lagring kan försvinna                | Synlig information om lokal lagring; backup planeras till M8. Använd inte M1 för kritisk energiregistrering.                                             |
| Tillgänglighet och PWA-stöd varierar | Semantik, native dialog, skip-länk, tabellalternativ och reduced motion. Automatiska tester ersätter inte full WCAG- eller mobilgranskning.              |
| Gratis väder-API har villkor         | Icke-kommersiellt bruk och attribution verifieras inför M7; kommersialisering kräver nytt beslut.                                                        |
| Data-deploy kan skriva över appen    | Designa gemensam artifact/publiceringspipeline i M2. Ingen schemalagd stub som påstår att den hämtar data.                                               |
| Excel-filer är opålitliga indata     | M8: storleksgränser, lokal parsing, Zod, kolumnmappning, dubblettkontroll och skydd mot formula injection.                                               |

Se även DATA_SOURCES.md och ROADMAP.md för återstående verifieringar. Verifieringsresultat dokumenteras i docs/RELEASE_0.1.0.md.
