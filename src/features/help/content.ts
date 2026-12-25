export const help = {
  start: {
    title: 'Kom igång',
    text: [
      'Solsmart visar spotpriser och räknar på vad ytterligare en kilowattimme kostar eller ger när du säljer el. Appen läser ingen mätare och styr ingen utrustning.',
      'Översikten öppnas direkt med Växjö, SE4 och ett förifyllt E.ON-avtal. Oktoberfakturan 2026 finns som underlag för oktober. Senare månader använder daterade nätavgifter och de senast kända villkoren för köp och försäljning.',
      'Guiden kan pausas och öppnas igen från Inställningar. Ha två fakturor till hands. Leta efter avtalsform, påslag, andra rörliga kostnader, överföringsavgift, energiskatt och om beloppen har moms. Leta fram ersättningen för såld el om du har solceller.',
    ],
    link: { path: '/kom-igang', label: 'Öppna installationsguiden' },
  },
  overview: {
    title: 'Översikt',
    text: [
      'Spotpris är elbörsens pris. Ditt köppris visar vad en extra kWh från nätet kostar med avgifter, skatt och moms. Ditt säljpris visar vad du får för en extra kWh som du matar ut. Översikten visar också skillnaden mellan köp och sälj.',
      'Du ser datakälla och hämtningstid vid diagrammet. Solsmart kontrollerar priser när appen öppnas och ungefär var 15:e minut när den är synlig. Tryck Uppdatera data för att kontrollera direkt.',
      'Sparade priser märks med datum och att de finns på enheten. Se också hur stor del av dygnet som täcks. Statistik gäller de intervall som visas.',
    ],
    link: { path: '/', label: 'Till översikten' },
  },
  prices: {
    title: 'Förstå elpriser',
    text: [
      'Spotpriset sätts på elbörsen och varierar mellan våra fyra elområden, SE1 till SE4. Ett negativt spotpris kan ändå ge ett positivt köppris när moms, skatt och avgifter tillkommer.',
      'Kvartspris följer priset för varje kvart. Timpris följer avtalets timmodell. Rörligt månadspris gäller hela månaden och beräknas av elhandlaren i efterhand. Fast pris följer det pris du avtalat.',
      'Öppna Elpriser, välj datum och periodlängd. Jämför billigaste och dyraste sammanhängande perioderna. Med fullständiga avtalsuppgifter kan du också jämföra utifrån beräknat köppris.',
    ],
    link: { path: '/elpriser', label: 'Till elpriserna' },
  },
  buying: {
    title: 'Köpa och sälja el',
    text: [
      'Köppris räknas av elhandelns energipris, påslag, övriga rörliga elhandelskostnader, nätets överföringsavgift och energiskatt. Varje del får den moms du angett.',
      'Säljpris följer säljavtalet. Nätnyttan är nätbolagets ersättning för lokal elproduktion. Försäljningsavgifter dras av. Utgående moms på ersättningen räknas bort från nettointäkten.',
      'Belopp som ännu inte har kunnat kontrolleras mot en ny faktura märks som uppskattade. Öppna Så räknas köp- och säljpriset för att se vilka avgifter som ingår och när underlaget kontrollerades.',
      'Fasta avgifter och kampanjrabatter visas separat från priset per kWh. En årsavgift visas som ett genomsnitt per månad. På fakturan kan elhandlaren räkna efter antalet dagar. En effektavgift beror på hur mycket el du använder samtidigt.',
      'Skattereduktionen på 60 öre/kWh gällde till och med 2025 under särskilda villkor. Den togs bort den 1 januari 2026. Den hör till deklarationen och ingår aldrig i Solsmarts löpande säljpris.',
    ],
    sources: [
      {
        url: 'https://www.skatteverket.se/privat/fastigheterochbostad/inkomsterfranbostad/mikroproduktionavfornybarelprivatbostad.4.12815e4f14a62bc048f41a7.html',
        label: 'Skatteverket om mikroproduktion',
      },
      {
        url: 'https://ei.se/konsument/el/elnatsavgiften-och-elnatsreglering/effektavgifter',
        label: 'Ei om effektavgifter',
      },
    ],
    link: { path: '/ekonomi', label: 'Till prisuppdelningen' },
  },
  invoice: {
    title: 'Förstå din E.ON-faktura',
    text: [
      'Öppna elhandelsdelen. Anteckna avtalsform, påslag, övriga kostnader per kWh och månadsavgift. På din elnätsfaktura hittar du abonnemang, huvudsäkring, elöverföring per kWh och energiskatt.',
      'Om du säljer el, leta efter köparens produktionsersättning och nätbolagets nätnytta. E.ON kan visa båda på en gemensam faktura. Nätnyttan kan variera per anläggning och kvart.',
      'Fakturans genomsnittliga nätnytta ger ett uppskattat värde för enskilda kvartar i den månaden. Stäm av fakturan med de debiterade radbeloppen eftersom visade priser och kWh kan vara avrundade.',
      'Ange en kampanjrabatt separat från den fasta avgiften och fyll i rabattens slutdatum. För elhandelsavtal med årsavgift visar Solsmart ett normaliserat månadsbelopp. På fakturan kan elhandlaren debitera efter antal dagar.',
      'När en ny faktura kommer öppnar du Inställningar och väljer Kopiera till ny avtalsperiod när villkoren ändrats. Ange när beloppen börjar gälla och vilken fakturamånad du har kontrollerat. Byt ut belopp och välj Manuellt angivet för uppgifter du har kontrollerat. Spara avtal och utrustning när du är klar.',
      'Fiktivt exempel: Energipris 40 öre, elhandelspåslag och övrigt 10 öre, nätavgift 30 öre och energiskatt 45 öre ger 125 öre/kWh när alla belopp redan har moms. En fast avgift på 100 kr/månad står för sig.',
      'Fiktivt säljavtal: 40 öre spot plus 2 öre påslag och 3 öre nätnytta minus 1 öre i avgift ger 44 öre/kWh utan utgående moms. Använd dina egna belopp och kontrollera giltighetstiden.',
    ],
    sources: [
      {
        url: 'https://www.eon.se/el/elnat/elnaetsabonnemang-priser',
        label: 'E.ON:s elnätsprislistor',
      },
      { url: 'https://www.eon.se/el/elpriser/prislista', label: 'E.ON:s elhandelspriser' },
      { url: 'https://www.eon.se/el/elnat/salja-el', label: 'E.ON om nätnytta' },
    ],
    link: { path: '/installningar', label: 'Öppna avtalsinställningarna' },
  },
  settings: {
    title: 'Inställningar',
    text: [
      'Ort används i översikten. Elområde styr vilken prislista du ser. Prisenheten ändrar visningen. Alla avtalsbelopp skrivs i kr, så 32,30 öre/kWh blir 0,323 kr/kWh. Tema kan vara ljust, mörkt eller följa enheten.',
      'Sätt avtalsperioden enligt fakturan. Skapa en ny period när pris eller villkor ändras. Kontrollera elhandlare, nätbolag, nätområde och abonnemang på respektive faktura. Säkringen mäts i ampere (A).',
      'Välj moms separat för varje belopp. Om fakturan visar ett pris inklusive moms väljer du Inklusive. Om de fasta eller rörliga avgifterna verkligen är noll kan du ange 0. Lämna det du saknar tomt. Välj Uppskattat om beloppet är en gissning.',
      'Solsmart väljer nätavgift och energiskatt för datumet när de publicerade profilerna är valda. Vid årsskiftet växlar appen till nästa års värden när de finns inlagda. Egna belopp har företräde. Om datumet saknar ett publicerat värde behöver du fylla i beloppet från fakturan.',
      'Vill du gå tillbaka till anläggningens förifyllda värden, öppna Standardvärden och välj Läs in anläggningens standardvärden. Läs igenom vad som ersätts och välj Läs in och spara. Tidigare avtalsperioder, sparade spotpriser och utseende finns kvar.',
      'Ange hushållets uppskattade års- eller dygnsförbrukning i kWh. Räkna med både köpt el och egenproducerad el som används i hushållet. En enkel profil beskriver när under dagen ni brukar använda el. Ändra ett fält och välj Spara.',
    ],
    link: { path: '/installningar', label: 'Till inställningarna' },
  },
  history: {
    title: 'Historik och mätvärden',
    text: [
      'Välj ett historiskt prisdatum eller en period för att hämta priser. Registrera köpt och såld el manuellt eller importera CSV eller XLSX med rubrikrad, valda kolumner och en bestämd intervallängd.',
      'Mätvärden och batteristrategi lagras på enheten. Tomma energifält är okända. Identiska intervall hoppas över vid import och motstridiga överlapp avvisas. Vid vintertid behövs tidszon för tvetydiga klockslag.',
      'Sammanställ per dag, vecka, månad eller år och filtrera på strategi. Kostnad och intäkt beräknas med historiska priser och daterade avtal. Vid olika tidsupplösning fördelas energin jämnt inom mätintervallet. Saknade priser ger okänt resultat. Jämförelser kan påverkas av väder och förbrukning.',
      'Batterirekommendationer kan sparas från översikten som simulerade förslag. De är separata från uppmätta mätvärden och deras beräknade ekonomi.',
    ],
    link: { path: '/historik', label: 'Till historiken' },
  },
  strategy: {
    title: 'Batterirekommendation',
    text: [
      'Ange aktuell laddningsnivå och uppskattad dygnsförbrukning. Förslaget använder återstående sammanhängande prisintervall idag och imorgon när de finns. Årsförbrukning omräknas till dygnsgenomsnitt och förbrukningen antas jämn över dygnet.',
      'Solsmart jämför en nätladdning med ett senare uttag och kontrollerar förslaget i batterisimulatorn. Båda strategierna börjar och slutar på samma laddningsnivå. Förluster, huvudsäkring, effektgränser och angivet slitage ingår. Saknat slitage innebär att lönsamheten visas före slitage.',
      'Försäljning av nätladdad el är ett separat villkorat alternativ tills avtalsvillkoren är bekräftade. Lägg själv in tiderna i Emaldo-appen efter kontroll av laddningsnivå och faktisk tillgänglighet. Solsmart styr inte batteriet.',
    ],
    link: { path: '/', label: 'Till översikten' },
  },
  simulation: {
    title: 'Batterisimulator',
    text: [
      'Välj aktuell och önskad laddningsnivå, laddningskälla och hushållets samtidiga effektbehov. Välj sedan en laddningsperiod följd av en urladdningsperiod i dagens eller morgondagens priser.',
      'Vid solelsladdning anger du ett antaget överskott. Solelens uteblivna försäljningsintäkt räknas som alternativkostnad. Köp- och säljpriserna följer dina daterade avtal och kan vara uppskattade.',
      'Användbar kapacitet gäller intervallet mellan lägsta och högsta laddningsnivå. Kapaciteten minskas därför inte med laddningsreserven en gång till. Total rundreseverkningsgrad fördelas lika mellan laddning och urladdning genom kvadratroten.',
      'Huvudsäkringen beräknas för balanserad trefaslast med 230 V per fas. Hushållets effektbehov minskar utrymmet för nätladdning. Fasobalans, växelriktarens driftläge och reserver för stödtjänster kan ge lägre tillgänglighet.',
      'Egen användning begränsas av hushållets effektbehov. Försäljning av nätladdad batteriel är ett villkorat scenario tills avtalet har bekräftats. Resultaten gäller bara de valda perioderna.',
      'Netto räknas från all energi som laddas in. Om energi från startnivån används behövs dess kostnad per lagrad kWh för ett känt netto. Kvarvarande tillförd energi visas separat och värderas inte i nettot. Jämför också slutnivåerna.',
      'Simulerad dygnsuppföljning visar samma hushåll med och utan batterianvändning. Angivet effektbehov gäller hela de visade dygnen. Förbrukning, energiflöden och kostnader är simulerade. Uppmätta energivärden saknas. Vid solelsladdning täcker direkt solel först hushållet under laddningsperioden och överskottet lagras eller säljs.',
      'Välj ett dygn för att följa tid, spotpris, köppris, säljpris, aktivitet, laddningsnivå, energi och ekonomiskt utfall per prisintervall. Dygn med luckor märks som del av dygn. Positiva och negativa dygnsvärden är periodiserade ekonomiska flöden och visar inte en självständig dygnsbesparing när laddning och urladdning sker på olika dygn. Kvarvarande batterienergi har inte värderats. Jämför hela scenariot och slutlig laddningsnivå för att bedöma lönsamheten. Kostnaden för använd startenergi dras av.',
      'Slitage beräknas per inladdad kWh när en kostnad är angiven i Inställningar. Ett tomt slitagefält ger okänt netto efter slitage. Diagrammet och tabellen visar simulerad laddningsnivå. Reglagen sparar inga nya batteriinställningar.',
    ],
    link: { path: '/batteri', label: 'Till batterisimulatorn' },
  },
  battery: {
    title: 'Batteriet',
    text: [
      'kWh är mängden energi. kW är hur snabbt den kan laddas eller användas. Ett batteri med 10 kWh användbar kapacitet och 5 kW urladdningseffekt kan teoretiskt leverera 5 kW i två timmar före förluster.',
      'Nominell kapacitet finns i produktbladet och användbar kapacitet är delen du får använda. Fyll i maxeffekt för laddning och urladdning i kW och lägsta, högsta och aktuell laddningsnivå i procent.',
      'Under Växelriktare kan du ange modell, antal faser och skenbar uteffekt i kVA enligt produktbladet. Batteriet har egna fält för laddnings- och urladdningseffekt i kW.',
      '90 % rundreseverkningsgrad betyder att 10 kWh vid laddning kan ge tillbaka 9 kWh. Du kan ange total verkningsgrad eller separata värden för laddning och urladdning. Slitage anges i kr per kWh som laddas.',
      'Användbar kapacitet är energimängden som ryms mellan lägsta och högsta laddningsnivå. Urladdningsdjupet beskriver hur stor andel av den nominella kapaciteten som samma intervall motsvarar. När användbar kapacitet redan är angiven används den direkt i investeringskalkylen.',
      'Investeringskalkylen delar offertens nettoinvestering med antalet referenscykler gånger användbar kapacitet. Batteriets marginalkostnad vid ytterligare en laddning har ett eget fält. Garantitiden anger garantins omfattning i år och säger inte hur länge batteriet faktiskt håller.',
      'Kalkylantagandena går att ändra under Inställningar. Huvudsäkringen, hushållets samtidiga eluttag och Emaldos egna energilägen eller stödtjänster kan begränsa hur mycket effekt eller energi som finns tillgänglig.',
      'Modell och tillverkare är frivilliga. Solsmart sparar uppgifterna lokalt. Batterisimulatorn och dagens strategiförslag bygger på dina inställningar. Appen ansluter inte till batteriet.',
    ],
    link: { path: '/installningar?del=batteri', label: 'Till batteriinställningarna' },
  },
  solar: {
    title: 'Solpaneler',
    text: [
      'kWp är panelernas installerade toppeffekt. Exempel: 12 paneler på 400 W ger 4,8 kWp. kWh anger hur mycket energi de faktiskt producerar över en tid.',
      'Under Solpaneler kan du redigera uppgifter för hela solcellssystemet från E.ON:s offert. Årsproduktionen på 8 464 kWh i standardprofilen är offertens prognos. Investeringsuppgifterna visar offererade belopp och slutbetalningarna är inte verifierade.',
      'En panelgrupp motsvarar en takyta. Standardprofilen har två grupper och lämnar panelantal, väderstreck och lutning tomma tills uppgifterna är kända. Växelriktarens maximala effekt för gruppen anges i kW och uppskattade systemförluster i procent.',
      'Sungrow står som ursprunglig växelriktare i offerten. Om den fortfarande används är okänt. Du hittar den bekräftade Emaldo-växelriktaren under Batteri.',
      'Solel som används direkt minskar behovet av köpt el. Överskott kan matas ut. Solprognosen visar uppskattad produktion, inte uppmätta värden.',
    ],
    link: { path: '/installningar?del=solpaneler', label: 'Till solpanelerna' },
  },
  install: {
    title: 'Installation av appen',
    text: [
      'På iPhone eller iPad, öppna Solsmart i Safari. Tryck på Dela och sedan Lägg till på hemskärmen. Öppna Solsmart från den nya ikonen.',
      'På Android, öppna Solsmart i Chrome. Välj Installera app eller Lägg till på startskärmen i menyn. Öppna sedan appen från startskärmen.',
      'På dator visar webbläsaren ibland en installationsikon i adressfältet. Du kan också använda appen i en vanlig flik. Öppna avsnittet Uppdatera Solsmart för hjälp med den installerade appen.',
    ],
  },
  update: {
    title: 'Uppdatera Solsmart',
    text: [
      'Solsmart letar efter en ny version när du öppnar appen och när du återgår till den. Du behöver internet för att hämta den nya versionen.',
      'När meddelandet ”En ny version av Solsmart finns tillgänglig” visas, spara det du har ändrat och tryck på Uppdatera nu. Appen laddas om på samma sida. Dina sparade inställningar och priser finns kvar.',
      'Om uppdateringen misslyckas, kontrollera internetanslutningen och försök igen. Du kan också stänga och öppna Solsmart för en ny kontroll. Du behöver normalt inte avinstallera appen eller rensa webbläsardata.',
      'Om du har Solsmart installerad på hemskärmen öppnar du den från ikonen även efter uppdateringen. Versionsnumret här visar vilken version som faktiskt körs.',
    ],
  },
  troubleshooting: {
    title: 'Felsökning',
    text: [
      'Morgondagens priser kan saknas innan de har publicerats. Kontrollera datumet, välj Uppdatera data och prova igen senare.',
      'Vid avbrott kan du läsa Hjälp & guide och visa tidigare hämtade priser om du öppnat appen online innan. Kontrollera elområde, datum, källa och hämtningstid.',
      'Om köppriset saknas, följ länken till avtalsuppgifter. Kontrollera belopp, moms, avtalsform och datum om värdet verkar oväntat. Uppskattade värden märks särskilt.',
      'Om appen erbjuder en ny version, spara först och välj Uppdatera nu. Öppna appen med internetanslutning om uppdateringen inte blir klar.',
    ],
    link: { path: '/elpriser', label: 'Kontrollera elpriserna' },
  },
  privacy: {
    title: 'Integritet och lokal lagring',
    text: [
      'Dina inställningar och sparade priser finns i den aktuella webbläsaren. De synkas inte mellan enheter och kan försvinna om du rensar webbläsardata.',
      'Under Inställningar kan du ladda ner en säkerhetskopia och återställa den efter granskning. Förvara filen säkert: den innehåller dina lokala uppgifter. Solsmart kopplar inte upp sig mot ditt elbolags kundkonto och behöver ingen inloggning.',
    ],
  },
} as const

