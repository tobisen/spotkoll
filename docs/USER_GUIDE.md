# Använd Solsmart 0.3.0

Solsmart visar spotpris samt beräknat köp- och säljpris när dina avtalsuppgifter räcker. Öppna **Hjälp & guide** i menyn för fakturaexempel, ordlista och felsökning. Hjälpen fungerar även offline efter att appen laddats online.

## Kom igång

Översikten öppnas direkt med Växjö och SE4 som grund. En ny installation använder E.ON-avtalet, oktoberfakturan som historiskt underlag och daterade nätavgifter från november 2026. Vissa belopp från den senaste fakturan används som uppskattningar för senare månader. Välj **Öppna installationsguiden** i Inställningar om du vill ha hjälp steg för steg. Guiden går att lämna och öppna igen vid sparat steg.

## Översikt

Välj ditt elområde högst upp. SE4 är förvalt. Översikten visar spotpris, köppris inklusive moms, säljpris och skillnaden mellan köp och sälj. Uppskattade värden är märkta. Öppna **Så räknas köp- och säljpriset** för att se avgifterna och när underlaget kontrollerades.

Diagrammet kan visa Idag, Imorgon eller Båda. Kryssa i prislinjerna som du vill visa. En streckad linje markerar nu. Tiderna är svenska. För muspekaren över diagrammet för exakt pris och tidsintervall. Välj Visa som tabell för samma värden i text med datum, tidszonens offset och intervallängd. Mobilens tabell kan rullas i sidled.

Grönt/↓ betyder lägre pris relativt de visade priserna, orange/– normalt och rött/↑ högre. Det är ingen garanti om låg faktisk elkostnad. Negativa spotpriser stöds men innebär inte automatiskt att du får betalt för hela ditt elköp.

Dagens billigaste och dyraste sammanhängande timme visas längre ned, tillsammans med skillnaden och nästa intervall med lägre spotpris. Dagens perioder kan redan ha passerat. Jämförelserna beaktar inte ditt elavtal, batteriförluster eller förbrukning.

## Elpriser och historiska datum

Öppna Elpriser. Välj datum eller använd Igår, Idag och Imorgon. Förflutna datum hämtas från samma källa när de finns tillgängliga. Historisk täckning är inte garanterad för varje dag.

Pristabellen är öppen från början. Tryck på Tid eller Pris för att sortera, och tryck igen för motsatt ordning. Välj en, två, tre eller fyra timmar under Periodlängd för att jämföra sammanhängande perioder. När avtalsuppgifterna räcker kan du växla till beräknat köppris. En period går aldrig över ett hål i prisdata. Tidslängden är verklig förfluten tid även när klockan ställs om.

## Uppdatering och saknade priser

Uppdatera data hämtar på nytt. Knappen visar när hämtning pågår. Appen kontrollerar också vid start, områdesbyte, återgång till appen och efter 15 minuter medan den är aktiv. Täta tryck inom tio sekunder gör inte upprepade anrop.

Datakälla, datadatum och senaste lyckade hämtning visas nära priserna. Efter 15 minuter märks äldre hämtning med Behöver uppdateras. Saknas en del intervall visas täckningen; medelvärdet gäller då bara tillgängliga priser.

Morgondagens priser visas först när de publicerats. Saknas de står det uttryckligen. Inga uppskattningar eller demopriser ersätter saknad data.

## Utan internet

Efter ett lyckat onlinebesök fungerar appskalet offline. Tidigare sparade spotpriser och inställningar kan läsas. Du kan bara se datum och områden som tidigare hämtats på just den enheten. Utan sparade priser visas ett tomläge. Gamla priser visas med sitt faktiska datum, inte som dagens priser.

## Inställningar och integritet

Inställningar innehåller anläggningsnamn, ort, elområde, färgtema och prisenhet. Välj Spara inställningar. Elområdet och prisenheten kan också ändras direkt i prisvyerna. Ort hämtar inga koordinater och ändrar inte elområdet automatiskt.

Fyll i belopp i kronor per enhet enligt fältets märkning. Skriv till exempel 0,323 kr/kWh för 32,30 öre/kWh. Ange moms per belopp. Lämna det du inte vet tomt. Skriv 0 när du vet att avgiften saknas. Välj Uppskattat om du inte har en verifierad fakturauppgift.

Välj **Kopiera till ny avtalsperiod** när villkoren ändras. Ange från vilket datum beloppen gäller och vilken fakturamånad du kontrollerat. Byt ut berörda belopp och välj **Manuellt angivet** för uppgifter du läst av från fakturan. Välj **Spara avtal och utrustning** när du är klar.

Med de förifyllda nät- och skatteprofilerna väljer Solsmart värden för datumet. E.ON:s fasta nätavgift och energiskatten byts automatiskt vid årsskiftet 2026/2027. Om du har fyllt i ett eget belopp används det under den valda avtalsperioden. Kontrollera fakturan eller fyll i nya värden när en period saknar publicerade avgifter.

Om du vill återgå till de aktuella förifyllda värdena öppnar du **Standardvärden** i Inställningar och väljer **Läs in anläggningens standardvärden**. Dialogen visar vilka avtals- och utrustningsfält som ersätts. Välj **Läs in och spara** för att bekräfta. Avtalsuppgifter för tidigare datum, sparade priser och utseende finns kvar.

