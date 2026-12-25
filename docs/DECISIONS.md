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

## ADR 006 · M2 och faktisk publicering

M1 godkändes i uppdraget för M2. PR #9 mergades efter godkänd GitHub CI utan bypass. Pages 0.1.0 och release är publicerade och verifierade enligt API_VERIFICATION.md. M2 ligger separat på `feat/milestone-2-spot-prices` för granskning; ingen M2-merge eller Pages-publicering görs innan dess.

## ADR 007 · Prisdata och transparens

Ett generellt provider-interface behålls, med direkt provider, statisk provider och sammansatt fallback. Zod räcker inte ensamt: semantisk validering kontrollerar kalenderdygn, område, positiv varaktighet, dubbletter och överlapp. Luckor visas, inte fylls. Snapshot/cache bevarar fetchedAt. Nya API-anrop kringgår HTTP-cache för att inte ge gamla svar en falsk ny hämtningstid.

Dexie v2 har normaliserade intervall och separat dygnsmetadata. Ett dygn byts atomärt. Migration från v1 testas med befintliga inställningar. Request-nycklar är område/datum för att skydda mot svar från tidigare val. Åldersgränsen 15 minuter är en uppdateringsregel, inte en garanti om ändrat marknadspris. Bara faktiska start/slut avgör om ett pris är aktuellt.

Den tidiga webbläsarverifieringen hittade ett reaktivitetsfel: ett nytt dygn returnerades som rått tilldelningsvärde ur en reaktiv map. Hämtningen lyckades men vissa vyer såg inte uppdateringen. Funktionen läser nu tillbaka genom proxyn; regressionstest och webbläsarflöden verifierar första hämtning, datum- och områdesbyten.

## ADR 008 · Diagram och periodberäkning

Ett stegdiagram med linjär tidsaxel används så blandade intervall och tidsomställningar behåller verklig varaktighet. Luckor bryter linjen. Nu-markören ritas om när appklockan tickar. Tooltip/tabell visar datum och UTC-offset för att skilja återkommande hösttimmar. Relativa prisnivåer är tidsviktade tredjedelar, inte ekonomiska råd. Periodsökningen integrerar styckvis konstanta priser vid samtliga relevanta brytpunkter; flera icke överlappande förslag väljs girigt. Dokumenterade formler finns i CALCULATIONS.md.

Vyer laddas i separata chunks för att hålla varje minifierad fil under Vites varningsgräns. Workbox precachar även de lazy laddade vyerna.

## ADR 009 · Statisk datapublicering utan appbygge

Artifacts väljs framför en separat databranch: inga automatiska commits, inga commit-loopar och inga utökade contents-skrivbehörigheter. App-workflow sparar ren app-artifact och lägger till senast fungerande data. Dataworkflow återanvänder app-artifact och lägger till validerad data. Samma concurrency-lås skyddar båda publiceringsvägarna. Ofullständiga nya prisdygn ersätter inte fullständiga snapshots.

Avvägning: app-artifact löper ut efter 90 dagar och data-artifact efter sju dagar. Prisfiler behålls bara för senaste sju kalenderdygnen och imorgon för att begränsa artifact-storleken. Efter app-artifactens utgång behövs ny app-deployment; en utgången data-artifact kan byggas upp från API:t igen. Första M2-deployment måste ske före första dataworkflow. Schemat kan försenas och GitHub kan stänga av cron efter inaktivitet. Pipeline är implementerad och lokalt testad med faktisk provider och fixtures; första GitHub-körning av M2-workflow återstår efter granskning/merge. Ingen framtida funktion beskrivs som redan publicerad.

Node 22:s inbyggda typborttagning kör fetch-prices.ts direkt. Runtime-importer använder explicita .ts-sökvägar och providerklasserna behöver ingen experimentell parameter-property-transformering. Inga nya paket behövde installeras i M2.

## M3 – avtalsperioder och lokal hjälp

- En avtalsperiod grupperar elhandel, elnät och försäljning så att beräkningar använder samma datum. När ett avtal ändras kan användaren kopiera aktuell period och ändra en del. För rörligt månadspris krävs en separat angiven månad. Period utan känt startdatum används från första sparade datum, med uppskattningsmärkning.
- Verifierade nätprofiler för E.ON täcker vanliga säkringsabonnemang upp till 63 A från oktober 2026 och under 2027. Belopp för tidigare datum, individuella villkor och nätnyttoersättning kräver fakturaunderlag. Villkorade erbjudanden aktiveras inte för kunden automatiskt.
- En daglig nätregel med samma klockslag alla dagar kan beräknas. Andra tidsregler gör köppriset ofullständigt. Effektavgiftens pris visas separat från köppriset. M3 behöver varken mätinsamling eller en modell av effekttoppar.
- Årsbaserade skatteförmåner ingår inte i säljpriset. Historisk skattereduktion beskrivs i hjälpen.
- Personliga avtals- och utrustningsuppgifter får en separat versionsmärkt post i Dexie. Den befintliga preferensposten och priscachen behålls. Guideframsteg sparas vid stegnavigering.
- Hjälp & guide är en permanent vy med statiskt innehåll, sökning, ordlista och direktlänkar. Kontextuell hjälp öppnas i en inbyggd dialog som fungerar med pekskärm och tangentbord. Kommande features uppdaterar samma hjälp.

## M3 – installationen i Växjö

