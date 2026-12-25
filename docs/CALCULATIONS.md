# Beräkningar och enheter

## Implementerat i 0.1.0

Endast presentation och statistik över **syntetiska demopriser** är implementerat. Ingen köp-/säljpriskalkyl, batterisimulator, verklig prognos eller optimering finns ännu.

Interna enheter är SEK/kWh, kWh, kW och SEK. Tid representeras med ISO 8601 och explicit offset eller UTC; Europe/Stockholm används i presentation. Öre/kWh = SEK/kWh × 100. Avrunda vid presentation, inte i mellanled. TypeScript number används för demostatistik; decimalstrategi och monetär felbudget ska utvärderas innan M3.

För intervall i med pris pᵢ och faktisk varaktighet Δtᵢ:

`tidsviktat medelpris = Σ(pᵢ × Δtᵢ) / ΣΔtᵢ`

Min/max tas över tillgängliga intervall. Tom lista ger inget resultat. Icke-ändliga priser och ogiltig eller icke-positiv varaktighet avvisas. Funktionen fyller inte luckor och hävdar inte full täckning; en verklig provider måste validera överlapp, sortering och täckning i M2. Sommartidsdygn kan omfatta 23 eller 25 timmar. Samma funktion stödjer blandade intervallängder och negativa priser.

Exempel: −1 SEK/kWh under 15 minuter, 0 under 15 minuter och 2 under en timme ger `(−1×0,25 + 0×0,25 + 2×1) / 1,5 = 1,1666… SEK/kWh`.

## Planerade batteriformler för M4–M5

Om laddad energi mäts vid batteriets AC-ingång:

```text
roundTripEfficiency = chargeEfficiency × dischargeEfficiency
deliveredEnergy = chargedEnergy × roundTripEfficiency
losses = chargedEnergy − deliveredEnergy
chargingCost = chargedEnergy × purchasePrice
avoidedPurchaseCost = deliveredEnergy × futurePurchasePrice
degradationCost = chargedEnergy × wearCostPerInputKwh
netSavings = avoidedPurchaseCost − chargingCost − degradationCost
breakEvenFuturePrice = (purchasePrice + wearCostPerInputKwh) / roundTripEfficiency
```

Total round-trip-verkningsgrad används alternativt till separata steg, aldrig dubbelt. För försäljning ersätts framtida köppris av framtida nettoförsäljningspris. För lagrad solel är utebliven direktförsäljning en alternativkostnad, tillsammans med värdet av annan alternativ användning. Direkt egenanvändning värderas till undviket marginalköp; direkt export till nettoförsäljningspris. Dessa värden får inte adderas för samma kWh.

Exempel: nätladdning 10 kWh à 0,50 SEK, round-trip 0,90, slitage 0,10 SEK per laddad kWh och framtida köppris 1,50 SEK ger 9 kWh levererat, 1 kWh förlust, 5 SEK inköp, 1 SEK slitage och 7,50 SEK nettobesparing. Break-even är 0,6666… SEK/kWh. Detta är ett teoretiskt scenario, ingen faktisk besparing.

Optimeringen ska minimera importkostnad minus exportintäkt plus slitage och tillämplig effektavgift. En definierad slutnivå eller dokumenterat restvärde måste förhindra att startenergi töms gratis. Effekt × faktisk tid, kapacitet, reserv, in-/utverkningsgrad och hushållets förbrukning begränsar varje åtgärd. Ingen samtidig laddning/urladdning eller skapad energi. Solprognoser är osäkra; heuristiken är en rekommendation, inte ett bevisat globalt optimum.

Referensstrategier och historiska simuleringar ska köras på identiska förutsättningar: samma hushåll utan batteri, med enkel solelanvändning eller med prisoptimering. Daglig totalenergi gånger oviktat dagsmedel får aldrig beskrivas som exakt faktisk kostnad. Registrerade faktiska kostnader hålls åtskilda från uppskattningar och simuleringar.

## Implementerat i 0.2.0: verkliga spotpriser och perioder

M1:s statistik används nu på validerade verkliga prisintervall i SEK/kWh. Normaliseringen sorterar och deduplicerar likvärdiga start/slut/priser, men avvisar överlapp och motstridiga dubbletter. Dagtäckning är summan av tillgängliga intervalls faktiska varaktighet dividerad med tiden mellan två på varandra följande svenska midnätter. Resultat vid luckor märks uttryckligen som statistik över tillgängliga intervall.

