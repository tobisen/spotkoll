# Datakällor

Dokumentationskontroll: 25 december 2026. **Inga verkliga providers är implementerade i 0.1.0.** Appen gör inga pris- eller väderanrop. Kontrollera villkoren på nytt innan integration. Provider-gränser finns i `src/services/api/providers.ts`.

## Elpriset just nu

Källa: [officiell API-dokumentation](https://www.elprisetjustnu.se/elpris-api).

Dokumentationen beskriver ett öppet, gratis JSON-API och ber om källhänvisning vid offentlig användning. Vi planerar textlänk utan extern spårningsbild. API:t anger pris per kWh utan moms, skatter eller avtalstillägg. Svaren har SEK_per_kWh, EUR_per_kWh, EXR samt ISO 8601-tider med offset. SE1–SE4 stöds. Kvartspriser ersätter timpriser från 1 oktober 2025; tidigare data är timbaserade. Morgondagens data kommer tidigast kl. 13. Dokumentationen anger historik från 1 november 2022, men täckningen behöver provas mot historiska datum.

Endpoint-format: `https://www.elprisetjustnu.se/api/v1/prices/YYYY/MM-DD_SE4.json`.

**Återstår i M2:** praktisk CORS-kontroll från appens origin, riktiga svar, exakta gränsdatum för historik, DST-dygn, intervalluckor, HTTP-status för ej publicerade morgondagspriser och eventuella rate limits. Dokumentationen utlovar inget SLA. Anta aldrig exakt 24 timmar eller 96 kvartar; använd start/end och tidsviktning.

Plan: Zod-validering, avbrytbar hämtning med timeout och högst två återförsök vid tillfälliga fel; ingen retry-loop på 404. Återanvänd cache och kontrollera bara när appen är aktiv, vid återgång och manuellt. Konfigurerbar standard 15 minuter. Morgondagens saknade priser visas som saknade, aldrig uppskattade verkliga priser.

Fallbackordning: direkt API → publicerad validerad JSON → lokal IndexedDB → tydligt tomläge. Alltid källnamn, fetchedAt, datadatum, datatäckning och åldersmärkning.

## Open-Meteo

Källor: [villkor](https://open-meteo.com/en/terms), [prognosparametrar](https://open-meteo.com/en/docs).

Gratis-API:t tillåter icke-kommersiellt bruk, bland annat privata appar utan reklam eller abonnemang. Angivna gränser är under 10 000 anrop/dygn, 5 000/timme och 600/minut; IP- och applikationsbegränsning förekommer. Data licensieras CC BY 4.0 och kräver attribution. En framtida kommersialisering måste ompröva provider-valet.

Dokumenterade relevanta parametrar är temperature_2m, cloud_cover, shortwave_radiation, direct_radiation, diffuse_radiation, sunrise och sunset. Utvärdera även global_tilted_irradiance och dess tilt/azimuth-stöd i M7. Kontrollera vilka variabler som finns per vald modell och hur intervallmedelvärden tidsstämplas innan modellen byggs.

**Återstår i M7:** svarsschema, null-värden, tidszon, praktisk CORS, mätperiod för instrålning, modellval och färskhetsgränser. Ingen exakt produktion ska härledas ur enbart molnighet. Svar och beräknad produktion sparas separat och prognoser märks som uppskattningar.

## Forecast.Solar

Källa: [leverantörens hemsida](https://forecast.solar/). Tjänsten använder plats, panelorientering och lutning och erbjuder olika nivåer av upplösning och funktioner. Den separata dokumentationssidan kunde inte läsas i denna genomgång. Hemsidan visade ett drift-/underhållsmeddelande; detta är en observation, ingen garanti om nuvarande eller framtida drift.

Gratisnivåns exakta villkor, licens, attribution, rate limits, CORS och svarskontrakt är **inte verifierade**. Ingen implementation väljs på antaganden. Utvärdera som alternativ i M7 med fixtures innan eventuell användning.

## Schemalagda statiska data

Inte aktiverat i M1. M2 ska lägga till `fetch-energy-data.yml`, valideringsskript och en granskad publiceringsväg. Marknadsdata får vara publika, personliga inställningar/energiloggar får aldrig följa med. Behåll senast fungerande snapshot vid fel. Separera dag-/områdesfiler; validera innan atomär ersättning.

GitHub cron använder UTC. Kör exempelvis vid båda de relevanta UTC-tiderna runt svensk publicering och gör körningen idempotent. Verifiera publiceringstid praktiskt. Actions är inte en exakt klocka och kan försenas eller utebli. Undvik rekursiva commit-triggers och bygg inte om appen för varje datafil. Samma concurrency/publiceringspipeline måste hantera app och data för att undvika att de skriver över varandra.

## Demodata

`src/features/dashboard/demo.ts` är ett fast, påhittat sommarexempel från 15–16 juni 2026, aldrig API-data. Solproduktion och batterinivå i dashboarden är också påhittade. Alla sådana värden märks, kan döljas och återanvänds aldrig som fallback för verkliga data. Val av ort/elområde ändrar inte demofilen.
