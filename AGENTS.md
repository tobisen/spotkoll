# Arbeta i spotkoll

Applikationen heter Solsmart. Repository, npm-paket och Pages-bas heter `spotkoll`.

## Utvecklingseffektivitet och tokenbudget

Solsmart är ett hobbyprojekt för en användare. Prioritera snabb utveckling och låg tokenförbrukning framför professionell produktionskvalitet.

- Välj enklaste fungerande lösning. Acceptera mindre visuella brister och teknisk skuld.
- Testa kritiska beräkningar och centrala funktioner. Minska webbläsartesterna och undvik överlapp.
- Minimera dokumentation, planering och leveransrapporter. Mindre brister blockerar inte leverans.
- Behåll grundläggande byggkontroll och skydd av användardata.
- Läs endast filer som är relevanta för uppgiften.
- Återanvänd befintlig kod och arkitektur.
- Undvik omfattande planering för enkla uppgifter.
- Undvik spekulativa funktioner och abstraktioner.
- Refaktorera inte orelaterad kod.
- Kör riktade tester under utvecklingen och ordinarie CI inför merge.
- Uppdatera endast relevant dokumentation.
- Håll statusrapporter och leveranssammanfattningar korta.
- Undvik upprepade verifieringar av oförändrad funktionalitet.
- Prioritera korrekta ekonomiska beräkningar, datasäkerhet och användbarhet.

Bygg det som efterfrågas, inte mer.

## Produktinriktning

Solsmart är ett personligt verktyg för en villaägares anläggning i Växjö. Från M3 och i alla följande milstolpar prioriteras en enkel översikt och smidiga flöden för den här anläggningen framför stöd för generell konfiguration.

- Samla bekräftade, publicerbara anläggningsstandarder i `src/config/installation.ts`. Utgå från Växjö, SE4 och E.ON för elhandel och elnät. Lägg till individuella avtalsvillkor, batteri, panelgrupper, växelriktare och uppskattad förbrukning först när det finns underlag.
- Behåll redigering i Inställningar. Giltiga lokalt sparade uppgifter har företräde, även uttryckligen tomma fält. Appuppdateringar ska bevara inställningar och priscache.
- Förkonfigurera aktuella köp- och säljvillkor med daterade nät- och skatteprofiler. Märk vidareförda, obekräftade avtalsbelopp som uppskattade och visa vilket fakturaunderlag de bygger på. Bevara verifierade historiska avtalsperioder och fakturaavstämningar.
- Låt användaren läsa in aktuella standardvärden i Inställningar. Visa vad som ersätts och begär bekräftelse. Bevara tidigare avtalsperioder, sparade spotpriser och orelaterade lokala uppgifter.
- Öppna översikten direkt och erbjud guiden frivilligt. Okända värden ska förbli okända. Behåll beräkningsarkitekturen, täckningen av kritiska flöden och Hjälp & guide.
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

Använd riskbaserad testning. Prioritera enhets- och integrationstester för ekonomi, energibalans, batterisimulering, optimering, datavalidering och lagring. Behåll skyddet för kritiska beteenden och samla överlappande tester. Testa observerbart beteende och kör relevanta tester lokalt. Triviala text-, layout- och designändringar behöver inga nya tester. Automatiska tester ska vara deterministiska och använda fixtures för externa API:er.

Ordinarie CI kör lint, formateringskontroll, typkontroll, enhets- och integrationstester, produktionsbuild och två kritiska Playwright-flöden för sparade installationsuppgifter och batterisimulering i Chromium. Den fullständiga testsviten körs manuellt vid större releaser och felsökning. Kör också relevanta tester i WebKit vid ändringar som påverkar PWA, lagring eller webbläsarkompatibilitet. Använd automatisk formatering och cache där det är lämpligt. Kontrollera säkerheten i beroenden framför allt när beroenden ändras.

En feature är klar när kontroller passerar, dokumentationen är uppdaterad, begränsningar redovisas och UI har tillgängliga fel-, tom- och laddningslägen. Rapportera endast verifierade resultat.

## Dokumentation

Uppdatera berörda dokument och håll framtida releaseanteckningar korta i en ändringslogg. Dokumentera viktiga arkitekturbeslut och beräkningsmodeller och behåll källhänvisningar för elavgifter, produktuppgifter och ekonomiska antaganden. Prioritera Hjälp & guide för slutanvändaren och länka till befintlig dokumentation när samma information behövs på flera ställen.

### PWA-uppdateringar

Kontrollera ny version när appen startar och när den återgår till förgrunden. En tillgänglig version visas med **En ny version av Solsmart finns tillgänglig.** och **Uppdatera nu**. Ladda om först när den nya service workern har tagit över. Hantera fel på svenska, med en väg att försöka igen utan avinstallation eller datarensning. Visa den aktiva appversionen och uppdateringshjälp i Hjälp & guide.

Ändringar i appskal eller service worker kräver regressionstest mellan två produktionsbyggen på samma origin i Chromium och WebKit. Verifiera att gamla appresurser städas vid aktivering och att inställningar, IndexedDB och sparade priser bevaras. Använd separata resultat för fysiskt installerade appar och automatiserade webbläsare med emulerad mobilprofil. Dokumentera om en fysisk enhet återstår att prova.

## Leverans

Använd Conventional Commits och samla relaterade ändringar i en PR. Håll granskningen proportionerlig mot risken så att små ändringar kan levereras snabbt. Manuell mobiltestning behövs främst vid större ändringar av PWA eller användargränssnitt. Pages återanvänder den verifierade produktionsbuilden från CI. Base path, manifest och service worker ska alla fungera under `/spotkoll/`. Hash-routing används för Pages.

M1–M3 är godkända och publicerade. Det kompletterande arbetet med M3:s produktinriktning förbereds för granskning. Större funktionella milstolpar kräver godkännande före merge. Under kompletteringen av M3 krävs användarens godkännande före merge och publicering. M4 är publicerad. M5 är publicerad. M6 är publicerad. M6.1 är publicerad. M7 är publicerad. M8 är publicerad. M9 förbereds för granskning. Stanna efter M9. Ändra inte synlighet eller kringgå skyddsregler.