För en sammanhängande period W = [s, s + D) med D faktiska timmar:

`periodpris = Σ(prisᵢ × längd(intervallᵢ ∩ W)) / D`

Alla kandidatstarter där prisintegralens lutning kan ändras undersöks: varje intervallstart samt varje intervallslut minus D. Detta ger exakta min/max för styckvis konstanta priser inom varje sammanhängande segment, även om en period börjar inne i ett timintervall. D får vara 1, 2, 3 eller 4 timmar i UI. Perioder går aldrig över luckor. Flera förslag väljs girigt i prisordning utan inbördes överlapp och med tidigaste start som tie-breaker. Det är ingen global optimering av en uppsättning laddningsperioder och ingen batteristrategi.

Prisskillnaden är dyraste entimmesperiodens tidsviktade medel minus den billigastes. Nästa lägre spotpris är det första framtida tillgängliga intervallet vars pris är lägre än aktuellt intervall. Aktuellt intervall använder halvöppna gränser: start ≤ nu < slut. Om aktuell tids data saknas visas inget aktuellt pris.

### Relativa prisnivåer

Sortera de visade intervallen efter pris och beräkna tidsviktade kvantiler vid 1/3 och 2/3 av total tillgänglig varaktighet. Lågt: pris ≤ den lägre gränsen och < den högre. Högt: pris ≥ den högre gränsen och > den lägre. Övriga priser är normala. Om gränserna sammanfaller blir lika priser normala; ingen konstgjord prisskillnad visas. Alla lika priser får samma klass och bundna kvantiler behöver inte ge exakt en tredjedel i varje grupp.

Prisnivåerna gäller det som visas i diagrammet: ett eller båda dygnen. Negativa priser har inga särskilda ekonomiska antaganden; de behandlas som andra reella spotpriser. Gränserna är inte tariff-, moms- eller lönsamhetsgränser. Både text/pilar och färger används, med tabell som alternativ.

Pengar avrundas bara vid presentation. Nyckeltal använder en decimal i öre eller tre i kronor; tabell och tooltip visar upp till åtta decimaler utan mellanavrundning. Ingen ekonomisk batteriberäkning, skatt, momsmodell eller avtalslogik har införts i M2.

## Implementerat i 0.3.0

Alla komponenter anges i SEK/kWh, utom abonnemang (SEK/månad) och effektpris (SEK/kW). Beräkningen använder TypeScript `number` och avrundar vid visning.

- **Köppris** = elhandelns energipris + påslag + övriga rörliga kostnader + rörlig överföring + energiskatt. Mervärdesskatt läggs på respektive kostnad bara när den är angiven exklusive moms. En tidsdifferentierad nätavgift kan ersätta ordinarie överföringspris inom ett dagligt fönster med hela timmar.
- **Säljpris** = ersättning enligt försäljningsavtal + påslag + nätnytta − avdrag − försäljningsavgifter. För spotavtal multipliceras avtalets spotpris med angiven andel. Nätnyttan kan vara fast eller en fast del plus en andel av kvartspriset. Inklusive utgående moms delas ersättningen med `1 + momssats/100` för nettoersättning. Exklusive moms är det angivna beloppet redan netto. För avdrag och avgifter räknas den angivna betalbara momsen med.
- **Prisskillnad** = beräknat köppris − beräknat säljpris. Fasta avgifter och effektpris redovisas vid sidan om. Skattereduktion, årlig beskattning och faktisk fakturering ligger utanför marginalpriset.
- **Kvartspris** kräver ett kvartsvärde för respektive kvart. **Timpris** kräver antingen ett publicerat timvärde eller, om avtalet säger det, medelvärdet av fyra fullständiga kvartar i samma verkliga timme. Timmar över höstens klockomställning hålls isär. **Rörligt månadspris** kräver belopp för den valda månaden. **Fast pris** använder det belopp som avtalats. Om avgifter redan ingår i det angivna elhandelspriset anger användaren uttryckligt noll för motsvarande tillägg.
- **Datum och underlag.** Den senaste avtalsperiod som börjat vid intervallets start gäller fram till sitt slutdatum eller nästa period. Period utan avtalat startdatum får beräknas preliminärt från första sparade datum. Verifierade nät- och skattevärden kräver matchande profilperiod. Manuella värden har företräde. Okända nödvändiga komponenter gör totalsumman ofullständig. Ett explicit 0 är giltigt även när momssatsen för nollbeloppet är okänd.
- **Jämförelser.** Köppris kan användas för sammanhängande perioder när varje visat spotintervall har beräkningsunderlag. Den vanliga täckningskontrollen fortsätter gälla. Luckor fylls aldrig i och uppskattade priser märks.

