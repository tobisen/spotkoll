# Solsmart 0.3.0 · Milestone 3

Leverans för granskning på `feat/milestone-3-settings-economics`. Den publicerade versionen är 0.2.0. Se [M2:s verifiering på GitHub Pages](RELEASE_0.2.0.md).

## Leverans

- Lokala inställningar för elhandel, elnät, försäljning, batteri, panelgrupper och hushållets uppskattade förbrukning. Daterade avtalsperioder bevarar äldre villkor. Inställningar och priscache från tidigare versioner ligger kvar efter uppgradering.
- Köp- och säljpris per tillgängligt intervall, med egen moms per kostnadskomponent. Översikt, Elpriser och Ekonomi visar beräknade värden och saknade uppgifter. Kostnadsuppdelningen visar fasta avgifter och effektpris separat.
- Villkorsstyrda E.ON-profiler och energiskatt från verifierade källor, med manuella alternativ för andra företag och avtal. Källa, datum och begränsningar finns i [Datakällor](DATA_SOURCES.md).
- Sju guidesteg med möjlighet att hoppa över, gå tillbaka och fortsätta efter omladdning. Permanent hjälpmeny med offlinehjälp, sökning, ordlista, fiktiva fakturaexempel och tillgängliga förklaringar nära värdena.
- Datumrättningen som upptäcktes vid [M2-verifieringen](RELEASE_0.2.0.md) har ett regressionstest för svensk midnatt. Snabbvalet **Idag** följer dagens datum. Manuellt valda historiska datum ligger kvar.

## Avgränsningar

Standardprofilerna för E.ON:s säkringsabonnemang täcker oktober–december 2026 och 2027. För tidigare 2026-avgifter saknas komplett verifierat tariffunderlag. Kundspecifika priser, nätnytta och villkorade erbjudanden behöver kompletteras med eget underlag. Nätregler som varierar med helg eller säsong lämnas ofullständiga. Årsbeskattning, faktiska effektkostnader och batterisimulering ingår först när underlag och funktioner finns.

[Beräkningsdokumentationen](CALCULATIONS.md) visar exakt hur moms, avtalstyper, perioder och okända värden behandlas. Ingen hårdvaruintegration eller molnsynkronisering finns. Fysisk telefoninstallation och full WCAG 2.2 AA-granskning tillhör den senare releasegranskningen.

## Verifiering

Kontrollerade med Node 22.23.5 och Chromium på desktop och Pixel 7-profil.

| Kontroll                                 | Resultat                                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Lint, formatering och strikt typkontroll | Godkända                                                                                                                              |
| Vitest                                   | 72 godkända unit-/integrationstester i 11 filer                                                                                       |
| Playwright                               | 38 godkända flödestester på desktop och mobil mot produktionsbuild                                                                    |
| Produktionsbuild                         | Godkänd med base path `/spotkoll/` och offline-precache                                                                               |
| npm audit                                | 0 kända sårbarheter vid kontroll 25 december 2026                                                                                     |
| GitHub CI                                | [Körningar för granskningsbranchen](https://github.com/tobisen/spotkoll/actions?query=branch%3Afeat%2Fmilestone-3-settings-economics) |

Automatiska tester använder deterministiska prisdata och anropar inga externa API:er. Domäntester täcker moms, okänt och noll, avgiftsbyten, negativa priser, timmodell, kvart, månadspris, fast pris och daglig tidsavgift. Migrationstest verifierar befintliga inställningar, priser och metadata från Dexie v2. Webbläsartesterna omfattar guideframsteg, offlinehjälp, tangentbord, prislinjer, uppdatering och tidigare användarflöden.

Uppgraderingen provades även på samma lokala origin med den faktiskt publicerade M2-appens filer och den nya M3-builden. I Chromium bytte service workern via **Uppdatera appen**. Den sparade anläggningsinställningen och flera prisintervall fanns kvar efter offline-omladdning. Hjälpen kunde öppnas offline direkt efter bytet.

## Skärmbilder

Skärmbilder från lokal produktionsbuild med återspelade marknadspriser från 25 december 2026 och en fiktiv villa. Elhandels- och säljavtal är exempelvärden och den fiktiva nätnyttan är märkt som uppskattad.

- [Desktop – översikt](screenshots/0.3.0-desktop.png)
- [Mobil – sökbar hjälp](screenshots/0.3.0-mobile.png)
- [Mörkt läge – elpriser](screenshots/0.3.0-dark.png)
