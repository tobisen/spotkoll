# Solsmart 0.3.0 · Milestone 3

M3 är publicerad efter [PR #11](https://github.com/tobisen/spotkoll/pull/11). Kompletteringen för Växjö granskas separat. Se [M2:s verifiering på GitHub Pages](RELEASE_0.2.0.md).

## Leverans

- Lokala inställningar för elhandel, elnät, försäljning, batteri, panelgrupper och hushållets uppskattade förbrukning. Daterade avtalsperioder bevarar äldre villkor. Inställningar och priscache från tidigare versioner ligger kvar efter uppgradering.
- Köp- och säljpris per tillgängligt intervall, med egen moms per kostnadskomponent. Översikt, Elpriser och Ekonomi visar beräknade värden och saknade uppgifter. Kostnadsuppdelningen visar fasta avgifter och effektpris separat.
- Villkorsstyrda E.ON-profiler och energiskatt från verifierade källor, med manuella alternativ för andra företag och avtal. Källa, datum och begränsningar finns i [Datakällor](DATA_SOURCES.md).
- Sju guidesteg med möjlighet att hoppa över, gå tillbaka och fortsätta efter omladdning. Permanent hjälpmeny med offlinehjälp, sökning, ordlista, fiktiva fakturaexempel och tillgängliga förklaringar nära värdena.
- Datumrättningen som upptäcktes vid [M2-verifieringen](RELEASE_0.2.0.md) har ett regressionstest för svensk midnatt. Snabbvalet **Idag** följer dagens datum. Manuellt valda historiska datum ligger kvar.

## Avgränsningar

Standardprofilerna för E.ON:s säkringsabonnemang täcker oktober–december 2026 och 2027. För tidigare 2026-avgifter saknas komplett verifierat tariffunderlag. Kundspecifika priser, nätnytta och villkorade erbjudanden behöver kompletteras med eget underlag. Nätregler som varierar med helg eller säsong lämnas ofullständiga. Årsbeskattning, faktiska effektkostnader och batterisimulering ingår först när underlag och funktioner finns.

[Beräkningsdokumentationen](CALCULATIONS.md) visar exakt hur moms, avtalstyper, perioder och okända värden behandlas. Ingen hårdvaruintegration eller molnsynkronisering finns. Fysisk telefoninstallation och full WCAG 2.2 AA-granskning tillhör den senare releasegranskningen.

## Komplettering för anläggningen i Växjö

Förval för oktober 2026 omfattar E.ON:s elhandel, elnät och ersättning för såld el. Kampanjrabatten har eget slutdatum, och den genomsnittliga nätnyttan hör till fakturans månad. Emaldobatteriets totala kapacitet och växelriktarens modell, skenbara effekt och faser är förifyllda. Giltiga lokalt sparade uppgifter har företräde. Historik för köpt och såld el används inte för att fylla i hushållets förbrukning.

Fakturans debiterade rader ger 2 794,77 kr inklusive moms för köp, 62,62 kr i produktionsersättning och 2 732,15 kr att betala. [Beräkning och avstämning](CALCULATIONS.md#oktoberfakturan-2026)

Power Core AI 2 har verifierade produktuppgifter från databladet för EM-INV-02 och EM-BAT-02. Solarkrafts offert och redigerbara kalkylantaganden ger cirka 0,73 kr/kWh i förenklad investeringskostnad. Marginalkostnad för slitage och driftsättningsdatum lämnas öppna. [Emaldos källor och avvikelser](DATA_SOURCES.md#emaldo-power-core-ai-2)

Den aktuella perioden från 1 november 2026 ger köppris, säljpris och prisskillnad direkt vid en ny installation med tillgängliga spotpriser. Vidareförda belopp märks som uppskattningar. Nätavgift och energiskatt väljs från verifierade profiler och växlar den 1 januari 2027. Profiler för senare år behöver kompletteras separat. För en tidigare installation med lokalt sparade avtal kan standardvillkoren läsas in från dagens datum efter bekräftelse. Prisdata och tidigare avtalsperioder bevaras. [Uppföljande PR #12](https://github.com/tobisen/spotkoll/pull/12)

Slutkompletteringen passerade lint, formatering, typkontroll, produktionsbuild och 82 enhets- och integrationstester. Alla 75 Playwright-tester passerade i Chromium på desktop och Pixel 7-profil samt WebKit på iPhone 13-profil. De täcker bland annat bekräftad återställning och PWA-uppdatering mellan två produktionsbyggen med sparade avtalsuppgifter, preferenser och priser. Beroendekontrollen med `npm audit` rapporterade noll kända sårbarheter.

## Verifiering

Kontrollerade med Node 22.23.5, Chromium på desktop och Pixel 7-profil samt WebKit på iPhone 13-profil.

| Kontroll                                 | Resultat                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| Lint, formatering och strikt typkontroll | Godkända                                                                     |
| Vitest                                   | 72 godkända unit-/integrationstester i 11 filer                              |
| Playwright                               | 66 flödestester mot produktionsbuild i Chromium och WebKit                   |
| Produktionsbuild                         | Godkänd med base path `/spotkoll/` och offline-precache                      |
| npm audit                                | 0 kända sårbarheter vid kontroll 25 december 2026                            |
| GitHub CI                                | [Verifiering för PR #11](https://github.com/tobisen/spotkoll/pull/11/checks) |

Automatiska tester använder deterministiska prisdata och anropar inga externa API:er. Domäntester täcker moms, okänt och noll, avgiftsbyten, negativa priser, timmodell, kvart, månadspris, fast pris och daglig tidsavgift. Migrationstest verifierar befintliga inställningar, priser och metadata från Dexie v2. Webbläsartesterna omfattar guideframsteg, offlinehjälp, tangentbord, prislinjer, uppdatering och tidigare användarflöden.

Uppgraderingen provades också separat på samma lokala origin med den faktiskt publicerade M2-appens filer och den nya M3-builden. I både Chromium och WebKit bytte M2:s service worker via den dåvarande knappen **Uppdatera appen** efter en explicit versionskontroll i testet. Anläggningsinställningen och 96 prisintervall för det sparade dygnet fanns kvar efter offline-omladdning. Hjälpen kunde öppnas offline efter bytet. De nya automatiska testerna provar det uppdaterade start- och förgrundsflödet med knappen **Uppdatera nu**.

## Skärmbilder

Skärmbilder från lokal produktionsbuild med återspelade marknadspriser från 25 december 2026 och en fiktiv villa. Elhandels- och säljavtal är exempelvärden och den fiktiva nätnyttan är märkt som uppskattad.

- [Desktop – översikt](screenshots/0.3.0-desktop.png)
- [Mobil – sökbar hjälp](screenshots/0.3.0-mobile.png)
- [Mörkt läge – elpriser](screenshots/0.3.0-dark.png)

## Tillägg till M3:s Definition of Done – installerade PWA-uppdateringar

- [x] Kontrollera ny version vid start och återgång till förgrunden. Visa meddelandet **En ny version av Solsmart finns tillgänglig.** och knappen **Uppdatera nu**.
- [x] Ladda om den aktuella vyn efter att den nya workern aktiverats. Gamla appresurser städas av Workbox. Andra cachar, IndexedDB, sparade priser, inställningar och guideframsteg bevaras.
- [x] Visa svensk hjälp och en väg tillbaka vid kontroll- eller aktiveringsfel. Visa versionen som faktiskt körs under **Hjälp & guide → Uppdatera Solsmart**.
- [x] Verifiera uppgraderingen automatiskt mot två produktionsbyggen i Chromium och WebKit. Redovisa fysisk installation separat.

### Fynd vid felsökningen

En fysisk mobil rapporterades visa en tom elprisvy efter uppgradering till M2. Webbversionen fungerade och ominstallation återställde den installerade appen. M2 begärde ingen aktiv service worker-kontroll vid återgång till förgrunden. I en lokal återspelning av den publicerade M2-builden gav återgången ingen begäran om den nya `sw.js`. M2:s uppdateringsknapp inväntade inte heller ett kvitto på att en ny worker tog över. Ett öppet appfönster kunde därför ligga kvar på fel appversion.

Den tomma prisvyn på telefonen gick inte att återskapa med telefonens ursprungliga app-, nätverks- och lagringstillstånd. Brister i versionskontroll och aktivering är verifierade. Orsaken till just den tomma prisvyn är fortfarande obekräftad. Pris-JSON ingår inte i service workerns appcache. Prisdata sparas separat i IndexedDB och hämtas via direkt API eller publicerade prisfiler.

Solsmart använder nu service worker-registreringens väntande worker och aktiveringsstatus. Kontroller vid start, återgång och återanslutning frågar efter den aktuella workerfilen. Efter godkänd aktivering avslutas omladdningen på samma adress. Se [MDN om versionskontroll](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/update), [MDN om HTTP-cache vid uppdatering](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/updateViaCache) och [Workbox om cache under installation och aktivering](https://developer.chrome.com/docs/workbox/modules/workbox-precaching).

### Enheter och testmiljöer

- **Fysisk mobil:** användarens observation gäller den tidigare M2-installationen. Ingen fysisk iOS- eller Android-enhet var ansluten för prov av M3. Uppstart, återgång från bakgrunden och offline efter uppdatering behöver därför fortfarande bekräftas i en fysiskt installerad app.
- **Automatiserade webbläsare:** Chromium i desktop- och Pixel 7-profil samt WebKit i iPhone 13-profil. Testservern växlar mellan två produktionsbyggen på samma lokala origin. Regressionstesterna täcker start, återgång till förgrunden, redan nedladdad version, flera öppna appfönster, misslyckad kontroll, utebliven aktivering, nytt försök, cachestädning och sparade uppgifter efter offline-omladdning.

### Manuell checklista för en fysiskt installerad PWA

- Öppna den tidigare Solsmart-versionen via hemskärmens ikon. Spara ett eget avtalsvärde och ett tema och öppna Elpriser så att dagens priser sparas.
- Öppna appen igen när det nya bygget finns på samma origin. Välj **Uppdatera nu**. Kontrollera att samma vy visas efter omladdning, att **Hjälp & guide** visar aktuell version och att **Standardvärden** finns i Inställningar.
- Kontrollera att det egna avtalsvärdet och temat finns kvar. Kontrollera även att sparade spotpriser går att öppna utan internet.
- Öppna översikten på en separat ny installation. Kontrollera spotpris, köppris, säljpris, prisskillnad och märkningen **Uppskattat**. Öppna prisuppdelningen och kontrollera fakturamånad och avgifter.
- Öppna **Inställningar → Batteri** och kontrollera Power Core AI 2, 15,36 kWh nominell kapacitet och den uppskattade användbara kapaciteten på 14,592 kWh.
- Stäng av internet. Öppna **Hjälp & guide** och kontrollera att hjälpavsnitt och ordlista går att läsa.

Checklistan återstår att köra på fysisk mobil.