### Oktoberfakturan 2026

Fakturans årsavgift för elhandel är 662,40 kr exklusive moms. I marginalprisvyn visas avgiften normaliserad till 55,20 kr per månad exklusive moms. Fakturan debiterar i stället 56,26 kr exklusive moms för oktober med 31 av årets 365 dagar. Kampanjrabatten på 55,20 kr per månad exklusive moms visas separat inom den valda avtalsperioden, som längst till och med 30 september 2027. Fakturans nätnytta på 13,54 öre/kWh är oktober månads genomsnitt och märks som uppskattad när den används för en enskild kvart.

Fakturatestet summerar de debiterade raderna i hela ören. Moms avrundas till hela ören per bolag och momssats. Fakturans spotrader och nätnytta används som debiterade belopp eftersom de visade priserna och volymerna har avrundats. Spotraden för såld el innehåller redan påslaget.

| Del                          | Exkl. moms |   Moms | Inkl. moms |
| ---------------------------- | ---------: | -----: | ---------: |
| Elnät                        |   1 065,74 | 266,44 |   1 332,18 |
| Elhandel efter kampanjrabatt |   1 170,07 | 292,52 |   1 462,59 |
| Köpt el                      |   2 235,81 | 558,96 |   2 794,77 |
| Ersättning för såld el       |      62,62 |   0,00 |      62,62 |

Belopp att betala är **2 732,15 kr**, efter att ersättningen för såld el har dragits av. Fakturans historiska belopp och periodvisa prisberäkningar har egna regressionstester. Appen visar marginalpriser och normaliserade fasta avgifter.

### Aktuella marginalpriser från november 2026

Den nya perioden börjar 1 november 2026. Vid noll i spotpris är köppriset den 31 december 2026 `(0 + 0,03 + 0,0532) × 1,25 + 0,323 + 0,45 = 0,877 kr/kWh`. Den 1 januari 2027 blir det 0,8795 kr/kWh med 0,4525 kr/kWh i energiskatt inklusive moms. Överföringskostnaden från nätprislistan innehåller redan moms. Säljpriset vid noll i spotpris är `0 + 0,02 + 0,1354 − 0 − 0 = 0,1554 kr/kWh`, där nätets ersättning och eventuella avdrag är uppskattade. Negativa spotpriser behåller sitt tecken. Skillnaden visas som uppskattad när köp- eller säljpriset innehåller en uppskattad komponent.

Elhandelns årsavgift motsvarar i genomsnitt 55,20 kr per månad exklusive moms, alltså 69 kr inklusive moms. Oktoberfakturan fördelar årsavgiften efter 31 av årets 365 dagar och debiterar 56,26 kr exklusive moms. Kampanjrabatten är en separat kredit till och med 30 september 2027. Årsavgiften, nätets fasta avgift och rabatten står vid sidan av marginalpriserna. Oktoberfakturan stäms fortfarande av med de verkliga fakturaraderna.

### Batteriets investeringskalkyl i M3

Offertens nettoinvestering är pris exklusive moms plus moms minus beräknat grönt avdrag. Investeringskostnad per genomströmmad kWh före omvandlingsförluster är nettoinvestering delad med antalet fulla referenscykler gånger användbar kapacitet. Exemplet för anläggningen är `63 969,50 / (6 000 × 14,592) ≈ 0,73 kr/kWh`. Kalkylen fördelar investeringen över en förenklad referensvolym. Marginalkostnad för slitage är en egen uppgift som lämnas tom tills det finns ett separat underlag.

Förinställda kalkylvärden är 14,592 kWh användbar kapacitet, 95 % urladdningsdjup, 5–100 % SoC, 10 kW laddning, 10 kW urladdning och 90 % rundreseverkningsgrad. Den användbara kapaciteten bygger redan på 95 % av nominella 15,36 kWh. I en framtida energimodell används den direkt eller härleds en gång från nominell kapacitet och ett SoC-fönster eller urladdningsdjup. Verkningsgrad används antingen som rundreseverkningsgrad eller genom separata laddnings- och urladdningssteg. Växelriktarens egna 97 % och 96 % är separata produktvärden. Garantitid och referensen för kvarvarande garantikapacitet används varken som förväntad livslängd eller extra kapacitetsavdrag i kalkylen.

