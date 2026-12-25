# Prioriterad roadmap och acceptanskriterier

M1–M8 är publicerade. M9 förbereder version 1.0 för granskning. Varje ny funktion från M3 kräver begriplig hjälptext, relevanta ord i ordlistan och kontextuell hjälp. M4–M9 kompletterar Hjälp & guide när respektive funktion levereras. Definition of Done finns i AGENTS.md.

Från M3 gäller samtliga milstolpar en villaägares anläggning i Växjö. Översikten är startpunkten. Fokusera på nyttan för den här anläggningen och behåll befintliga inställningar för de uppgifter som behöver ändras. Guiden är frivillig.

Samla bekräftade och publicerbara standardvärden i `src/config/installation.ts`. Växjö, SE4 och E.ON för elhandel och elnät räcker för grundkonfigurationen. Avtalsvillkor, batteri, paneler, växelriktare och förbrukning kompletteras när underlag finns. Lokalt sparade uppgifter har företräde och bevaras vid uppdatering. Källkoden hålls fri från autentiseringsuppgifter, kundidentifierare, bostadsadresser och andra personuppgifter.

| Prioritet | Milestone                                | Leverans och acceptanskriterier                                                                                                                                                                                                                                                                                                                    |
| --------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0        | M1 · 0.1.0 Foundation                    | Vue/TS, responsivt skal, åtta routes, märkt demodashboard, beständigt tema, offline-appskal, ikoner, CI och Pages-konfiguration. Lint, typer, tester och build passerar. Publicerad efter godkännande.                                                                                                                                             |
| P0        | M2 · 0.2.0 Spotpriser                    | Verifierat API och Zod-provider, SE1–SE4, idag/imorgon, IndexedDB-cache, historikfrågor, kvarts-/timintervall, svensk tid, tidsviktad statistik, manuellt uppdateringsflöde och JSON-fallback. Tester: DST, negativa priser, luckor, timeout, 404 för imorgon och offline. Datakälla, täckning och ålder visas. Validerad statisk datapublicering. |
| P0        | M3 · 0.3.0 Inställningar och ekonomi     | Personlig installationskonfiguration, frivillig guide, redigerbara anläggningsuppgifter och daterade tariffer. Köp-/säljpris testas med moms per komponent, negativa priser och separata fasta/effektavgifter.                                                                                                                                     |
| P0        | M4 · 0.4.0 Batterisimulator              | Interaktiv kalkyl och kapacitetsjämförelse, förluster, slitage, break-even och solelens alternativkostnad. Olönsamma scenarier markeras. Inga årsbesparingar utan scenariomärkning.                                                                                                                                                                |
| P0        | M5 · 0.5.0 Rekommenderad batteristrategi | Transparent deterministisk heuristik med dokumenterad referensstrategi och slutnivå. Begränsningar, förbrukning, sol, import/export och energibalans testas. Åtgärder motiveras på svenska. Appen påstår aldrig att den styr batteriet.                                                                                                            |
| P1        | M6 · 0.6.0 Historik                      | Datumfilter, tidsviktad statistik, täckningsgrad, heatmap, profiler, jämförelser och historiska simuleringar. Inga kompletta periodresultat vid luckor utan varning.                                                                                                                                                                               |
| P1        | M7 · 0.7.0 Solprognos                    | Verifierad väderprovider, instrålningsbaserad panelmodell med orientering, lutning, förluster och växelriktartak. Sju dygn och tydlig prognososäkerhet; batterirekommendationer ändras inte i M7.                                                                                                                                                  |
| P1        | M8 · 0.8.0 Energilogg                    | Energilogg och strategijämförelse integreras i historiken med lokal lagring, frivilliga fält och separata simuleringar.                                                                                                                                                                                                                            |
| P1        | M9 · 1.0.0 Solsmart                      | Samlad tillgänglighet, illustrerad hjälp och lokal säkerhetskopiering med validerad återställning.                                                                                                                                                                                                                                                 |

## M3:s leverans och komplettering

M3:s Definition of Done omfattar även versionskontroll vid start och återgång, svensk uppdateringshjälp, aktuell version i Hjälp & guide samt en verifierad övergång mellan produktionsbyggen i Chromium och WebKit. Uppgraderingen ska lämna användarens IndexedDB och prisdata intakta. Resultat för fysisk installation redovisas separat.

M3 levererar prisberäkning, daterade avtalsuppgifter, frivillig installationsguide och sökbar offlinehjälp. [Driftsverifieringen för M2](RELEASE_0.2.0.md) visar resultat från Pages och dataworkflowt. [Leveransrapporten för M3](RELEASE_0.3.0.md) visar den konkreta verifieringen och begränsningarna inför granskning.

Kompletteringen för Växjö omfattar verifierade avtalsuppgifter från oktober 2026, en aktuell profil från november med daterade nätavgifter och tydligt märkta avtalsuppskattningar samt bekräftade utrustningsuppgifter. En ny installation visar beräknade marginalpriser när spotpriser finns. Sparade inställningar har företräde. Förifyllda värden kan hämtas in via Inställningar efter bekräftelse. Oktoberfakturan används som regressionstest med debiterade radbelopp och moms per bolag. [Beräkning och avstämning](CALCULATIONS.md#oktoberfakturan-2026)

## Utanför MVP

Flera anläggningar, molnsynk, Home Assistant, fysisk batteristyrning, elbil/värmepump, push, avancerade effektavgifter och investeringskalkyl är framtida beslut. Inför inte dessa automatiskt.

## Förberedd uppföljning efter M4

M6 och M8 ska kunna använda M4:s simulerade intervall som jämförelseunderlag för manuell strategi och Emaldo AI. Verkliga mätserier behöver behålla egen proveniens, strategiidentitet och datatäckning, med jämförbara start- och slutnivåer. M4 levererar intervall- och dygnspresentation. Excelimport hör fortsatt till M8.

Nästa milstolpe: M10 – integration med Emaldo för automatisk hämtning av batteri- och energidata.
