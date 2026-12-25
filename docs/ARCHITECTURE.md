# Arkitektur

## System

Solsmart är en statisk Vue-PWA i repositoryt `spotkoll`. Ingen backend, inloggning, telemetri, databas i molnet eller betald tjänst används. HTML, JavaScript, ikoner och framtida statiska marknadsdata är publika; personliga data stannar i webbläsaren.

`src/app` innehåller navigation och appkonfiguration. `src/features` innehåller vyer. `src/components` innehåller delad layout och diagram. `src/stores` hanterar tillstånd. `src/services/database` äger Dexie och schemasversioner. `src/domain` äger enheter och framtida rena beräkningar. `src/services/api` definierar utbytbara providers.

Milestone 1 innehåller bara appskal, demodashboard och lokala visningsinställningar. Övriga vyer visar uttryckliga tomlägen och planerad version. Elavtal, batteristyrning och verklig datahämtning ingår inte ännu.

## Dataflöde

Vid start läses validerade visningsinställningar från IndexedDB till Pinia. UI fungerar även om lagring nekas, med synligt fel och tillfälliga inställningar i minnet. Tema följer systemet tills användaren väljer annat. Demopriser är en separat, deterministisk fixture och lagras aldrig som verkliga spotpriser.

Planerat M2-flöde: API → timeout/retry → Zod → provider-domänmodell → Dexie → store → vy. Fallback blir publicerad JSON och därefter lokal cache med käll- och åldersmärkning. Inga påhittade reservpriser.

## PWA

Vite PWA genererar Workbox-service worker och manifest. Appskalet och alla lokala routes precachas för offlinebruk. Uppdatering erbjuds med användarstyrd omladdning; IndexedDB raderas inte. Runtime-cache för spot- och väderdata införs tillsammans med respektive provider så att gamla prognoser inte ges falsk aktualitet.

Manifestets id, start_url och scope samt Vite base är `/spotkoll/`. Router använder hash. Service workers kräver HTTPS eller localhost och kan inte förväntas hämta schemalagda data när appen är stängd.

## Deployment

CI kör lint, formatering, typer, enhetstester, build och Playwright på produktionsbuilden. Deployment återanvänder CI-kontrollerna och officiella Pages Actions; endast main tillåts. Initialt är deployment manuellt aktiverad, så första push inte publicerar en webbplats utan granskning. Se README för aktivering.

Framtida dataworkflow behöver en gemensam publiceringspipeline för att inte skriva över appen med enbart data. Föreslagen lösning: separat databranch utan användardata, validerade snapshots och artifact-återanvändning; designen ska verifieras i M2 innan schemaläggning aktiveras.

## Begränsningar

Lokal data synkas inte mellan enheter och kan raderas av webbläsaren. Installationsdialoger varierar mellan plattformar. Full WCAG-granskning och fysiska Android/iOS-installationstester återstår till release. API-avtal och tariffregler måste verifieras när respektive feature byggs.
