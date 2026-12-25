# Arkitektur

Solsmart är en statisk Vue-PWA i repositoryt `spotkoll`. Ingen backend, inloggning, telemetri, hårdvaruintegration eller molndatabas används. Personliga inställningar finns bara i webbläsaren. Frontend och publicerade marknadsdata är publika.

## Modulstruktur och prisdata

`src/app` innehåller navigation. `src/features` innehåller dashboard, spotpriser och inställningar. `src/components` innehåller layout och diagram. Domänmodeller och rena funktioner ligger i `src/domain`. API-kontrakt ligger i `src/services/api`, Dexie och cache i `src/services/database` och Pinia-tillstånd i `src/stores`.

Flöde: cache → omedelbar visning → direkt API vid behov → Zod och semantisk validering → normaliserade intervall → reaktivt tillstånd → atomär cacheuppdatering. Om API:t inte fungerar provas publicerad JSON, därefter behålls lokal cache. Saknas data visas ett tydligt tomläge. Ingen demo används som fallback.

Providers implementerar `SpotPriceProvider`, som returnerar intervall i SEK/kWh med explicit start/slut, källa och hämtningstid. API-provider, statisk provider och fallback-komposition är utbytbara. Likvärdiga dubbletter normaliseras bort; motstridiga dubbletter, fel datum/område och överlapp avvisas. Luckor accepteras med täckningsinformation. Cachens och den statiska filens ursprungliga hämtningstid bevaras.

Cache- och requestnyckeln är elområde plus svenskt kalenderdatum. Ett sent svar från ett tidigare elområde påverkar inte den nya vyn. Parallella anrop för samma nyckel dedupliceras. Prisdygn returneras genom Vues reaktiva proxy även vid första skapandet; ett regressionstest skyddar första asynkrona uppdateringen.

## Uppdatering

Appen läser lokala inställningar först och använder därefter rätt elområde. Vid start och områdesbyte laddas idag/imorgon och eventuellt valt historiskt datum. En 30-sekunderstick uppdaterar klockan, aktuell prisperiod och kalenderdatum. Den initierar bara nätverksanrop när föregående försök är minst 15 minuter gammalt och appen är synlig. Återgång till appen kontrollerar åldern direkt. Manuella uppdateringar tillåts med minst tio sekunder mellan försök per dygn/område.

Offline läses cache utan nätanrop. Vid nätverksfel behålls tidigare data med tydlig datummärkning och feltext. Äldre hämtningar märks efter 15 minuter; det betyder att ny kontroll behövs, inte att marknadspriset räknas om. Ett gammalt dygns intervall kan aldrig matcha nu om dess faktiska tidsgränser inte innehåller aktuell tid.

## IndexedDB

Dexie v1 hade `userSettings`. V2 behåller den tabellen och lägger till `spotPrices` med unik id per område/start, compound index `[area+date]` och startTime-index samt `priceDays` för versionsmärkt metadata. Byte av ett helt dygn görs i en transaktion. Läsning och skrivning valideras. Test verifierar att migration från v1 bevarar inställningar. Lagerningsfel blockerar inte visningen av giltiga hämtade priser.

## PWA och routing

Vite PWA genererar Workbox och manifest med `/spotkoll/` som id/start_url/scope. Hash-routing fungerar utan server-rewrites. Dashboard, elpriser och inställningar är separata lazy chunks; samtliga JS/CSS-resurser precachas för offline-routing. Klienten registrerar samma `/spotkoll/sw.js` med `updateViaCache: 'none'` och begär versionskontroll vid start, återgång till förgrunden och återanslutning. Den läser den väntande workern direkt från registreringen. **Uppdatera nu** skickar Workbox-meddelandet `SKIP_WAITING`. Klienten väntar på att workern blir aktiv eller tar över innan den laddar om. Andra öppna appfönster kan ladda om när användaren är redo. Misslyckad kontroll eller aktivering får ett felmeddelande och kan försökas igen.

Workbox byter appskal och städar föråldrade appresurser efter aktivering. Ingen bred rensning av Cache Storage eller IndexedDB sker. Om en öppen äldre vy försöker läsa en resurs som saknas kan användaren uppdatera eller ladda om. Versionsnumret i hjälpen hör till det faktiskt körda bygget.

Pris-JSON precachas inte av service worker. Explicit network-first med källmärkt IndexedDB-cache används i applikationslagret. Detta förhindrar att ett service worker-cachat API-svar får en ny, falskt aktuell fetchedAt. Service workers är inte schemalagda jobb när appen är stängd.

## Publicering och datatrafik

CI verifierar lint, formatering, typer, unit/integration, build och Playwright på produktionsbuild. Pages-workflow bygger först efter kontroller och explicit publiceringsaktivering. Det sparar en ren `solsmart-app`-artifact, lägger till senaste validerade `energy-data` och publicerar med officiella Pages Actions.

Dataworkflow återanvänder senast publicerade app-artifact, hämtar och validerar SE1–SE4 för idag/imorgon och lägger bara till `data/prices`. Inga appfiler tas bort. Senast fungerande prisfiler återanvänds vid API-fel. Om dagens fyra områden inte finns som fullständiga giltiga snapshots avbryts publicering; befintlig Pages-site lämnas orörd. Ingen källkodscommit görs, alltså ingen commit-loop. Samma concurrency-grupp som app-deploy serialiserar publiceringarna.

Första M2-publiceringen måste skapa app-artifact innan dataworkflow kan köras. App-artifact lagras 90 dagar och data-artifact sju dagar; när app-artifact löper ut krävs ny app-publicering. En utgången data-artifact kan byggas upp av nästa lyckade hämtning. Schemaläggning är en best effort-tjänst, inte en exakt klocka. Se DATA_SOURCES.md.

## Begränsningar

Lokal data synkas inte och kan raderas. Browser-CORS och API-villkor är verifierade enligt API_VERIFICATION.md men kan förändras. Fysisk PWA-installation och full WCAG-granskning återstår. Batterisimulering, solprognos och energilogg tillhör senare milestones.

## Avtal, ekonomi och hjälp i M3

- Dexie v3 lägger till `homeSettings`, en separat post med egen schemaversion. Den innehåller avtalsperioder, batteri, panelgrupper, uppskattad förbrukning och guideframsteg. Befintliga tabeller och inställningar migreras automatiskt. Zod validerar vid inläsning och före beständig skrivning. Pinia håller den aktuella inställningen och ordnar skrivningar inom sessionen.
- Avtalsperioder innehåller tre självständiga grupper för elhandel, elnät och försäljning. När en av grupperna ändras kopieras den gällande perioden så övriga villkor kan tas med. Val av period görs i svensk kalendertid. Manuella uppgifter finns alltid skilda från leverantörskatalogen.
- Publicerade profiler är statiska JSON-filer, validerade i `src/services/profiles` och inbyggda med appen. Domänmotorn får intervall, avtal och profiler som argument. Den gör inga nätverksanrop och kan testas direkt.
- Diagram, tabell, perioder och Ekonomi använder samma domänberäkning. Underlag som saknas ger en synlig lucka. Tidsseriens befintliga källa, hämtningstid och täckning visas nära diagrammet.
- Hjälptexter, ordlista och kontextuella förklaringar ligger i appens JavaScript. PWA:n precachar båda vyer och hjälptexter för offlineanvändning. Intilliggande hjälpknappar använder webbläsarens dialog med fokus och Escape.
