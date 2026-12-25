# Arbeta i spotkoll

Applikationen heter Solsmart. Repository, npm-paket och Pages-bas heter `spotkoll`.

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

## Leverans

Conventional Commits, små självständiga ändringar. Base path, manifest och service worker ska alla fungera under `/spotkoll/`. Hash-routing används för Pages.

M1 och M2 är godkända och driftsverifierade. Aktuell utveckling är M3 på `feat/milestone-3-settings-economics`. Förbered M3 för PR-granskning. M3 får bara mergas eller publiceras efter användarens godkännande. Stanna före M4. Ändra inte synlighet eller kringgå skyddsregler.