export type HelpTopic = keyof typeof help
export const glossary = {
  Säkerhetskopia: 'En fil med dina lokala uppgifter som kan användas för att återställa dem.',
  kW: 'Kilowatt, ett mått på effekt. Visar hur snabbt energi används eller levereras.',
  kVA: 'Kilovoltampere, enhet för växelriktarens skenbara effekt.',
  kWh: 'Kilowattimme, ett mått på energi. En apparat på 1 kW använder 1 kWh på en timme.',
  kWp: 'Kilowatt peak, mått på solpanelernas installerade toppeffekt.',
  Solinstrålning:
    'Solljusets effekt på en yta. Väder, årstid och takets riktning påverkar mängden.',
  Panelgrupp: 'Solpaneler på en takyta med gemensamt väderstreck och gemensam lutning.',
  Nettoinvestering: 'Beloppet efter rabatt och grönt avdrag enligt offerten.',
  Spotpris: 'Elbörsens pris för ett visst elområde och en viss tid.',
  Kvartspris: 'Pris som gäller en kvart.',
  Elområde: 'Ett av Sveriges fyra områden för elbörsens prissättning.',
  Elhandel: 'Avtalet med företaget som säljer elen till dig.',
  Elnät: 'Ledningar som transporterar el och avtalet för att använda dem.',
  Energiskatt: 'Skatt per använd kWh som normalt tas ut på nätfakturan.',
  Nätavgift: 'Betalning till nätbolaget för att använda elnätet.',
  Nätnytta: 'Ersättning från nätbolaget för lokal elproduktion som matas ut.',
  Effektavgift: 'Nätavgift som bygger på hur mycket el du använder samtidigt.',
  Kampanjrabatt: 'En tidsbegränsad rabatt på den fasta elhandelsavgiften.',
  Månadsgenomsnitt:
    'Årsavgiften delad med tolv. En faktura kan visa ett belopp beräknat efter antal dagar.',
  'Köpt el':
    'El som hämtats från nätet. Hushållets totala förbrukning omfattar även egenproducerad el som används hemma.',
  Verkningsgrad: 'Andelen av energin du får tillbaka efter förluster.',
  Batterikapacitet: 'Energimängd batteriet kan lagra, i kWh.',
  Urladdningsdjup:
    'Andelen av den nominella kapaciteten som används vid urladdning. Kallas också DoD.',
  Mätintervall: 'Perioden som ett uppmätt energivärde gäller, exempelvis 15 eller 60 minuter.',
  Referensscenario:
    'Samma förbrukning och soleltillgång utan batterianvändning, som jämförelse i simulatorn.',
  Alternativkostnad:
    'Värdet av det du avstår från, exempelvis intäkten från direkt försäljning av solel.',
  'Break-even': 'Det pris per levererad kWh som täcker scenariots energikostnader.',
  Referenscykel: 'En full genomströmning av batteriets användbara kapacitet i livslängdskalkylen.',
  Laddningsnivå: 'Hur stor del av batteriets kapacitet som är laddad.',
  'Egenanvänd solel':
    'Solel som används i den egna anläggningen; kräver ett känt värde eller tillräckligt underlag för beräkning.',
  Överskottsel: 'Producerad el som blir över och kan matas ut i elnätet.',
}
