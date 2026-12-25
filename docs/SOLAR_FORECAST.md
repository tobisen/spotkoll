# Solprognos

Open-Meteos väderprognos för Växjö (ungefärlig ortskoordinat) ger global instrålning på den lutande panelytan per föregående timme. Varje panelgrupps energi uppskattas som installerad kWp × instrålning i kW/m² × (1 − systemförlust), begränsad av eventuell angiven växelriktareffekt. En timmes intervall används; dygn summeras enligt Europe/Stockholm. Inkompletta dygn visas som okända. Prognosen tar inte hänsyn till snö, specifik skuggning, faktisk temperatur, förbrukning eller uppmätt produktion.

Saknad lutning antas 35°, saknat eller okänt väderstreck söder och saknade förluster 20 %. Okänd gruppeffekt delar på kvarvarande total effekt. Offertens årsproduktion är en separat uppskattning och används inte som kalibrering. Om effekt saknas kan prognos inte beräknas. Prognosen cachas lokalt tillsammans med hämttid och inställningar; sparad prognos visas vid nätverksfel. Källa: https://open-meteo.com/en/docs
