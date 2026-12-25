<script setup lang="ts">
import { installation } from '../../config/installation'
const base = import.meta.env.BASE_URL
const solar = installation.home.solarInstallation
const battery = installation.home.battery
</script>
<template>
  <div class="illustrated-guide">
    <section class="guide-card guide-feature">
      <div>
        <p class="guide-kicker">DIN ANLÄGGNING</p>
        <h2>Så hänger elen ihop</h2>
        <p>
          Dina {{ solar.panelCount }} solpaneler kan ge el till huset. Överskott kan lagras i
          batteriet eller skickas till elnätet. När elen inte räcker köper du från nätet.
        </p>
        <p>
          Panelernas sammanlagda effekt är {{ solar.capacityKwp?.toLocaleString('sv-SE') }} kWp.
          Ditt Emaldo {{ battery.model }} har
          {{ battery.nominal?.amount.toLocaleString('sv-SE') }} kWh nominell kapacitet. Uppgifterna
          kan ändras i Inställningar.
        </p>
      </div>
      <img
        :src="base + 'illustrations/energy-flow.svg'"
        alt="Solpaneler, batteri, hus och elnät är sammankopplade"
      />
    </section>
    <section class="guide-card">
      <h2>Dag och natt</h2>
      <img
        :src="base + 'illustrations/day-night.svg'"
        alt="På dagen kan solel lagras. På natten kan batteriet ge el till huset."
      />
      <p>
        På dagen kan solen försörja huset och ladda batteriet. När solen inte räcker kan huset
        använda lagrad el eller köpa el från nätet. Det verkliga flödet varierar.
      </p>
    </section>
    <section class="guide-card">
      <h2>Tre olika elpriser</h2>
      <img
        :src="base + 'illustrations/prices.svg'"
        alt="Spotpris är elbörsens pris, köppris är vad du betalar och säljpris är din ersättning"
      />
      <p>
        Spotpriset är elbörsens pris. Köppriset innehåller de rörliga kostnader som appen kan räkna
        fram. Säljpriset är den beräknade ersättningen enligt ditt avtal. Fasta avgifter visas
        separat.
      </p>
      <p>
        <strong>Exempel:</strong> Om köppriset är 1,50 kr/kWh kostar 2 kWh totalt 3 kr i rörlig
        elkostnad.
      </p>
    </section>
    <section class="guide-card">
      <h2>När ska batteriet laddas?</h2>
      <p>
        Det kan löna sig att ladda när elen är billig och använda den senare när köppriset är högre.
        Kontrollera även förluster och slitage. Om inga lönsamma tider hittas föreslår Solsmart
        vila.
      </p>
      <p>
        <strong>Exempel:</strong> Ladda 10 kWh för 1 kr/kWh. Vid 90 % total verkningsgrad återstår 9
        kWh. Om dessa ersätter köpt el för 2 kr/kWh är skillnaden 18 − 10 = 8 kr före slitage och
        andra kostnader.
      </p>
    </section>
    <section class="guide-card">
      <h2>Använda hemma eller sälja?</h2>
      <p>
        El du använder hemma kan minska köpet från nätet. El du säljer ger ersättning enligt
        avtalet. Jämför de beräknade priserna och tänk på att batteriet har förluster.
      </p>
      <p>
        Försäljning av nätladdad batteriel är ett villkorat alternativ tills avtalet har bekräftats.
      </p>
    </section>
    <section class="guide-card">
      <h2>kW, kWh och laddningsnivå</h2>
      <p>
        <strong>kW</strong> visar hur snabbt el används eller laddas. <strong>kWh</strong> visar hur
        mycket energi det blir över tid.
      </p>
      <p>
        <strong>Exempel:</strong> 2 kW under 3 timmar blir 6 kWh. Laddningsnivå i procent visar hur
        fullt batteriet är. En reserv kan göra att inte all energi är tillgänglig.
      </p>
    </section>
    <section class="guide-card">
      <h2>Prova batterisimulatorn</h2>
      <p>
        Välj laddningsnivåer, tider och elkälla i Batteri. Jämför att använda elen hemma med att
        sälja den. Resultaten är simuleringar med kostnader, förluster och eventuellt slitage, inte
        uppmätta besparingar.
      </p>
      <RouterLink to="/batteri">Till batterisimulatorn</RouterLink>
    </section>
    <section class="guide-card">
      <h2>Följ ett förslag i Emaldo</h2>
      <ol>
        <li>Läs av batteriets laddningsnivå och ange den på översikten.</li>
        <li>Ange ungefärlig dygnsförbrukning. Läs förslaget och tiderna.</li>
        <li>Kontrollera förutsättningarna och lägg själv in tiderna i Emaldo-appen.</li>
      </ol>
      <p>
        Solsmart beräknar ett förslag och styr inte batteriet. Förslaget bygger på de priser och
        antaganden som visas.
      </p>
      <RouterLink to="/">Till dagens förslag</RouterLink>
    </section>
    <section class="guide-card">
      <h2>Lägg in dina mätvärden</h2>
      <ol>
        <li>Öppna Historik och välj Importera mätvärden.</li>
        <li>
          Välj din CSV- eller XLSX-fil och ange vilka kolumner som visar tid, köpt och såld el.
        </li>
        <li>
          Granska de första raderna och spara. Välj sedan period och batteristrategi för att
          jämföra.
        </li>
      </ol>
      <p>
        Lägg till producerad solel, husets förbrukning, batteriets laddning och urladdning, strategi
        och egna anteckningar i historiken. Du kan komplettera ett redan importerat intervall i
        tabellen. Lämna det du inte vet tomt. Egenanvänd solel visas när den är angiven eller kan
        beräknas från tillräckligt underlag; såld el kan även komma från batteriet.
      </p>
      <p>
        Jämför registrerade dygn för Manuell, Emaldo AI och Solsmart. Kostnader beräknas från priser
        och registrerad el; sparade simuleringar är tänkta scenarier och inte uppmätt besparing.
        Skillnader mellan perioder kan bero på väder, priser och förbrukning. Informationen sparas
        lokalt i din webbläsare.
      </p>
      <RouterLink to="/historik">Till historiken</RouterLink>
    </section>
    <section class="guide-card">
      <h2>Skydda dina uppgifter</h2>
      <ol>
        <li>Öppna Inställningar och välj Säkerhetskopia.</li>
        <li>Ladda ner filen och förvara den säkert, till exempel på en annan enhet.</li>
        <li>
          För att återställa: välj filen, granska innehållet och bekräfta att de nuvarande
          uppgifterna ersätts.
        </li>
      </ol>
      <p>
        Filen innehåller lokala inställningar, mätvärden, sparade rekommendationer och cache. Appen
        laddar inte upp den.
      </p>
      <RouterLink to="/installningar">Till Inställningar</RouterLink>
    </section>
    <section class="guide-card">
      <h2>Vad bygger siffrorna på?</h2>
      <p>
        <strong>Verkliga spotpriser</strong> hämtas från en prisleverantör. Registrerade mätvärden
        kommer från dig eller din fil. <strong>Uppskattade värden</strong> bygger på antaganden
        eller ofullständigt underlag. <strong>Simulerade värden</strong> visar vad som skulle kunna
        hända, inte vad som faktiskt hände.
      </p>
    </section>
  </div>
  <section class="guide-card">
    <h2>Så fungerar solprognosen</h2>
    <p>
      Moln och regn minskar ofta solinstrålningen. På sommaren är dagarna längre än på vintern.
      Takets riktning och lutning påverkar när och hur mycket ljus som når panelerna; snö och
      skuggning kan minska produktionen ytterligare.
    </p>
    <p>
      Solprognosen är en uppskattning från väderdata, inte en mätning. Om takets uppgifter saknas
      används tydliga antaganden. Uppdatera panelgrupperna i Inställningar när du vet mer.
    </p>
    <RouterLink to="/solprognos">Se solprognosen</RouterLink>
  </section>
</template>
<style scoped>
.illustrated-guide {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin-block: 1.5rem 2rem;
}
.guide-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 1rem;
  padding: 1.4rem;
  min-width: 0;
}
.guide-card h2 {
  font-size: 1.3rem;
  margin: 0 0 0.75rem;
}
.guide-card p,
.guide-card li {
  line-height: 1.65;
  margin-block: 0.65rem;
}
.guide-card ol {
  padding-left: 1.3rem;
}
.guide-card img {
  width: 100%;
  height: auto;
  border-radius: 0.8rem;
  margin-block: 0.5rem;
}
.guide-feature {
  grid-column: 1/-1;
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 1.5rem;
  align-items: center;
}
.guide-kicker {
  color: var(--muted);
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.06em;
}
@media (max-width: 700px) {
  .illustrated-guide,
  .guide-feature {
    grid-template-columns: 1fr;
  }
  .guide-feature {
    grid-column: auto;
  }
}
</style>
