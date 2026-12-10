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

      'ctrl.day': 'Dag',
      'ctrl.dayValue': 'Dag {day}',
      'ctrl.sinceCleaning': '{days} dagen sinds reinigen',
      'ctrl.clean': 'Reinigen',
      'ctrl.reset': 'Opnieuw beginnen',
      'ctrl.play': 'Afspelen',
      'ctrl.pause': 'Pauze',
      'ctrl.sliderLabel': 'Tijd in dagen sinds de start',

      'status.label.ok': 'Op setpoint',
      'status.label.alarm': 'Setpoint niet gehaald',
      'status.ok': 'TIC-101 houdt TT-101 op setpoint ({sp}). TV-101 staat op {open}.',
      'status.saturated': 'TV-101 staat op 100 %: er is geen regelreserve meer. TT-101 haalt het setpoint niet: {tt} in plaats van {sp}.',
      'status.critical': 'Klep kritisch (gesmoorde stroming): de klepstand volgt alleen het stoomverbruik. Het vroege signaal van vervuiling is de stijgende manteldruk PT-102.',
      'status.subcritical': 'Klep subkritisch: de manteldruk remt de stoomstroom, dus de klep moet verder open om dezelfde stoom door te laten.',

      'schema.title': 'Procesbeeld',
      'schema.hint': 'Klik op een onderdeel of instrument voor uitleg.',
      'schema.chips': 'Onderdelen',
      'schema.svgLabel': 'Procesbeeld van warmtewisselaar E-101 met pomp, stoomklep, condenspot en instrumenten',

      'info.what': 'Wat het doet',
      'info.law': 'Natuurwet en formule',
      'info.wrong': 'Wat er in bedrijf misgaat',
      'info.now': 'Nu, op dag {day}',
      'kind.law': 'Natuurwet',
      'kind.correlation': 'Empirische correlatie',
      'kind.assumption': 'Modelaanname',

      'sim.title': 'DCS-beeld',
      'sim.svgLabel': 'Procesbeeld met actuele meetwaarden',
      'sim.trends': 'Trends over de dagen',
      'sim.trendsHint': 'Klik in een trend om naar die dag te gaan.',
      'sim.table': 'Toon de trends als tabel',
      'sim.kpi': 'Actuele waarden',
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
      'pipe.law': 'Cilindrische laag [W3]: R_f = d_i·ln(d_i/d_eff)/(2·λ_vuil) → R_f = {rf}',

      'trend.pt102': 'PT-102 manteldruk',
      'trend.valve': 'TV-101 klepstand',
      'trend.ft103': 'FT-103 circulatie',
      'trend.pdt104': 'PDT-104 drukval E-101',
      'trend.q': 'Q warmte naar proces',
      'trend.tt101': 'TT-101 uitlaattemperatuur',
      'trend.saturated': 'klep 100 %',
      'trend.header': 'leidingdruk',
      'trend.setpoint': 'setpoint',
      'trend.cleaned': 'gereinigd',
      'trend.tooltip': 'Dag {day}: {value}',
      'trend.axisDay': 'dag',

      'table.day': 'Dag',
      'table.caption': 'Trendwaarden per 10 dagen',

      'val.pt102': 'Manteldruk PT-102',
      'val.ts': 'Condensatietemperatuur T_s',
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
      'les.related': 'Meer uitleg in het lesboek',
      'lab.day': 'Dag',
      'lab.status': 'Status',
      'lab.svg': 'Grafiek bij de oefening: {title}',
    },

    // Uitleg per onderdeel van het procesbeeld.
    components: {
      'e101-pijpen': {
        tag: 'E-101',
        name: 'E-101 pijpzijde (procesmedium)',
        what: 'Het procesmedium stroomt in 4 passes door 120 pijpen van 25 × 2 mm. Het neemt de warmte op die door de pijpwand komt. Aan de binnenkant van deze pijpen groeit de vervuilingslaag.',
        laws: [
          { kind: 'law', name: 'Warmteweerstanden in serie, cilinderwand [W2]', formula: '1/U_o = d_o/(d_i·h_binnen) + R_f·d_o/d_i + d_o·ln(d_o/d_i)/(2·λ_wand) + R_f,buiten + 1/h_buiten' },
          { kind: 'law', name: 'Warmteoverdracht [W1]', formula: 'Q = U_o·A_o·ΔT_lm' },
          { kind: 'correlation', name: 'Filmcoëfficiënt binnenzijde, Dittus-Boelter [W7]', formula: 'Nu = 0,023·Re^0,8·Pr^0,4   (Re > 10 000)' },
          { kind: 'law', name: 'Vervuilingsgroei, Kern-Seaton [W3]', formula: 'R_f(t) = R_f∞·(1 − e^(−t/τ))' },
        ],
        wrong: [
          'Afzetting groeit aan: R_f stijgt en U_o daalt. Er is een hogere stoomtemperatuur nodig voor dezelfde warmte.',
          'De laag maakt de pijp nauwer. Bij gelijke flow stijgt de drukval ongeveer met 1/d⁵.',
          'Een lekkende pijp brengt procesmedium in het condensaat (of stoom in het proces).',
        ],
        now: ['rf', 'delta', 'deff', 'hin', 'u', 'velocity'],
      },
      'e101-mantel': {
        tag: 'E-101',
        name: 'E-101 mantelzijde (stoom)',
        what: 'Stoom condenseert op de buitenkant van de pijpen en geeft daarbij zijn verdampingswarmte af. De temperatuur waarbij dat gebeurt, ligt vast door de druk in de mantel.',
        laws: [
          { kind: 'law', name: 'Energiebalans condensatie [W4]', formula: 'Q = ṁ_stoom·r(T_s)' },
          { kind: 'law', name: 'Verzadigingslijn (Clausius-Clapeyron, IAPWS-IF97) [W5]', formula: 'T_s = T_sat(p_mantel)' },
          { kind: 'law', name: 'Verdampingswarmte [W6]', formula: 'r = h_g − h_f   (stoomtabel)' },
        ],
        wrong: [
          'Lucht en andere niet-condenseerbare gassen hopen zich op en verslechteren de condensatie. Ontluchten helpt.',
          'Als het condensaat niet weg kan, loopt de mantel vol en wordt het werkzame oppervlak kleiner.',
        ],
        now: ['pt102', 'ts', 'steam', 'q'],
      },
      p101: {
        tag: 'P-101',
        name: 'P-101 circulatiepomp',
        what: 'Deze centrifugaalpomp houdt het procesmedium in beweging door de gesloten kring: proces → P-101 → E-101 → proces.',
        laws: [
          { kind: 'law', name: 'Werkpunt: pompkromme = systeemkromme [W9]', formula: 'ρ·g·H₀·(1 − (V̇/V̇_max)²) = k_leiding·V̇² + ΔP_E-101(V̇)' },
          { kind: 'law', name: 'Drukval door wrijving, Darcy-Weisbach [W8]', formula: 'ΔP = n_pass·(f·L/d_eff + K)·ρ·v²/2' },
        ],
        wrong: [
          'Vervuiling in E-101 maakt de systeemkromme steiler. Het snijpunt schuift naar minder flow.',
          'Een versleten waaier verlaagt de pompkromme. Ook dan zakt de flow.',
          'Bij te lage zuigdruk treedt cavitatie op: geluid, trillingen en schade aan de waaier.',
        ],
        now: ['ft103', 'pump', 'pdt104'],
      },
      tv101: {
        tag: 'TV-101',
        name: 'TV-101 stoomregelklep',
        what: 'De regelklep laat stoom uit de 10 bar(a)-leiding naar de mantel. TIC-101 bepaalt de klepstand.',
        laws: [
          { kind: 'law', name: 'Klepvergelijking samendrukbaar medium (IEC 60534) [W10]', formula: 'ṁ = Kv·Y·√(ρ_ref·x·p_leiding·ρ₁/Δp_ref)/3600   met x = (p_leiding − p_mantel)/p_leiding' },
          { kind: 'law', name: 'Gesmoorde (kritische) stroming [W10]', formula: 'p_mantel < 0,55·p_leiding  →  ṁ hangt alleen af van de klepstand' },
        ],
        wrong: [
          'Tijdens gesmoorde stroming verandert de klepstand nauwelijks terwijl de vervuiling groeit. De klepstand is dus een laat signaal; PT-102 is het vroege signaal.',
          'Op 100 % is er geen regelreserve meer. Elke extra vervuiling laat TT-101 onder setpoint zakken.',
          'Een klep die vastzit of lekt, regelt niet meer zoals de regelaar verwacht.',
        ],
        now: ['valve', 'regime', 'steam', 'pt102'],
      },
      condenspot: {
        tag: '',
        name: 'Condenspot',
        what: 'De condenspot laat condensaat door en houdt stoom tegen, zodat de stoom in de mantel kan condenseren.',
        laws: [
          { kind: 'law', name: 'Massabalans mantel [W4]', formula: 'ṁ_condensaat = ṁ_stoom = Q/r' },
          { kind: 'assumption', name: 'In dit model', formula: 'Ideale condenspot: al het condensaat gaat direct weg' },
        ],
        wrong: [
          'Bij lage manteldruk (net na reinigen, of als de klep bijna dicht is) is er te weinig drukverschil om het condensaat af te voeren. De mantel loopt dan vol.',
          'Een defecte condenspot blaast stoom door: dat is energieverlies.',
        ],
        now: ['steam', 'pt102'],
      },
      tt105: {
        tag: 'TT-105',
        name: 'TT-105 inlaattemperatuur',
        what: 'Meet de temperatuur van het procesmedium vóór E-101.',
        laws: [
          { kind: 'law', name: 'Energiebalans proceszijde [W1]', formula: 'Q = ṁ·c_p·(T_uit − T_in)' },
        ],
        wrong: [
          'Een hogere inlaattemperatuur verlaagt de warmtevraag. Een lagere verhoogt hem.',
          'Een afwijkende meting misleidt je bij het beoordelen van de warmtebalans.',
        ],
        now: ['tt105', 'tt101', 'q'],
      },
      tt101: {
        tag: 'TT-101',
        name: 'TT-101 uitlaattemperatuur',
        what: 'Meet de temperatuur van het procesmedium na E-101. Dit is de gemeten waarde voor regelaar TIC-101.',
        laws: [
          { kind: 'law', name: 'Uitlaattemperatuur bij condenserende stoom [W1]', formula: 'T_uit = T_s − (T_s − T_in)·e^(−U_o·A_o/(ṁ·c_p))' },
        ],
        wrong: [
          'Staat TV-101 op 100 %, dan zakt TT-101 onder setpoint.',
          'TT-101 op setpoint zegt niets over de warmte: bij minder circulatie gaat er minder warmte naar het proces.',
        ],
        now: ['tt101', 'sp', 'q', 'ft103'],
      },
      tic101: {
        tag: 'TIC-101',
        name: 'TIC-101 temperatuurregelaar',
        what: 'Vergelijkt TT-101 met het setpoint en stuurt de stoomklep TV-101.',
        laws: [
          { kind: 'law', name: 'Benodigde stoomtemperatuur [W12]', formula: 'T_s,nodig = (SP − T_in·e^(−NTU))/(1 − e^(−NTU)),   NTU = U_o·A_o/(ṁ·c_p)' },
          { kind: 'assumption', name: 'In dit model', formula: 'Ideale regelaar, klepstand begrensd op 0–100 %' },
        ],
        wrong: [
          'Op 100 % is de regelaar verzadigd: hij vraagt meer dan de klep kan geven.',
          'Een echte PI-regelaar kan dan oplopen (windup) en reageert traag als de vraag weer daalt.',
        ],
        now: ['sp', 'tt101', 'valve'],
      },
      pt102: {
        tag: 'PT-102',
        name: 'PT-102 manteldruk',
        what: 'Meet de stoomdruk in de mantel. Die druk bepaalt de condensatietemperatuur.',
        laws: [
          { kind: 'law', name: 'Verzadigingslijn [W5]', formula: 'T_s = T_sat(p_mantel)' },
          { kind: 'law', name: 'Evenwicht klep en condensatie [W4]', formula: 'ṁ_klep(stand, p_leiding, p_mantel) = Q/r' },
        ],
        wrong: [
          'Een stijgende manteldruk bij een gelijkblijvend setpoint is het vroege signaal van vervuiling. De klepstand verandert in die fase nauwelijks.',
          'Een manteldruk onder 1 bar(a) kan problemen geven met de condensafvoer.',
        ],
        now: ['pt102', 'ts', 'valve', 'regime'],
      },
      ft103: {
        tag: 'FT-103',
        name: 'FT-103 circulatieflow',
        what: 'Meet de volumestroom door de circulatiekring en E-101.',
        laws: [
          { kind: 'law', name: 'Werkpunt pomp [W9]', formula: 'ΔP_pomp(V̇) = ΔP_systeem(V̇)' },
          { kind: 'law', name: 'Warmtevraag [W1]', formula: 'Q = ṁ·c_p·(SP − T_in)' },
        ],
        wrong: [
          'Vervuiling verlaagt de circulatie. Bij gelijk setpoint gaat er dan minder warmte naar het proces.',
          'In een nauwere pijp stroomt het medium sneller, ook als de flow daalt. Daardoor wordt h_binnen niet slechter.',
        ],
        now: ['ft103', 'velocity', 'q'],
      },
      pdt104: {
        tag: 'PDT-104',
        name: 'PDT-104 drukval over E-101',
        what: 'Meet het drukverschil tussen inlaat en uitlaat van de pijpzijde.',
        laws: [
          { kind: 'law', name: 'Darcy-Weisbach [W8]', formula: 'ΔP = n_pass·(f·L/d_eff + K)·ρ·v²/2   →   bij gelijke flow ∝ 1/d_eff⁵' },
        ],
        wrong: [
          'De drukval stijgt mee met de laagdikte: een goed signaal dat reinigen nodig is.',
          'Omdat de flow tegelijk zakt, stijgt de drukval minder dan je bij gelijke flow zou verwachten.',
        ],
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
