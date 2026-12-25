# Datakällor

Kontrollerat 25 december 2026. **Spotprisintegration är implementerad i 0.2.0.** Väder- och solproviders är fortfarande endast gränser. [Faktiska API- och Pages-observationer](API_VERIFICATION.md) skiljs från deterministiska testfixtures.

## Elpriset just nu

Källa: [officiell API-dokumentation](https://www.elprisetjustnu.se/elpris-api). Endpoint, svarsfält, valuta, momshantering, licensbeskrivning, CORS och historiska exempeldatum är verifierade enligt API_VERIFICATION.md. Browser-CORS fungerade från den faktiska Pages-originen. Inga API-nycklar behövs. Källhänvisning visas som textlänk utan extern spårningsbild.

API:t normaliseras med Zod och semantisk kontroll: korrekt datum/område, ändliga priser, explicit offset, positiv tidslängd, inga överlapp eller motstridiga dubbletter. Tim-/kvartspriser, negativa priser, nollpriser och luckor stöds. Antal intervall per dygn antas inte; hämtade tidsomställningsdygn har 23/25 timmar eller 92/100 kvartar.

Varje försök har åtta sekunders timeout inklusive svarsläsning och högst två återförsök med 300/600 ms väntan vid nätfel, timeout eller 5xx. Ingen automatisk retry på 404, 429, andra 4xx eller ogiltig JSON. Maximal JSON-text är 500 000 tecken, högst 400 intervall. Avbrott stöds. Numeriska rate limits hittades inte i dokumentationen; undvik onödiga anrop och ompröva vid ändrade villkor.

Uppdatering sker vid start, område, återgång och tidigast efter 15 minuter per datum/område medan appen är synlig. Manuella anrop begränsas till minst tio sekunders mellanrum, pågående anrop dedupliceras. Svenskt kalenderdatum används; historiska datum stöds när källan har data. Exakt historikgräns och publiceringstid är inte garantier. En saknad morgondag blir ett tydligt tomläge.

Fallback: direkt API → validerad statisk JSON → tidigare sparad IndexedDB → tomläge. FetchedAt från statisk/cache bevaras. Källa, giltigt datum, uppdateringstid, datatäckning och åldersmärkning visas. Inga demopriser används.

## Open-Meteo

Källor: [villkor](https://open-meteo.com/en/terms), [prognosparametrar](https://open-meteo.com/en/docs).

Gratis-API:t tillåter icke-kommersiellt bruk, bland annat privata appar utan reklam eller abonnemang. Angivna gränser är under 10 000 anrop/dygn, 5 000/timme och 600/minut; IP- och applikationsbegränsning förekommer. Data licensieras CC BY 4.0 och kräver attribution. En framtida kommersialisering måste ompröva provider-valet.

Dokumenterade relevanta parametrar är temperature_2m, cloud_cover, shortwave_radiation, direct_radiation, diffuse_radiation, sunrise och sunset. Utvärdera även global_tilted_irradiance och dess tilt/azimuth-stöd i M7. Kontrollera vilka variabler som finns per vald modell och hur intervallmedelvärden tidsstämplas innan modellen byggs.

**Återstår i M7:** svarsschema, null-värden, tidszon, praktisk CORS, mätperiod för instrålning, modellval och färskhetsgränser. Ingen exakt produktion ska härledas ur enbart molnighet. Svar och beräknad produktion sparas separat och prognoser märks som uppskattningar.

## Forecast.Solar

Källa: [leverantörens hemsida](https://forecast.solar/). Tjänsten använder plats, panelorientering och lutning och erbjuder olika nivåer av upplösning och funktioner. Den separata dokumentationssidan kunde inte läsas i denna genomgång. Hemsidan visade ett drift-/underhållsmeddelande; detta är en observation, ingen garanti om nuvarande eller framtida drift.

Gratisnivåns exakta villkor, licens, attribution, rate limits, CORS och svarskontrakt är **inte verifierade**. Ingen implementation väljs på antaganden. Utvärdera som alternativ i M7 med fixtures innan eventuell användning.

## Schemalagda statiska data

`fetch-energy-data.yml` hämtar idag/imorgon för SE1–SE4 via samma provider och validering som appen. `scripts/fetch-prices.ts` kan köras direkt på låst Node 22 utan ytterligare transpileringsberoenden. Åtta verkliga filer har verifierats lokalt. Automatiska tester använder bara fixtures.

Filer publiceras som `data/prices/YYYY-MM-DD_SE4.json` med schemaVersion, datum, område, källa, fetchedAt och normaliserade intervall. Giltiga filer ersätts atomärt. Ofullständiga nya dygn ersätter inte tidigare fullständiga filer. Vid API-fel återanvänds senast fungerande snapshots; saknas dagens fullständiga priser för något område avbryts ny publicering. Den gamla webbplatsen ligger då kvar.

Dataworkflow återanvänder senast framgångsrikt publicerade `solsmart-app`-artifact från app-deployment, lägger till prisfiler och publicerar hela webbplatsen med Pages Actions. App-deployment gör motsatsen: bygger appen och lägger till senaste `energy-data`. Båda delar concurrency-gruppen `github-pages` och skriver inga källkodscommits. Personliga data ingår aldrig i artifacts.

Första godkända M2-publiceringen måste köras före dataworkflow, eftersom M1-artifact saknar det nya arkivet `solsmart-app`. Därefter körs manuell eller schemalagd datahämtning utan appbygge. App-artifact har 90 dagars retention och data-artifact sju dagar. Prisarkivet begränsas till de senaste sju kalenderdygnen och imorgon. När app-artifact löpt ut behövs en ny app-publicering. Efter lång repo-inaktivitet kan GitHub stänga av cron.

Cron kör 05:17, 11:17, 12:17, 13:17, 16:17 och 20:17 UTC. 11/12 UTC täcker kl. 13 svensk sommar-/vintertid, med ytterligare försök senare. Körningar kan försenas, utebli eller ersätta väntande körningar; schemat är ingen tidsmässig garanti. Direkt browserhämtning och lokal cache fungerar oberoende av cron. Statiska filer är en reservkälla, inte arkiv med garanterad full historik.

M2-workflowt är implementerat men inte körbart på publicerad main förrän M2 granskats och mergats. Den faktiska Pages-kontrollen i API_VERIFICATION.md gäller M1.

## Demodata

0.2.0 visar inga demopriser, solproduktionssiffror eller batterinivåer i dashboarden. M1:s gamla demo-fixture finns kvar för historisk referens men används inte av någon produktionsvy. Testfixtures är deterministiska och anropas bara i tester.

## Elavtal, elnät och energiskatt i M3

Kontrollerade 25 december 2026. De versionshanterade filerna i `src/services/profiles` innehåller giltighetsdatum, källor och verifieringsdatum. Samma information används lokalt och offline.

- [E.ON:s prislistor för hushåll](https://www.eon.se/el/elnat/elnaetsabonnemang-priser) anger Syd, Stockholm och Nord, lägenhet och säkringsabonnemang 16–63 A. Överföring och fasta nätavgifter innehåller 25 % moms. Appen använder tabellerna för oktober–december 2026, när den angivna myndighetsavgiftshöjningen hamnade på fakturan, och för 2027. Tidigare 2026-avgifter har inte kunnat bindas till en komplett daterad lista och behöver kontrolleras mot fakturan.
- [E.ON om effekt](https://www.eon.se/el/elnat/effekt) anger att den planerade utrullningen för 16–63 A pausades 2026. Appens verifierade standardprofiler innehåller den flatprislistan. Individuella och andra nätabonnemang anges manuellt. [Energimarknadsinspektionen om effektavgifter](https://ei.se/konsument/el/elnatsavgiften-och-elnatsreglering/effektavgifter) beskriver regeländringen.
- [Skatteverket om energiskatt på el](https://www.skatteverket.se/elskatt) anger 36,0 öre/kWh före moms för 2026 och 36,2 för 2027. Nedsättningen i angivna kommuner är 9,6 öre/kWh före moms. Kontrollera vilken nivå som gäller på fakturan. Som jämförelse visar E.ON:s standardlista 45,00 respektive 45,25 öre/kWh inklusive moms.
- [E.ON:s elhandelsvillkor från 1 juli 2026](https://www.eon.se/content/dam/eon-se/swe-documents/swe-avtalsvillkor-privatkunder-EL-2026.pdf) beskriver avtalsmodellerna och kostnaderna som kan tillkomma. [E.ON om övergången till kvartspris](https://www.eon.se/el/elpriser/timpris) daterar bytet till 1 oktober 2025. De offentliga elhandelsvillkoren anger inte kundens individuella påslag eller faktiska månadspris.
- [E.ON:s villkor för överskottsproduktion](https://www.eon.se/content/dam/eon-se/swe-documents/swe-avtalsvillkor-privatkunder-overskottsproduktion-el-2025-03-01.pdf) beskriver tidsupplösning och inköpsrelaterade avdrag. [E.ON:s erbjudande om produktionsavtal](https://www.eon.se/el/elavtal/produktionsavtal) har villkorade tillägg som kan ändras. Appen väljer dem aldrig automatiskt.
- [E.ON om nätnytta](https://www.eon.se/el/elnat/salja-el) beskriver anläggningsspecifik ersättning, delvis kopplad till kvartspris. Ange egna belopp eller en tydligt märkt uppskattning. [Skatteverket om mikroproduktion](https://www.skatteverket.se/privat/fastigheterochbostad/inkomsterfranbostad/mikroproduktionavfornybarelprivatbostad.4.12815e4f14a62bc048f41a7.html) är källa för momsregler och att skattereduktionen upphörde 1 januari 2026. Appen gör ingen bedömning av individuell skattskyldighet.

### Anläggningens underlag i M3

Den historiska oktoberprofilen och fakturans volymer bygger på avskrivna uppgifter från E.ON:s oktoberfaktura 2026. De bekräftade utrustningsuppgifterna för Emaldobatteriet och växelriktaren kommer från anläggningsägaren.

Från 1 november 2026 använder installationsprofilen E.ON Syd, 16 A, över 8 000 kWh per år och ordinarie svensk energiskatt. Underlaget kontrollerades 25 december 2026. Överföringsavgiften är 32,30 öre/kWh inklusive moms både i slutet av 2026 och under 2027. Från 1 januari 2027 ändras den fasta nätavgiften från 637,50 till 626,25 kr/månad och energiskatten från 45,00 till 45,25 öre/kWh, inklusive moms. E.ON:s publicerade standardtariff har ingen effektavgift under de inlagda perioderna. Profilerna väljs efter intervallets svenska datum och täcker till och med 31 december 2027. Senare år behöver nya källuppgifter. [E.ON om effektavgift](https://www.eon.se/el/elnat/effekt) · [E.ON:s elnätsprislista](https://www.eon.se/el/elnat/elnaetsabonnemang-priser) · [Skatteverket om energiskatt](https://www.skatteverket.se/elskatt)

Den aktuella profilen fortsätter med E.ON:s kvartsprisavtal. Senast kända individuella påslag är 3 öre/kWh för köp exklusive moms och 2 öre/kWh för försäljning utan moms. Dessa påslag, övriga elhandelskostnader på 5,32 öre/kWh exklusive moms, säljavtalets spotandel och nätnyttan på 13,54 öre/kWh förs vidare som uppskattningar. Eventuella försäljningsavdrag och avgifter sätts till uppskattat noll i väntan på bättre uppgifter. Årsavgiften på 662,40 kr exklusive moms förs vidare som ett uppskattat månadsgenomsnitt. Kampanjrabatten på 55,20 kr/månad exklusive moms har ett bekräftat slutdatum den 30 september 2027. Nya fakturor kan verifiera individuella belopp för senare perioder.

### E.ON:s solcellsoffert

Avskrivna uppgifter från E.ON:s solcellsoffert, giltig till 2 december 2022. Offerten anger 30 svarta JA Solar-paneler på 395 W vardera, totalt 11,85 kWp (avrundat 11,9 kWp i offerten) och 59 m² panelyta på två takytor. Underlaget anger 16 A, betongpannor/tegel, undertak av råspont och Sungrow som ursprunglig växelriktare. Det är okänt om Sungrow fortfarande används. Panelantal per takyta, väderstreck och lutning är okända.

Offertens årsproduktion på 8 464 kWh är en prognos. Det ursprungliga priset inklusive moms är 222 757 kr. Efter 5 000 kr i rabatt blir priset 217 757 kr. Efter grönt avdrag på 31 684 kr är offertens nettoinvestering 186 073 kr. Tillsammans med Emaldo-offertens nettobelopp på 63 969,50 kr blir den samlade offererade nettoinvesteringen 250 042,50 kr. Uppmätt produktion och slutbetalningar har inte verifierats. Endast publicerbara avskrivna uppgifter ingår i källkoden.

### Emaldo Power Core AI 2

Kontrollerat 25 december 2026. Installationsunderlaget identifierar Power Core AI 2 med 15,36 kWh nominell kapacitet och den trefasiga växelriktaren EM-INV-02 på 10,8 kVA. Solarkrafts offert anger 10 års produktgaranti och 10 års installationsgaranti från driftsättning. Driftsättningsdatum och installationsdatum är ännu okända. Priset enligt offerten är 99 370,00 kr exklusive moms och 124 212,50 kr inklusive 24 842,50 kr moms. Efter beräknat grönt avdrag på 60 243,00 kr är nettoinvesteringen 63 969,50 kr enligt offerten. Slutfakturan är ännu inte verifierad.

Emaldos datablad som länkas från både den svenska produktsidan och nedladdningscentret är katalogiserat som version 1.0, 9 juni 2026. Databladet kopplar systemet EM-SYS-WH-02 till växelriktaren EM-INV-02 och batterimodulen EM-BAT-02. Det anger LFP (LiFePO4), 51,2 V nominellt, 5,12–15,36 kWh för 1–3 moduler och laddnings- och urladdningsström på 100–200 A beroende på modulantal. Tre moduler om 5,12 kWh följer av anläggningens nominella kapacitet på 15,36 kWh. Det fysiska modulantalet är inte separat avläst. Växelriktarens maximala och europeiska verkningsgrad är 97 % respektive 96 %. [Emaldos svenska produktsida](https://emaldo.com/sv/home/products/power-core) · [Emaldos nedladdningscenter](https://emaldo.com/downloads) · [Emaldos datablad, sidan 2](https://framerusercontent.com/assets/2Q8kdM4R1mhqKr3nL31dCNcF5sE.pdf#page=2)

Emaldos generella supporttabell för Power Core anger 3,072 kWh per modul och 100/180 A för laddning respektive urladdning. Här styr databladet med de matchande modellbeteckningarna. Den äldre PDF-filen hos H-Energi anger samma 5,12–15,36 kWh och 100–200 A, men sidan är märkt version 1.1 och daterad 12 september 2024 trots att filnamnet anger v1.2. HemSol anger 95 % urladdningsdjup. Det värdet framgår inte av Emaldos matchande datablad och används därför som kalkylantagande. [Emaldos supporttabell](https://help.emaldo.com/hc/en-150/articles/26115081655708--Professional-Installer-Only-Emaldo-Power-Core-Technical-Specifications) · [Äldre Emaldo-datablad hos H-Energi](https://h-energi.dk/wp-content/uploads/2024/10/emaldo_data_sheet_core_AI_v1.2.pdf) · [HemSols produktöversikt](https://hemsol.se/solceller/solcellsbatteri/emaldo/power-core/)

Emaldos datablad anger 70 % kvarvarande användbar energi vid villkorad garanti på 10 år eller 6 000 cykler. I kalkylen används 6 000 cykler och 70 % som referenser. Faktisk livslängd, användbar kapacitet, cykelverkningsgrad och tillgänglig laddnings- och urladdningseffekt för den installerade enheten behöver mätvärden eller ytterligare underlag. Emaldos appguide beskriver hur energilägen och balansering kan reservera batterienergi och växelriktareffekt. Deltagande och aktuell tillgänglighet för den här anläggningen är okända. [Emaldos datablad](https://framerusercontent.com/assets/2Q8kdM4R1mhqKr3nL31dCNcF5sE.pdf#page=2) · [Emaldos appguide](https://help.emaldo.com/hc/en-150/articles/31618741811100-Emaldo-App-User-Guide-v1-0-app-version-3-0-1)

### Uppvärmning

Anläggningsägaren har bekräftat bergvärme för M4. Värmepumpens modell, effekt, verkningsgrad och förbrukning är okända. Simulatorns hushållseffekt och solelöverskott anges manuellt som scenarioantaganden.

### E.ON och mätvärden

Undersökt 25 december 2026. E.ON beskriver ett lokalt HAN-gränssnitt för kompatibel utrustning som kan ge mätvärden var tionde sekund och aktiveras av kunden. Det är en lokal anslutning och kräver lämplig utrustning. Något publicerat och verifierat direkt API för privatkunders historiska mätvärden har inte identifierats i denna undersökning. Ei beskriver rätt till mätvärden och möjligheten att ge en berättigad part tillgång. Behörighet, villkor och tekniskt gränssnitt behöver kontrolleras med E.ON innan en eventuell integration. [E.ON om elmätaren](https://www.eon.se/el/elnat/sa-fungerar-din-smarta-elmatare) · [Ei om tillgång till mätvärden](https://ei.se/bransch/matning-av-el/tillgang-till-matvarden)
