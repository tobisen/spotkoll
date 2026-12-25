# Verifiering av spotpris-API och publicerad app

Kontrollerad 25 december 2026. Detta är faktiska observationer, inte testfixtures. Återskapa vid behov med `node scripts/fetch-prices.ts /valfri/temporär/katalog`. Nätverksanrop ingår inte i automatiska unit-/e2e-tester.

## Kontrakt

Dokumentation: [Elpriset just nu API](https://www.elprisetjustnu.se/elpris-api). GET-formatet `https://www.elprisetjustnu.se/api/v1/prices/YYYY/MM-DD_SE4.json` fungerade. JSON är en array med `SEK_per_kWh`, `EUR_per_kWh`, `EXR`, `time_start` och `time_end`. Priset i SEK per kWh används utan valutakonvertering. Tiderna har explicit offset. Dokumentationen anger priser utan moms, skatt och avgifter; leverantören uppger att API:t är fritt tillgängligt och önskar källhänvisning, vilket visas som textlänk i appen.

Inga numeriska rate limits eller SLA hittades i den lästa dokumentationen. Detta betyder inte obegränsad kapacitet. Appen återanvänder cache, deduplicerar pågående anrop och begränsar uppdateringsfrekvensen. HTTP 429 återförsöks inte automatiskt.

## Faktiska svar för SE4

| Datum      | HTTP | Intervall   | Faktisk dygnslängd | Negativa intervall |
| ---------- | ---- | ----------- | ------------------ | ------------------ |
| 2026-12-24 | 200  | 96 kvartar  | 24 h               | 0                  |
| 2026-12-25 | 200  | 96 kvartar  | 24 h               | 0                  |
| 2026-12-26 | 200  | 96 kvartar  | 24 h               | 20                 |
| 2022-10-31 | 200  | 24 timmar   | 24 h               | 0                  |
| 2022-11-01 | 200  | 24 timmar   | 24 h               | 0                  |
| 2025-03-30 | 200  | 23 timmar   | 23 h               | 0                  |
| 2025-10-26 | 200  | 100 kvartar | 25 h               | 0                  |
| 2026-03-29 | 200  | 92 kvartar  | 23 h               | 0                  |
| 2026-10-25 | 200  | 100 kvartar | 25 h               | 10                 |

Även dagens och morgondagens priser för **SE1–SE4** hämtades och validerades av produktionsskriptet: åtta fullständiga dygnsfiler. Historikgränsen är inte ett garanterat kontrakt: dokumentationens uppgift om november 2022 täcker inte att 31 oktober 2022 också svarade. Appen hårdkodar därför inte ett tidigaste prisdatum. Enskilda historiska datum kan saknas.

Dokumentationen beskriver övergång från timmar till kvartar den 1 oktober 2025. De testade svaren stämmer med detta. Den beskriver morgondagens publicering tidigast kl. 13. Morgondagen var publicerad vid kontrollen; exakt första publiceringstid och leveranstid kan inte garanteras. Saknad morgondag (404), saknade/överlappande intervall, nätfel och timeout provas med deterministiska fixtures.

## CORS från faktisk GitHub Pages-origin

API-svaren hade `Access-Control-Allow-Origin: *`. Chromium navigerade till **https://tobisen.github.io/spotkoll/** och gjorde en riktig `fetch` till dagens SE4-endpoint: HTTP 200, läsbar JSON och 96 intervall. Detta verifierar browser-CORS från Pages-originen, inte bara en syntetisk Origin-header i en serverförfrågan. Ingen autentisering eller API-nyckel krävs i den testade integrationen.

## Milestone 1 publicerad

[PR #9](https://github.com/tobisen/spotkoll/pull/9) mergades normalt efter godkänd GitHub CI. Inga skyddsregler kringgicks och synligheten ändrades inte. [Pages-körningen](https://github.com/tobisen/spotkoll/actions/runs/51799167592) lyckades. [Release v0.1.0](https://github.com/tobisen/spotkoll/releases/tag/v0.1.0) pekar på godkänd main-commit.

Verifierat på den faktiska publicerade URL:en: HTTP 200; direkta hashlänkar och omladdning på Inställningar; samtliga tre manifestikoner som PNG/200; manifestets id, start_url och scope `/spotkoll/`; aktiv service worker på `https://tobisen.github.io/spotkoll/sw.js` med korrekt scope; offlineomladdning av inställningsvyn efter onlinebesök. Fysisk installation på Android/iOS är inte verifierad.

M2 är en separat leverans för granskning. Ovanstående publiceringskontroll gäller **0.1.0**, inte en redan publicerad 0.2.0.