Kontrollera rörliga kostnader och nätnytta för den nya perioden. En månads nätnytta från fakturan kan användas som uppskattning per kvart i samma månad. Fyll i kampanjrabatten separat från den fasta elhandelsavgiften och ange rabattens slutdatum om det är känt.

Fakturan visar hur mycket el som köpts från nätet. Lägg till den egenproducerade el som används i hushållet när du uppskattar hushållets totala förbrukning.

Under **Batteri** kan du redigera Power Core AI 2:s kalkylantaganden, installatör, garantier och offertbelopp. Produktuppgifter från Emaldos datablad finns under en egen rubrik. Investeringskalkylen använder offererat nettopris, användbar kapacitet och referenscykler. Fältet för uppskattat batterislitage har ett separat underlag.

Under **Solpaneler** kan du redigera systemuppgifter och offertvärden. Årsproduktionen är offertens prognos. Fyll i panelantal, väderstreck och lutning separat för varje takyta när du har underlag. Läs in anläggningens standardvärden om du vill hämta de förifyllda systemuppgifterna i en tidigare sparad installation. Dina panelgrupper bevaras vid den åtgärden.

Data stannar i den här webbläsaren och synkroniseras inte. Rensad webbläsardata kan ta bort allt. Backup tillkommer i M8. Om lagring blockeras varnar appen och använder giltiga priser i minnet.

## Installera och uppdatera appen

Välj Installera appen för hjälp. iPhone/iPad: Safari → Dela → Lägg till på hemskärmen. Android: webbläsarens meny → Installera app eller Lägg till på startskärmen. Chrome/Edge på dator: installationsikonen i adressfältet eller menyn. Besök sidan online först; stöd och menytexter varierar.

Solsmart söker efter nya versioner när du öppnar appen och när du återgår till den. När **En ny version av Solsmart finns tillgänglig.** visas, spara pågående ändringar och tryck **Uppdatera nu**. Appen laddas om på samma sida och sparade inställningar och priser finns kvar.

I **Hjälp & guide → Uppdatera Solsmart** ser du vilken version den här enheten faktiskt kör. Om uppdateringen misslyckas, kontrollera internetanslutningen och välj **Försök igen**, eller öppna Solsmart på nytt. En normal uppdatering kräver ingen avinstallation eller rensning av webbläsardata.

## Kommande funktioner

Batterisimulering, solprognos, utökad historik och energilogg är planerade. I Ekonomi kan du se aktuella beräkningar och vilka uppgifter du behöver inför framtida batteriberäkningar.

## Batterisimulator

Öppna **Batteri**, ange aktuell och önskad laddningsnivå och välj elnät eller solelöverskott som laddningskälla. Ange hushållets samtidiga effektbehov och, för solel, tillgängligt överskott. Välj laddningens start och slut följt av urladdningens start och slut i de visade priserna.

Jämförelsen visar egen användning och försäljning, kostnader i kronor, förluster och slutnivå. Laddningskurvan har även en läsbar tabell. Om startnivåns energi används behövs dess kostnad per lagrad kWh för att beräkna netto. Slitage anges i Inställningar. Resultatet gäller dina valda perioder och antaganden. Försäljning av nätladdad batteriel är villkorad tills avtalet har bekräftats. Hjälp & guide har ett eget avsnitt om simulatorn.

Under Hushållets förbrukning kan du ange uppvärmningsform. Standardprofilen har bergvärme. Värmepumpens övriga egenskaper är ännu okända.

**Simulerad dygnsuppföljning** jämför valt användningssätt med samma hushåll utan batterianvändning. Angivet effektbehov gäller hela de visade dygnen. Tabellen visar förbrukning, laddning, urladdning, nätköp, elkostnad och ekonomisk förändring före och efter slitage detta dygn. Positiva och negativa dygnsvärden är periodiserade ekonomiska flöden och utgör inte en självständig dygnsbesparing när laddning och urladdning sker på olika dygn. Kostnad för använd startenergi visas separat. Referensen säljer solelöverskottet direkt vid solelsladdning. Kvarvarande batterienergi har inte värderats. Jämför hela scenariot och den slutliga laddningsnivån för att bedöma lönsamheten.

Välj dygn under **Simulerade värden per prisintervall** för att följa spotpris, köp- och säljpris, batteriaktivitet, laddningsnivå, energiflöden och ekonomiskt utfall. Underlaget kan vara kvartsvärden eller timvärden. Uppmätta energivärden saknas i M4. Ett ofullständigt prisdygn märks som del av dygn och summerar bara visade intervall.

## Översikt och handbok

Översikten visar batteriförslaget, dina köp- och säljpriser samt prisdiagrammet. När det finns ett förslag visas dess laddningstid med grön bakgrund i diagrammet. Den streckade linjen visar aktuell tid. Öppna Hjälp & guide för bilder, exempel och förklaringar. Inställningarnas olika områden öppnas var för sig.

## Säkerhetskopia

Öppna Inställningar och välj **Ladda ner säkerhetskopia**. Filen innehåller alla lokalt sparade inställningar, mätvärden, rekommendationer och pris- och prognoscacher. Förvara den säkert och gärna på en annan enhet.

För att återställa väljer du filen i Inställningar och granskar innehållet. Bekräfta först när du vill ersätta alla nuvarande lokala uppgifter med filens innehåll. Filer större än 100 MB stöds inte. En ogiltig fil eller misslyckad återställning ändrar inte befintliga data.