- De publicerbara värdena från E.ON:s oktoberfaktura 2026 läggs in som en avslutad avtalsperiod. Rabattens slutdatum sparas separat. Senare individuella perioder kräver eget underlag. En fakturasats för nätnytta kan användas som kvartsschablon i sin månad och märks då som uppskattad.
- Befintliga lokala inställningar läses med tomma standardvärden för nya fält. Hela den sparade posten har företräde framför installationsprofilen. Dexies tabeller och index behåller sin version.
- Köpt och såld el ligger i installationsprofilens historiska underlag. Prognosen för köpt el har en egen serie. Hushållets totala förbrukning lämnas öppen tills även egenanvändningen kan räknas in.
- Power Core AI 2 identifieras via den bekräftade växelriktarmodellen och Emaldos matchande datablad. Tre moduler om 5,12 kWh härleds från nominell kapacitet. Växelriktarens 10,8 kVA sparas som skenbar effekt, skilt från aktiv effekt och batteriets laddnings- och urladdningsgränser i kW.
- Batteriets referenscykler och användbara kapacitet används i en offertkalkyl i M3. Den beräknade investeringskostnaden fyller aldrig i slitagefältet. Kalkylantaganden kan redigeras och saknade fält i äldre sparade inställningar läses som tomma. Solsmarts framtida simuleringar behöver ta hänsyn till huvudsäkring, hushållslast och de reserver som Emaldo kan använda.

## M3 – aktuella avtalsvärden och lokal återställning

- En ny installation har en period från november 2026 utöver oktoberperioden. Den senare perioden använder uppskattade privata avtalsbelopp och daterade, verifierade nät- och skatteprofiler. De publicerade avgifterna används bara inom sina giltighetsperioder. Oktoberavstämningen använder de ursprungliga fakturaraderna.
- Efter uttrycklig bekräftelse införs de aktuella standardvillkoren från dagens datum. Befintliga avtal för tidigare datum och framtida avtalsstarter behålls. Förifyllda batteri-, växelriktar-, garanti- och offertfält ersätts. Aktuell laddningsnivå, slitage, separata verkningsgrader, driftsättningsdatum, paneler, förbrukning, guide, preferenser och priscache bevaras. En uttryckligt sparad post ersätts aldrig av en appuppdatering.
- Solcellssystemets offertuppgifter sparas separat från panelgrupperna. Nya installationer får två lägen för panelgrupper utan antagen geometri. Äldre poster läses med ett tomt systemavsnitt och sina sparade panelgrupper. Vid bekräftad inläsning av standardvärden ersätts systemavsnittet, medan panelgrupperna sparas som tidigare. Det räcker med en kompatibel utökning av det validerade innehållet i Dexies befintliga tabell. M7 kan använda takytornas egna värden när de har fyllts i.
- Underlagets fakturamånad och årsavgiftens månadsbas läses med neutrala standardvärden om fälten saknas i den sparade posten. Samma IndexedDB-tabell och index används som tidigare.

## M4 – manuellt batteriscenario

Simulatorn beräknar en manuellt vald laddning följd av en urladdning över dagens och morgondagens prisintervall. Uppskattat hushållseffektbehov och solelöverskott anges uttryckligen och antas konstanta. Perioder med prisluckor eller överlapp avvisas. Kostnad för använd startenergi och kvarvarande tillförd energi visas för att göra ekonomin bedömbar vid olika slutnivåer. Beräkningsmodellen beskrivs i CALCULATIONS.md.

Scenarioval hålls i vyn under besöket. Den kompatibla utökningen av hushållsinställningar läser äldre uppvärmningsuppgift som okänd och behåller lagrade värden. Nya installationer får bekräftad bergvärme. Befintliga installationer kan läsa in uppvärmningsformen med standardvärdenas bekräftelseflöde. Övriga värmepumpsuppgifter saknar underlag.

M4:s intervallredovisning använder samma energiberäkning för tabell, dygn och scenarionetto. Underlaget behåller absoluta start- och sluttider, separata energi- och prisfält samt märkningen `dataKind: simulated`. Hushållseffekten gäller hela de visade dygnen för att ge en jämförbar referens utan batteri. Ursprungliga inställningar och lagringsschema berörs inte av redovisningen.

För M6 och M8 planeras jämförelse mellan manuella strategier och Emaldo AI på samma tidsintervall, med källhänvisningar och tydlig åtskillnad mellan uppmätt och simulerad energi. Sådan uppföljning behöver verkliga mätserier, strategiidentitet, datatäckning och jämförbara start- och slutnivåer. M4:s beräknade intervall blir underlag för den simulerade sidan. Insamling och import hör till de senare milstolparna.

## M5

Rekommendationen söker ett lönsamt par av kommande prisintervall och verifierar det med M4-simulatorn mot vila med samma slutnivå. Förbrukning uppskattas jämnt över dygnet. Försäljning av nätladdad el är ett separat villkorat alternativ. Ingen automatisk styrning eller solprognos används.

## M6

Mätvärden sparas lokalt som 15- eller 60-minutersintervall med UTC-tider, ursprung och användarvald strategi. En import använder en gemensam intervallängd och rubrikrad. Exakta dubbletter hoppas över och motstridiga överlapp avvisar hela importen. Sommartidens tvetydiga eller ogiltiga lokaltider kräver en explicit tidszon. XLSX och CSV läses lokalt efter förhandsgranskning. Rekommendationer sparas separat som simulerade ögonblicksbilder.

## M8 – Energilogg i historiken

M8 återanvänder historikens befintliga lagring, import och prisberäkning. Fristående export och JSON-backup från den tidigare färdplanen ingår inte i denna beställning. Egenanvänd solel kräver separat registrering eller tillräckligt underlag för beräkning enligt CALCULATIONS.md.
