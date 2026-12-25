# Arbeta i spotkoll

Applikationen heter Solsmart. Repository, npm-paket och Pages-bas heter `spotkoll`.

## Produktinriktning

Solsmart är ett personligt verktyg för en villaägares anläggning i Växjö. Från M3 och i alla följande milstolpar prioriteras en enkel översikt och smidiga flöden för den här anläggningen framför stöd för generell konfiguration.

- Samla bekräftade, publicerbara anläggningsstandarder i `src/config/installation.ts`. Utgå från Växjö, SE4 och E.ON för elhandel och elnät. Lägg till individuella avtalsvillkor, batteri, panelgrupper, växelriktare och uppskattad förbrukning först när det finns underlag.
- Behåll redigering i Inställningar. Giltiga lokalt sparade uppgifter har företräde, även uttryckligen tomma fält. Appuppdateringar ska bevara inställningar och priscache.
- Förkonfigurera aktuella köp- och säljvillkor med daterade nät- och skatteprofiler. Märk vidareförda, obekräftade avtalsbelopp som uppskattade och visa vilket fakturaunderlag de bygger på. Bevara verifierade historiska avtalsperioder och fakturaavstämningar.
- Låt användaren läsa in aktuella standardvärden i Inställningar. Visa vad som ersätts och begär bekräftelse. Bevara tidigare avtalsperioder, sparade spotpriser och orelaterade lokala uppgifter.
- Öppna översikten direkt och erbjud guiden frivilligt. Okända värden ska förbli okända. Behåll beräkningsarkitekturen, testtäckningen och Hjälp & guide.
- Källkoden får aldrig innehålla autentiseringsuppgifter, API-nycklar, kundnummer, anläggnings-ID, exakta bostadsadresser eller andra personuppgifter.

## Arkitektur och kod

- Vue 3 Composition API, `<script setup lang="ts">`, strict TypeScript och npm på Node 22.
- Feature-vyer i `src/features`, delade komponenter i `src/components`, appkonfiguration i `src/app`.
- Rena ekonomiska funktioner i `src/domain`; inga Vue-, DOM- eller nätverksberoenden där.
- Externa integrationer bakom provider-interface i `src/services/api`. Validera svar med Zod; använd timeout, begränsade återförsök och tydlig proveniens.
- Pinia för tillstånd. Dexie/IndexedDB för beständig lokal data. Validera lagring och hantera fel utan att blockera appen.
- Namnge kod på engelska, använd svenska i UI och dokumentation. Inga `any`, osäker HTML eller hemligheter.
- Interna enheter: SEK/kWh, kWh, kW och faktisk intervallängd. Europe/Stockholm för presentation. Anta aldrig 24 intervall per dygn.
- Alla demo-, prognos- och simulerade värden måste märkas tydligt. Visa aldrig demodata som nätverksfallback.

## Nya features

Följ `docs/ROADMAP.md`. Implementera små vertikala steg med empty/loading/error states, mobilstöd och tangentbordsstöd. Dokumentera avvikelser i `docs/DECISIONS.md`.

Varje ny funktion från M3 levereras med begriplig hjälptext, relevanta ord i ordlistan och kontextuell hjälp. Uppdatera Hjälp & guide vid varje milestone från M4 till M9.

Ändrade ekonomiska formler kräver domäntester och uppdaterad `docs/CALCULATIONS.md`. Databasändringar kräver ny Dexie-version och migrationstest med befintliga data; radera inte användardata vid uppdatering.

## Verifiering och Definition of Done

Kör `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:unit`, `npm run build` och relevanta `npm run test:e2e`. Tester ska vara deterministiska och inte anropa externa API:er. Prioritera ekonomisk korrekthet, energibalans, lagring och användarflöden framför rent visuella enhetstester.

En feature är klar när kontroller passerar, dokumentationen är uppdaterad, begränsningar redovisas och UI har tillgängliga fel-, tom- och laddningslägen. Rapportera endast verifierade resultat.

### PWA-uppdateringar

Kontrollera ny version när appen startar och när den återgår till förgrunden. En tillgänglig version visas med **En ny version av Solsmart finns tillgänglig.** och **Uppdatera nu**. Ladda om först när den nya service workern har tagit över. Hantera fel på svenska, med en väg att försöka igen utan avinstallation eller datarensning. Visa den aktiva appversionen och uppdateringshjälp i Hjälp & guide.

Ändringar i appskal eller service worker kräver regressionstest mellan två produktionsbyggen på samma origin i Chromium och WebKit. Verifiera att gamla appresurser städas vid aktivering och att inställningar, IndexedDB och sparade priser bevaras. Använd separata resultat för fysiskt installerade appar och automatiserade webbläsare med emulerad mobilprofil. Dokumentera om en fysisk enhet återstår att prova.

## Leverans

Conventional Commits, små självständiga ändringar. Base path, manifest och service worker ska alla fungera under `/spotkoll/`. Hash-routing används för Pages.

M1–M3 är godkända och publicerade. Det kompletterande arbetet med M3:s produktinriktning förbereds för granskning. Ändringar får bara mergas eller publiceras efter användarens godkännande. Stanna före M4. Ändra inte synlighet eller kringgå skyddsregler.