Vid framtida optimering behöver möjlig import och export bedömas per fas mot huvudsäkringen på 16 A och hushållets samtidiga effektuttag. Tillgänglig energi och effekt kan också begränsas av Emaldos energilägen, reserv och eventuella stödtjänster. Solsmart använder detta underlag för framtida simuleringar och rekommendationer. Utrustningen styrs via Emaldos egna funktioner.

## M4 – batterisimulering

Alla resultat är scenarier för valda intervall. Befintliga daterade marginalpriser används. Fasta avgifter, ändrade effektavgifter och stödtjänster ingår inte. Saknade pris- eller kostnadsuppgifter ger okänd ekonomi för det berörda alternativet.

Användbar kapacitet U gäller mellan lägsta och högsta SOC. Fullskaleenergin för SOC-omräkning är U / ((maxSOC − minSOC) / 100). Lagrad energi ovanför reserven är (SOC − minSOC) / 100 gånger fullskaleenergin. U används direkt när den är angiven. Annars används nominell kapacitet gånger angivet urladdningsdjup. Reserv eller urladdningsdjup dras aldrig av igen.

Total rundreseverkningsgrad delas symmetriskt genom η_laddning = η_urladdning = √η_total. Separata angivna verkningsgrader används direkt. Under ett faktiskt intervall Δt begränsas AC-inenergin av laddningseffekt gånger Δt och kvarvarande utrymme / η_laddning. Lagrad energi ökar med AC-inenergi gånger η_laddning. AC-utenergin begränsas av urladdningseffekt, periodlängd och tillgänglig lagrad energi gånger η_urladdning. Förluster är AC-inenergi minus lagrad ökning samt lagrat uttag minus AC-utenergi.

Huvudsäkringens scenarioeffekt är 3 × 230 V × säkringens A / 1 000, alltså 11,04 kW för 16 A vid balanserad trefaslast. Nätladdning begränsas av kvarvarande effekt efter hushållets angivna samtidiga effektbehov. Solelsladdning begränsas av manuellt angivet tillgängligt överskott. Egen användning begränsas av samma hushållseffekt, försäljning av huvudsäkringens effektgräns. Fasobalans och Emaldos reserver kan minska tillgängligheten. Modellen är en energikalkyl och ersätter ingen mätning av fasströmmar.

Laddningskostnad summerar inenergi gånger köppris. För solel används säljpris vid laddningen som alternativkostnad, även vid negativa priser. Utenergi gånger köppris ger undviken kostnad och utenergi gånger säljpris ger försäljningsintäkt. Båda jämförs med hela laddningskostnaden. Tillförd energi används först. Om startnivåns energi också används dras dess manuellt angivna kostnad per lagrad kWh av. Saknad sådan kostnad ger okänt netto när startenergi används. Tillförd energi som finns kvar vid slutet visas separat och värderas inte i nettot, så jämförelser kräver att användaren också beaktar slutnivåerna.

Netto före slitage är intäkt eller undviken kostnad minus laddningskostnad och kostnad för använd startenergi. Netto efter slitage drar dessutom av angivet slitage per AC-inladdad kWh. Saknat slitage ger okänt netto efter slitage. Slitage för startenergin hör till dess tidigare laddning. Break-even före slitage är energikostnaderna / levererad AC-utenergi. Ingen årsbesparing extrapoleras. Försäljning av nätladdad el använder säljpriset som ett villkorat antagande tills avtalsvillkoren bekräftats.

### Intervalltabell och dygnsreferens i M4

Varje simulerat prisintervall innehåller tid, prisunderlag, batteriaktivitet, slutnivå, laddad och urladdad AC-energi, hushållsförbrukning, nätköp, försäljning och ekonomiskt utfall. Aktiviteten är vila utanför de valda perioderna. Intervall delas vid scenariogränser och svensk midnatt före summering. Dygn följer Europe/Stockholm och kan ha 23, 24 eller 25 timmar. Ofullständiga dygn märks som del av dygn och summerar endast täckta intervall.

