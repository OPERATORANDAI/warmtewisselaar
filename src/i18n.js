/*
 * Taaltabel: ALLE schermtekst van de leermodule staat hier.
 * Een Engelse versie komt later als extra taal met dezelfde sleutels.
 *
 * Plaatshouders: {naam} wordt vervangen door een (al opgemaakte) waarde.
 * Formules gebruiken de symbolen uit docs/wetten.md; [Wn] verwijst daarnaar.
 *
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HXI18n = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nl = {
    meta: { locale: 'nl-NL', htmlLang: 'nl' },

    text: {
      'app.title': 'Warmtewisselaar E-101',
      'app.subtitle': 'Een stoomverwarmde warmtewisselaar die dichtslibt — leermodule voor procesoperators',
      'app.noscript': 'Deze leermodule heeft JavaScript nodig.',
      'app.footer': 'MIT-licentie · © 2026 Wouter de Weerd · Alle formules met bronnen: docs/wetten.md',
      'app.theme': 'Wissel licht/donker',

      'tab.list': 'Onderdelen van de leermodule',
      'tab.schema': 'Schema',
      'tab.simulator': 'Simulator',
      'tab.lesboek': 'Lesboek',
      'tab.oefenen': 'Oefenen',

      'ctrl.day': 'Dag',
      'ctrl.dayValue': 'Dag {day}',
      'ctrl.sinceCleaning': '{days} dagen sinds reinigen',
      'ctrl.clean': 'Reinigen',
      'ctrl.reset': 'Opnieuw beginnen',
      'ctrl.play': 'Afspelen',
      'ctrl.pause': 'Pauze',
      'ctrl.sliderLabel': 'Tijd in dagen sinds de start',

      'status.label.ok': 'Op setpoint — TV-101 {open}',
      'status.label.alarm': 'Klep op 100 % — setpoint niet haalbaar (TT-101 {tt})',

      'schema.title': 'Procesbeeld',
      'schema.hint': 'Klik op een onderdeel of instrument voor uitleg.',
      'schema.chips': 'Onderdelen',
      'schema.svgLabel': 'Procesbeeld van warmtewisselaar E-101 met pomp, stoomklep, condenspot en instrumenten',

      'info.what': 'Wat het doet',
      'info.see': 'Wat je ziet',
      'info.wrong': 'Wat er misgaat en wat je doet',
      'info.law': 'De wet erachter',
      'info.more': 'Meer in het lesboek, hoofdstuk {n}',
      'info.now': 'Waarden op dag {day} van de simulator.',
      'kind.law': 'Natuurwet',
      'kind.correlation': 'Empirische correlatie',
      'kind.assumption': 'Modelaanname',

      'sim.title': 'DCS-beeld',
      'sim.svgLabel': 'Procesbeeld met actuele meetwaarden',
      'sim.trends': 'Trends over de dagen',
      'sim.trendsHint': 'Klik in een trend om naar die dag te gaan.',
      'sim.table': 'Toon de trends als tabel',
      'sim.fingerprint': 'Herken de vingerafdruk van vervuiling',

      'svg.process': 'Proces',
      'svg.processSub': '(bijv. kolom)',
      'svg.steam': 'Stoom 10 bar(a)',
      'svg.condensate': 'Condensaat',
      'svg.trap': 'Condenspot',
      'svg.sp': 'SP {sp}',
      'svg.out': 'OUT {out}',
      'svg.q': 'Q {q}',

      'pipe.title': 'Doorsnede van één pijp',
      'pipe.svgLabel': 'Doorsnede van een pijp met de groeiende vervuilingslaag',
      'pipe.wall': 'Pijpwand {s}',
      'pipe.deposit': 'Vervuilingslaag δ = {delta}',
      'pipe.flow': 'Doorstroomd d_eff = {deff}',
      'pipe.clean': 'Schone binnendiameter d_i = {di}',

      'trend.pt102': 'PT-102 manteldruk',
      'trend.valve': 'TV-101 klepstand',
      'trend.ft103': 'FT-103 circulatie',
      'trend.pdt104': 'PDT-104 drukval E-101',
      'trend.q': 'Q warmte naar proces',
      'trend.tt101': 'TT-101 uitlaattemperatuur',
      'trend.sub': 'Onderkoeling condensaat (T_sat bij PT-102 − TT-106)',
      'trend.saturated': 'klep 100 %',
      'trend.header': 'leidingdruk',
      'trend.setpoint': 'setpoint',
      'trend.cleaned': 'gereinigd',
      'trend.tooltip': 'Dag {day}: {value}',
      'trend.axisDay': 'dag',

      'table.day': 'Dag',
      'table.caption': 'Trendwaarden per 10 dagen',

      'val.pt102': 'Manteldruk PT-102',
      'val.ts': 'Verzadigingstemperatuur bij PT-102',
      'val.tt106': 'Condensaat TT-106',
      'val.sub': 'Onderkoeling condensaat',
      'val.valve': 'Klepstand TV-101',
      'val.regime': 'Stroming door de klep',
      'val.steam': 'Stoomverbruik',
      'val.ft103': 'Circulatie FT-103',
      'val.pdt104': 'Drukval PDT-104',
      'val.q': 'Warmte naar proces Q',
      'val.tt101': 'Uitlaat TT-101',
      'val.tt105': 'Inlaat TT-105',
      'val.sp': 'Setpoint TIC-101',
      'val.rf': 'Vervuilingsweerstand R_f',
      'val.delta': 'Laagdikte δ',
      'val.deff': 'Effectieve diameter d_eff',
      'val.u': 'Warmtedoorgang U_o',
      'val.hin': 'Filmcoëfficiënt h_binnen',
      'val.velocity': 'Snelheid in de pijp',
      'val.pump': 'Opvoerdruk P-101',

      'regime.CRITICAL': 'kritisch (gesmoord)',
      'regime.SUBCRITICAL': 'subkritisch',
      'regime.CLOSED': 'klep dicht',

      'unit.bar': '{v} bar(a)',
      'unit.barDiff': '{v} bar',
      'unit.degC': '{v} °C',
      'unit.pct': '{v} %',
      'unit.m3h': '{v} m³/h',
      'unit.kW': '{v} kW',
      'unit.kgh': '{v} kg/h',
      'unit.mm': '{v} mm',
      'unit.Wm2K': '{v} W/m²K',
      'unit.m2KW': '{v} m²K/W',
      'unit.ms': '{v} m/s',
      'unit.kgs': '{v} kg/s',
      'unit.K': '{v} K',
      'unit.m': '{v} m',
      'unit.m2': '{v} m²',
      'unit.kWK': '{v} kW/K',
      'unit.kJkg': '{v} kJ/kg',
      'unit.Jkg': '{v} J/kg',
      'unit.JkgK': '{v} J/(kg·K)',
      'unit.days': '{v} dagen',
      'unit.x': '{v} ×',
      'unit.kpipe': '{v} Pa/(m³/s)²',
      'unit.perDay': '{v} m²K/W per dag',
      'unit.WmK': '{v} W/(m·K)',
      'unit.MWh': '{v} MWh',

      // Lesboek: vaste teksten (de hoofdstukken zelf staan in src/i18n-lessen.js)
      'les.nav': 'Hoofdstukken',
      'les.select': 'Kies een hoofdstuk',
      'les.chapter': 'Hoofdstuk {n}',
      'les.navItem': '{n}. {title}',
      'les.law': 'Natuurwet: {name}',
      'les.ref': 'Formules en bron: docs/wetten.md [{ref}]',
      'les.see': 'Wat je ziet',
      'les.happens': 'Wat er gebeurt',
      'les.lawTitle': 'De wet erachter',
      'les.rule': 'In het kort',
      'les.do': 'Wat je doet',
      'les.lab': 'Probeer het zelf',
      'les.quiz': 'Toets jezelf',
      'les.deep': 'Verdieping (VaPro B)',
      'les.deepHint': 'Formules, eenheden en een rekenvoorbeeld. De tekst hierboven is ook zonder dit blok te volgen.',
      'les.deepQuiz': 'Extra toetsvraag (VaPro B)',
      'les.question': 'Vraag {n}',
      'les.correct': 'Goed.',
      'les.wrong': 'Niet goed.',
      'les.compare': 'Uit het dagelijks leven',
      'les.prev': '← {title}',
      'les.next': '{title} →',
      'les.prevLabel': 'Vorig hoofdstuk',
      'les.nextLabel': 'Volgend hoofdstuk',
      'les.toSim': 'Bekijk het in de simulator',
      'les.link': 'Lesboek, hoofdstuk {n}: {title}',
      'les.linkShort': 'Lesboek H{n}',
      'lab.day': 'Dag',
      'lab.status': 'Status',

      // Storingsmenu (simulator) [W13]–[W15]
      'fault.title': 'Storingen',
      'fault.hint': 'Zet een storing aan en kijk wat er op het DCS-beeld en in de trends verandert. De storing geldt voor alle dagen.',
      'fault.air': 'Lucht in de mantel (aandeel inert gas)',
      'fault.flooded': 'Condensaat blijft staan (ondergelopen oppervlak)',
      'fault.wear': 'Versleten pompwaaier (minder opvoerhoogte)',
      'fault.offValue': 'uit',
      'fault.off': 'Alle storingen uit',
      'fault.active': 'Actieve storing: {list}.',
      'fault.item': '{name} {value}',

      // Oorzaken: naam, wat de doorslag geeft, de wet in gewone taal, wat je zou verwachten
      'cause.fouling': 'Vervuiling in de pijpen',
      'cause.air': 'Lucht in de mantel',
      'cause.flooded': 'Condensaat blijft in de mantel staan',
      'cause.wear': 'Versleten pompwaaier',
      'cause.fouling.key': 'Doorslaggevend: PDT-104 stijgt terwijl FT-103 daalt, en alles verandert geleidelijk.',
      'cause.fouling.why': 'Een vuillaag maakt de pijpen nauwer. Een iets nauwere pijp geeft veel meer drukval (Darcy-Weisbach), dus PDT-104 stijgt en de pomp levert minder flow. De laag isoleert ook, dus PT-102 moet omhoog. Vervuiling groeit langzaam, zonder sprong.',
      'cause.fouling.do': 'Plan het reinigen. Volg de trend van PT-102 en PDT-104.',
      'cause.air.do': 'Ontlucht de mantel via de ontluchting op de mantel. Let bij het opstarten extra op: dan zit er de meeste lucht in.',
      'cause.flooded.do': 'Controleer de condenspot en de condensaatafvoer.',
      'cause.wear.do': 'Laat de pomp nakijken. Vergelijk de flow en de stroom of het vermogen van de motor met de pompkromme.',
      'cause.fouling.expect': 'Bij vervuiling stijgen PT-102 en PDT-104 geleidelijk en daalt FT-103.',
      'cause.air.key': 'Doorslaggevend: PT-102 springt omhoog, PDT-104 en FT-103 blijven gelijk, en het condensaat is een paar graden kouder dan bij PT-102 hoort.',
      'cause.air.why': 'Lucht en stoom delen de ruimte in de mantel (wet van Dalton). PT-102 meet ze samen. De stoom condenseert bij de temperatuur van zijn eigen, lagere druk, en de lucht vormt bij de wand een laagje dat de condensatie remt. De regelaar moet de druk verhogen. De proceskant merkt niets.',
      'cause.air.expect': 'Bij lucht stijgt PT-102, blijven PDT-104 en FT-103 gelijk, en is de onderkoeling klein: een paar graden.',
      'cause.flooded.key': 'Doorslaggevend: PT-102 springt omhoog, PDT-104 en FT-103 blijven gelijk, en het condensaat is tientallen graden onderkoeld.',
      'cause.flooded.why': 'Staand condensaat bedekt een deel van de pijpen. Daar condenseert geen stoom meer. Het water geeft alleen nog voelbare warmte af en koelt daarbij sterk af (energiebalans). Er blijft minder oppervlak over voor condensatie, dus PT-102 moet omhoog. De proceskant merkt niets.',
      'cause.flooded.expect': 'Bij staand condensaat stijgt PT-102, blijven PDT-104 en FT-103 gelijk, en is het condensaat sterk onderkoeld.',
      'cause.wear.key': 'Doorslaggevend: FT-103 en PDT-104 dalen samen, met een sprong.',
      'cause.wear.why': 'Een versleten waaier maakt minder druk: de pompkromme zakt. Er gaat minder vloeistof rond. Minder flow door dezelfde pijp geeft minder drukval (Darcy-Weisbach). Er is minder warmte nodig, dus PT-102 en TV-101 zakken iets.',
      'cause.wear.expect': 'Bij een versleten waaier dalen FT-103 en PDT-104 allebei, en zakt PT-102 iets.',

      // Oefenen: diagnose
      'oef.diag.title': 'Diagnose: wat is er aan de hand?',
      'oef.diag.intro': 'Er is iets veranderd aan E-101. Je ziet het DCS-beeld van nu en de trends van de laatste 30 dagen. Kies de oorzaak.',
      'oef.diag.progress': 'Situatie {n} van {total}',
      'oef.diag.score': 'Score: {score} van {done}',
      'oef.diag.dcs': 'DCS-beeld, nu',
      'oef.diag.trends': 'Trends van de laatste 30 dagen',
      'oef.diag.axis': 'dag (0 = nu)',
      'oef.diag.question': 'Wat is de oorzaak?',
      'oef.diag.right': 'Goed!',
      'oef.diag.wrong': 'Niet goed. Het was: {cause}.',
      'oef.diag.yourPick': 'Jij koos: {cause}. {expect}',
      'oef.diag.seen': 'Wat er in 30 dagen veranderde',
      'oef.diag.then': '30 dagen geleden',
      'oef.diag.now': 'Nu',
      'oef.diag.change': 'Richting',
      'oef.diag.do': 'Wat doe je?',
      'oef.diag.next': 'Volgende situatie',
      'oef.diag.finish': 'Bekijk je score',
      'oef.diag.done': 'Klaar! Je had er {score} van de {total} goed.',
      'oef.diag.again': 'Nieuwe ronde',
      'oef.diag.more': 'Meer uitleg',

      // Oefenen: beslissen
      'oef.dec.title': 'Beslissen: doorgaan, doorzet verlagen of reinigen?',
      'oef.dec.intro': 'E-101 vervuilt. Bekijk de situatie en kies wat je doet. Daarna zie je wat elke keuze doet tot het geplande reinigen.',
      'oef.dec.situation': 'E-101 is {day} dagen geleden gereinigd.',
      'oef.dec.planned': 'Het volgende reinigen is gepland over {plan} dagen.',
      'oef.dec.question': 'Wat doe je?',
      'oef.dec.other': 'Andere situatie',
      'oef.dec.continue': 'Doorgaan',
      'oef.dec.reduce': 'Doorzet verlagen naar {f}',
      'oef.dec.clean': 'Nu reinigen ({d} dagen uit bedrijf)',
      'oef.dec.best': 'Beste keuze',
      'oef.dec.ok': 'Kan',
      'oef.dec.bad': 'Niet verstandig',
      'oef.dec.yourChoice': 'Jouw keuze: {choice} — {verdict}.',
      'oef.dec.caption': 'Gevolgen in de komende {h} dagen',
      'oef.dec.colChoice': 'Keuze',
      'oef.dec.col100': 'TV-101 op 100 %',
      'oef.dec.never': 'niet',
      'oef.dec.now': 'nu al',
      'oef.dec.inDays': 'over {d} dagen',
      'oef.dec.colBelow': 'TT-101 onder setpoint',
      'oef.dec.colTT': 'Laagste TT-101',
      'oef.dec.colLoss': 'Productieverlies',
      'oef.dec.colVerdict': 'Oordeel',
      'oef.dec.lossHint': 'Productieverlies in hele dagen productie: {f} doorzet kost elke dag een deel van een dag; reinigen kost {cd} dagen stilstand.',
      'oef.dec.plotX': 'dagen vanaf nu',
      'oef.dec.plotY': 'TT-101 [°C]',
      'oef.dec.plotAria': 'TT-101 voor de drie keuzes tot het geplande reinigen',
      'oef.dec.adviceSatPrefix': 'TV-101 staat al op 100 % en TT-101 haalt het setpoint niet.',
      'oef.dec.advice.continue': 'Doorgaan is goed. TV-101 komt pas op 100 % na het geplande reinigen, of pas over {margin} dagen. Volg PT-102 en PDT-104 tot het reinigen.',
      'oef.dec.advice.reduce': 'Verlaag de doorzet tot het geplande reinigen over {plan} dagen. Met {f} doorzet blijft TT-101 tot dan op setpoint. Dat kost samen ongeveer {loss} dagen productie. Een extra stop kost {cd} dagen.',
      'oef.dec.advice.clean': 'Reinig zo snel mogelijk. Het geplande reinigen is pas over {plan} dagen. Zo lang minder doorzet kost ongeveer {loss} dagen productie, meer dan de {cd} dagen van een extra stop.',
      'oef.dec.reduceNote': 'Wat doet doorzet verlagen? Er stroomt minder door E-101: FT-103 {ft} in plaats van {ft0}. Er is dus minder warmte nodig: Q {q} in plaats van {q0}. TV-101 komt verder van 100 %: {valve} in plaats van {valve0}. De vervuiling gaat wel door.',
      'oef.dec.steamTitle': 'En de stoomdruk verhogen?',
      'oef.dec.steamNote': 'Dat is niet de keuze van de operator. De druk in de mantel kan niet boven de leidingdruk komen. De mantel heeft een ontwerpdruk en een veiligheidsklep die daarop is afgesteld. Een hogere stoomdruk is een zaak van het ontwerp, niet van de bediening.',

      'lab.svg': 'Grafiek bij de oefening: {title}',
    },

    // Uitleg per onderdeel van het procesbeeld.
    components: {
      'e101-pijpen': {
        tag: 'E-101',
        name: 'E-101 pijpzijde (procesmedium)',
        what: 'Het procesmedium stroomt door 120 pijpen en neemt de warmte van de stoom op. Aan de binnenkant van deze pijpen groeit de vuillaag.',
        see: 'In het veld zie je de laag niet: hij zit binnenin. Op het scherm zie je hem aan PDT-104 (omhoog) en FT-103 (omlaag). In de simulator laat de doorsnede van de pijp zien hoe dik de laag is.',
        wrong: [
          'Vuil zet zich af in de pijpen. Volg PT-102 en PDT-104 en plan het reinigen op tijd.',
          'Een lekkende pijp brengt procesmedium in het condensaat. Laat het condensaat controleren en meld het.',
        ],
        law: { name: 'Warmteweerstanden in serie', text: 'De warmte moet door alle lagen heen: stoomfilm, wand, vuil en vloeistoffilm. Elke laag remt haar af, en het vuil het meest.' },
        now: ['delta', 'deff', 'pdt104'],
      },
      'e101-mantel': {
        tag: 'E-101',
        name: 'E-101 mantelzijde (stoom)',
        what: 'In de mantel condenseert de stoom op de pijpen. Daarbij geeft hij zijn warmte af aan het procesmedium.',
        see: 'Op het scherm zie je de druk in de mantel (PT-102) en de temperatuur van het condensaat (TT-106).',
        wrong: [
          'Lucht in de mantel remt de condensatie. Ontlucht via de ontluchting op de mantel, vooral na het opstarten.',
          'Condensaat dat blijft staan, maakt het werkzame oppervlak kleiner. Controleer de condenspot en de condensaatafvoer.',
        ],
        law: { name: 'Verzadigingslijn', text: 'Bij elke stoomdruk hoort één condensatietemperatuur. Hogere druk betekent hetere stoom.' },
        now: ['pt102', 'ts', 'steam'],
      },
      p101: {
        tag: 'P-101',
        name: 'P-101 circulatiepomp',
        what: 'De pomp houdt het procesmedium in beweging door de kring: proces, P-101, E-101 en terug.',
        see: 'Op het scherm zie je de flow (FT-103). In het veld hoor en voel je de pomp, en zie je de stroom van de motor.',
        wrong: [
          'Een versleten waaier geeft minder flow, en PDT-104 daalt mee. Laat de pomp nakijken en vergelijk flow en motorstroom met de pompkromme.',
          'Bij te weinig zuigdruk gaat de pomp caviteren: geluid en trillingen. Controleer het niveau aan de zuigkant.',
        ],
        law: { name: 'Pompkromme en systeemkromme', text: 'De pomp levert zoveel flow dat zijn druk precies de weerstand van de kring overwint.' },
        now: ['ft103', 'pump', 'pdt104'],
      },
      tv101: {
        tag: 'TV-101',
        name: 'TV-101 stoomregelklep',
        what: 'De regelklep laat stoom uit de leiding naar de mantel. TIC-101 bepaalt hoe ver hij open staat.',
        see: 'Op het scherm zie je de klepstand in %. In het veld zie je de standaanwijzer op de klep.',
        wrong: [
          'Lange tijd verandert de klepstand bijna niet, terwijl de vervuiling groeit. Kijk daarom naar PT-102: dat is het vroege signaal.',
          'Op 100 % is er geen regelreserve meer en zakt TT-101 onder setpoint. Reinig, of verlaag de doorzet tot het geplande reinigen.',
          'Een klep die vastzit, volgt de regelaar niet. Vergelijk de standaanwijzer met de uitgang van TIC-101 en meld het.',
        ],
        law: { name: 'Klepvergelijking', text: 'Zolang de druk in de mantel veel lager is dan in de leiding, bepaalt alleen de klepstand hoeveel stoom er door gaat.' },
        now: ['valve', 'steam', 'pt102'],
      },
      condenspot: {
        tag: '',
        name: 'Condenspot',
        what: 'De condenspot laat condensaat door en houdt stoom tegen.',
        see: 'In het veld: een warme pot met een afvoer. Werkt hij goed, dan komt er water uit en geen stoom.',
        wrong: [
          'Een pot die dicht blijft, laat de mantel vollopen. TT-106 zakt dan ver onder de stoomtemperatuur. Controleer de pot en de afvoer.',
          'Een pot die stoom doorblaast, verspilt energie. Laat hem nakijken.',
          'Bij een heel lage manteldruk is er te weinig druk om het condensaat af te voeren. Let daarop na het reinigen.',
        ],
        law: { name: 'Massabalans', text: 'Alle stoom die de mantel in gaat, moet er als condensaat weer uit.' },
        now: ['steam', 'tt106', 'pt102'],
      },
      tt105: {
        tag: 'TT-105',
        name: 'TT-105 inlaattemperatuur',
        what: 'Meet hoe warm het procesmedium E-101 in gaat.',
        see: 'Op het scherm zie je de inlaattemperatuur. In dit model staat die vast.',
        wrong: [
          'Een kouder proces vraagt meer warmte, een warmer proces minder. Houd daar rekening mee als je trends vergelijkt.',
          'Een meting die afwijkt, maakt de warmtebalans onbetrouwbaar. Vergelijk met een lokale thermometer.',
        ],
        law: { name: 'Energiebalans', text: 'De warmte die het proces opneemt, hangt af van de flow en van hoeveel graden het medium opwarmt.' },
        now: ['tt105', 'tt101', 'q'],
      },
      tt101: {
        tag: 'TT-101',
        name: 'TT-101 uitlaattemperatuur',
        what: 'Meet hoe warm het procesmedium E-101 uit komt. TIC-101 regelt op deze meting.',
        see: 'Op het scherm zie je TT-101 naast het setpoint.',
        wrong: [
          'Staat TV-101 op 100 %, dan zakt TT-101 onder setpoint. Reinig, of verlaag de doorzet tot het geplande reinigen.',
          'TT-101 op setpoint betekent niet dat alles goed is. Bij minder circulatie gaat er minder warmte naar het proces. Kijk ook naar FT-103.',
        ],
        law: { name: 'Energiebalans', text: 'De stoom moet precies de warmte leveren die het medium nodig heeft om van TT-105 naar TT-101 te komen.' },
        now: ['tt101', 'sp', 'q'],
      },
      tic101: {
        tag: 'TIC-101',
        name: 'TIC-101 temperatuurregelaar',
        what: 'Vergelijkt TT-101 met het setpoint en stuurt de stoomklep TV-101.',
        see: 'Op het scherm zie je het setpoint (SP) en de uitgang (OUT) in %.',
        wrong: [
          'Staat de uitgang op 100 %, dan vraagt de regelaar meer dan de klep kan geven. Het setpoint aanpassen lost dat niet op.',
          'Een echte regelaar kan dan "oplopen" en reageert later traag als de vraag weer daalt. Let daar op.',
        ],
        law: { name: 'Energiebalans', text: 'De regelaar zoekt de stoomdruk waarbij er precies genoeg warmte naar het proces gaat.' },
        now: ['sp', 'tt101', 'valve'],
      },
      pt102: {
        tag: 'PT-102',
        name: 'PT-102 manteldruk',
        what: 'Meet de stoomdruk in de mantel. Die druk bepaalt hoe heet de stoom is.',
        see: 'Op het scherm zie je de druk in bar(a). In het veld zie je de manometer op de mantel.',
        wrong: [
          'Stijgt PT-102 terwijl het setpoint gelijk blijft, dan heeft E-101 moeite. Kijk naar PDT-104 en TT-106 om de oorzaak te vinden.',
          'Bij een heel lage manteldruk kan het condensaat slecht weg. Let daarop na het reinigen.',
        ],
        law: { name: 'Verzadigingslijn', text: 'Bij elke stoomdruk hoort één temperatuur. Is er hetere stoom nodig, dan moet de druk omhoog.' },
        now: ['pt102', 'ts', 'valve'],
      },
      ft103: {
        tag: 'FT-103',
        name: 'FT-103 circulatieflow',
        what: 'Meet hoeveel procesmedium er rondgaat door de kring en E-101.',
        see: 'Op het scherm zie je de flow in kubieke meter per uur.',
        wrong: [
          'Daalt de flow terwijl PDT-104 stijgt, dan raken de pijpen vervuild. Plan het reinigen.',
          'Dalen de flow en PDT-104 samen, dan levert de pomp minder. Laat de pomp nakijken.',
        ],
        law: { name: 'Pompkromme en systeemkromme', text: 'Meer weerstand in de kring betekent minder flow.' },
        now: ['ft103', 'pdt104', 'q'],
      },
      tt106: {
        tag: 'TT-106',
        name: 'TT-106 condensaattemperatuur',
        what: 'Meet de temperatuur van het condensaat na de condenspot.',
        see: 'Op het scherm zie je TT-106 en de stoomtemperatuur die bij PT-102 hoort. Normaal zijn ze gelijk. Het verschil heet de onderkoeling.',
        wrong: [
          'Een paar graden onderkoeling wijst op lucht in de mantel. Ontlucht de mantel, vooral na het opstarten.',
          'Veel onderkoeling wijst op condensaat dat blijft staan. Controleer de condenspot en de condensaatafvoer.',
          'Geen onderkoeling maar wel een hogere PT-102: kijk naar de proceskant, naar PDT-104 en FT-103.',
        ],
        law: { name: 'Wet van Dalton', text: 'Lucht in de mantel neemt een deel van de druk voor zijn rekening. De stoom zelf staat dan lager, en condenseert kouder dan PT-102 doet verwachten.' },
        now: ['tt106', 'ts', 'sub'],
      },
      pdt104: {
        tag: 'PDT-104',
        name: 'PDT-104 drukval over E-101',
        what: 'Meet het drukverschil tussen inlaat en uitlaat van de pijpen.',
        see: 'Op het scherm zie je de drukval in bar.',
        wrong: [
          'Een stijgende drukval wijst op nauwere pijpen door vervuiling. Plan het reinigen.',
          'Daalt de drukval samen met FT-103, dan ligt het aan de pomp en niet aan E-101.',
        ],
        law: { name: 'Darcy-Weisbach', text: 'Een iets nauwere pijp geeft veel meer drukval.' },
        now: ['pdt104', 'ft103', 'delta'],
      },
    },
  };

  const languages = { nl };

  function get(code) {
    return languages[code] || languages.nl;
  }

  /** Tekst bij sleutel, met {plaatshouders}. Ontbrekende sleutel → zichtbaar als [sleutel]. */
  function t(lang, key, vars) {
    const raw = lang.text[key];
    if (raw === undefined) return `[${key}]`;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }

  return { languages, get, t };
});