Hushållets angivna effekt antas konstant hela de visade dygnen. Referensen använder samma förbrukning utan batterianvändning. Vid solelsladdning antas direkt solel täcka hushållet under laddningsperioden. Det angivna överskottet finns därefter tillgängligt för lagring eller försäljning. Under övrig tid antas ingen direkt solel i scenariot. Referensen säljer hela överskottet, medan batteriscenariot säljer det som återstår efter laddning.

Förbrukning per intervall är hushållseffekt gånger faktisk intervallängd. Referensens nätköp är denna förbrukning minus direkt solel. Batteriscenariots nätköp lägger till nätladdning och drar av batteriets leverans till hushållet. Dess försäljning lägger till batteriets leverans till nätet och drar av solel som lagras. Elkostnaden är nätköp gånger köppris minus försäljning gånger säljpris. Förbättring före slitage är referensens elkostnad minus batteriscenariots elkostnad minus kostnaden för använd startenergi. Detta stämmer med simulatorns befintliga netto, inklusive solelens alternativkostnad. Efter slitage dras samma kostnad per inladdad kWh av. Kostnader för laddning och nyttan av urladdning bokförs på respektive dygn.

En saknad kostnad eller ett saknat pris lämnar berörd summa okänd. Ett intervall utan relevant energiflöde ger ingen kostnad för just det flödet. Därför kan batteriets förbättring vara känd trots att hushållets totala elkostnad är okänd vid ett saknat köppris under vila. Kvarvarande batterienergi får inget slutvärde i nettot, så slutnivåer behöver också jämföras.

## M5 – rekommendation

För varje par av kommande sammanhängande prisintervall jämförs en laddning från nätet följd av användning hemma eller villkorad försäljning. M4:s kapacitet, symmetriska eller separata verkningsgrader, effektbegränsning och balanserad trefassäkring används. Hushållseffekten antas konstant och beräknas som dygnsförbrukning / 24. Årsförbrukning delas först med 365. Köpt energi begränsas av laddningseffekt, säkringsutrymme, utrymme i batteriet och senare leveranskapacitet. Endast nyinlagrad energi används. Start- och slutnivå blir därmed lika i referensen vila och rekommendationen.

Varje par värderas som levererad energi gånger köppris (egen användning) eller säljpris (försäljning), minus nätladdning gånger köppris och angivet slitage per inladdad kWh. Högsta positiva par verifieras med M4-simulatorn. Saknat slitage innebär bedömning före slitage. Om inga par är lönsamma visas vila. Prisluckor, saknade nödvändiga värden och otillgängliga priser ger ingen rekommendation. Detta är en enkel heuristik för ett par, inte en garanti för globalt bästa schema.

## M6 – historik

Uppmätt eller manuellt registrerad energi multipliceras med daterat köp- respektive säljpris för de prisintervall som täcker mätperioden. Om mätperioden är längre än prisintervallen fördelas energin jämnt över dess faktiska längd. Resultatet markeras som uppskattat. En lucka, ett saknat pris eller ett okänt energivärde ger okänd berörd kostnad eller intäkt. Nettokostnad är kostnad minus intäkt. Fasta avgifter, effekttariffer och andra poster utanför marginalpriset ingår inte. Kostnader beräknas med det elområde och de avtal som är sparade vid visningstillfället.

Perioder grupperas efter intervallets svenska datum. Veckor börjar måndag. Täckningen anger mätintervallens samlade längd jämfört med hela perioden, med faktisk dygnslängd vid tidsomställning. En delvis täckt period visar summor för de sparade intervallen. Strategifiltrering och väder, förbrukning eller andra skillnader kan påverka jämförelsen.

### Energilogg och strategier (M8)

Registrerade energivärden summeras per valt intervall och grupp. Ett okänt värde ger okänd summa för fältet; egenanvänd solel är antingen ett separat registrerat värde eller produktion minus separat registrerad direkt såld solel, när batteriladdningen uttryckligen är noll och värdena avser samma mätpunkt och intervall. Total nätförsäljning används inte som direkt såld solel, eftersom batteriel kan ingå. Elkostnad och intäkt bygger på befintlig daterad prisberäkning. Vid långa intervall fördelas energin jämnt över prisintervallen och resultatet märks uppskattat. Täckningen och strategijämförelsen avser endast registrerade intervall och är inte en kausal jämförelse. Sparade rekommendationer är alternativa simuleringar grupperade efter sparad dag, inte uppmätta eller summerade besparingar.
