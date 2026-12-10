/*
 * Taaltabel, deel 2: het lesboek. Alle tekst van de hoofdstukken staat hier,
 * per taal. Een Engelse versie komt later als extra taal met dezelfde opbouw.
 *
 * Opbouw per hoofdstuk (index in de lijst = hoofdstuknummer):
 *   title, law {name, ref}       naam van de wet + verwijzing naar docs/wetten.md
 *   see, happens, lawText, do    basistekst (VaPro A): blokken, zonder formules
 *   rule                         hoogstens één eenvoudige formule in woorden
 *   lab                          teksten bij de mini-interactie (kind = welke)
 *   quiz [2]                     toetsvragen VaPro A
 *   deep, deepQuiz               Verdieping (VaPro B): formules, eenheden, rekenvoorbeeld
 *
 * Blokken: 'tekst' = alinea · {ul: [...]} = lijst · {note: '...'} = vergelijking uit
 * het dagelijks leven · {table: {head, rows}} · alleen in deep: {f: '...'} = formule
 * en {calc: [...]} = rekenvoorbeeld.
 * In tekst: **woord** = vet (een vakwoord dat de eerste keer wordt uitgelegd).
 * {naam} = getal uit het rekenmodel, ingevuld door de app (met eenheid).
 *
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HXLessons = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nl = [
    // -----------------------------------------------------------------
    // 0. Overzicht
    // -----------------------------------------------------------------
    {
      title: 'Wat doet een stoomverwarmde warmtewisselaar?',
      law: { name: 'Wet van behoud van energie (energiebalans)', ref: 'W1' },
      see: [
        'Op het DCS-scherm zie je E-101 in een kring. Pomp P-101 haalt vloeistof uit het proces, bijvoorbeeld uit de bodem van een kolom. De vloeistof gaat door E-101 en dan weer terug naar het proces.',
        'Een paar getallen doen er steeds toe:',
        { ul: [
          'TT-105: de temperatuur van de vloeistof die E-101 in gaat ({tin}).',
          'TT-101: de temperatuur van de vloeistof die E-101 uit komt. Die moet op het setpoint blijven ({sp}).',
          'FT-103: hoeveel vloeistof er per uur rondgaat.',
          'PT-102: de stoomdruk in E-101.',
          'TV-101: hoe ver de stoomklep openstaat.',
        ] },
      ],
      happens: [
        'Een **warmtewisselaar** brengt warmte van de ene stof naar de andere, zonder dat ze mengen.',
        'In E-101 stroomt de procesvloeistof door een bundel van {n} dunne pijpen. Om die pijpen heen zit de **mantel**: een grote buis vol stoom.',
        'De stoom raakt de koudere pijpen en **condenseert**: hij wordt weer water. Daarbij geeft hij veel warmte af. Dat water heet **condensaat**. De **condenspot** onderaan laat alleen het condensaat weg en houdt de stoom binnen.',
        '**TIC-101** is de **regelaar**: een automatische hand aan de stoomklep. Hij vergelijkt TT-101 met het **setpoint** (de gewenste temperatuur). Is het te koud, dan zet hij TV-101 verder open.',
        { note: 'Het lijkt op de verwarming thuis. De cv-ketel levert hete stoom of heet water, de radiator geeft de warmte af, en de thermostaat bepaalt hoeveel warmte erin gaat.' },
      ],
      lawText: [
        'Achter alles zit de **wet van behoud van energie**: energie gaat niet verloren en ontstaat niet uit het niets. Alle warmte die de stoom afgeeft, komt in de vloeistof terecht.',
        'Hoeveel warmte de vloeistof opneemt, hangt van twee dingen af: hoeveel vloeistof er langskomt, en hoeveel graden die warmer wordt.',
      ],
      rule: 'Warmte = hoeveelheid vloeistof × hoeveel graden die warmer wordt',
      do: [
        { ul: [
          'Kijk bij de start van je dienst naar de getallen samen, niet los van elkaar.',
          'Weet wat normaal is. Met een schone E-101 staat TV-101 rond {valve0} en PT-102 rond {pt0}.',
          'Schrijf afwijkingen op. Een langzame verandering over weken zie je alleen als je vergelijkt.',
        ] },
      ],
      lab: {
        kind: 'overzicht',
        title: 'Het DCS-beeld door de tijd',
        intro: 'Schuif door de dagen. Kijk welke getallen veranderen en welke niet. TT-101 blijft lang op setpoint, maar de andere getallen schuiven op.',
      },
      quiz: [
        {
          q: 'Wat doet de condenspot?',
          options: ['Hij regelt de temperatuur van het proces.', 'Hij laat condensaat weg en houdt stoom tegen.', 'Hij meet de stoomdruk in de mantel.'],
          answer: 1,
          why: 'De condenspot voert het condensaat af. De stoom blijft in de mantel, zodat hij daar zijn warmte kan afgeven.',
        },
        {
          q: 'FT-103 zakt. TT-105 en TT-101 blijven gelijk. Wat gebeurt er met de warmte die naar het proces gaat?',
          options: ['Die wordt minder.', 'Die blijft gelijk.', 'Die wordt meer.'],
          answer: 0,
          why: 'Er komt minder vloeistof langs, en die wordt even veel graden warmer. Dus gaat er minder warmte naar het proces.',
        },
      ],
      deep: [
        'De energiebalans aan de proceszijde [W1]:',
        { f: 'Q = ṁ · c_p · (T_uit − T_in)' },
        { ul: [
          'Q: warmtestroom in W (joule per seconde).',
          'ṁ: massastroom in kg/s = volumestroom × dichtheid.',
          'c_p: soortelijke warmte in J/(kg·K): de energie om 1 kg één graad warmer te maken.',
        ] },
        'Aan de stoomzijde geldt hetzelfde [W4]. Alle warmte komt uit condensatie:',
        { f: 'Q = ṁ_stoom · r' },
        'Hierin is r de verdampingswarmte in J/kg: de warmte die vrijkomt als 1 kg stoom water wordt (hoofdstuk 4).',
        'Rekenvoorbeeld, schone E-101 (dag 0):',
        { calc: [
          'ṁ = {ft0} ÷ 3600 × 850 kg/m³ = {m0}',
          'Q = {m0} × {cp} × ({sp} − {tin}) = {q0}',
          'ṁ_stoom = Q ÷ r = {q0} ÷ {r0} = {steam0}',
        ] },
        'De twee kanten moeten altijd kloppen. Klopt de balans op een echte installatie niet, dan zit er een meetfout, een lek of een verlies dat je over het hoofd ziet.',
      ],
      deepQuiz: {
        q: 'Op dag 150 is FT-103 {ft150} en TT-101 {tt150}. TT-105 is {tin}, ρ = 850 kg/m³ en c_p = {cp}. Hoeveel warmte gaat er naar het proces?',
        options: ['{q0}', '{q150x2}', '{q150}'],
        answer: 2,
        why: 'ṁ = {ft150} ÷ 3600 × 850 = {m150}. Q = {m150} × {cp} × ({tt150} − {tin}) = {q150}.',
      },
    },

    // -----------------------------------------------------------------
    // 1. Warmteoverdracht
    // -----------------------------------------------------------------
    {
      title: 'Hoe warmte van de stoom naar de vloeistof gaat',
      law: { name: 'Warmteoverdrachtsvergelijking (afkoelingswet van Newton)', ref: 'W1' },
      see: [
        'Kijk naar PT-102 en TT-101 samen. Op dag 0 staat PT-102 op {pt0}. De stoom in de mantel is dan {ts0}. Op dag 150 staat PT-102 op {pt150}, en de stoom is dan {ts150}.',
        'TT-101 is in beide gevallen ongeveer {sp}. Met een vuile E-101 is er dus veel hetere stoom nodig voor dezelfde temperatuur van het proces.',
      ],
      happens: [
        'Warmte stroomt altijd vanzelf van warm naar koud. Hoe groter het **temperatuurverschil** tussen stoom en vloeistof, hoe meer warmte er per seconde overgaat.',
        'De warmte moet door het **oppervlak** van de pijpen: de wand tussen stoom en vloeistof. E-101 heeft {area} pijpoppervlak. Meer oppervlak geeft meer warmte.',
        'Het derde getal heet de **warmtedoorgang U**: hoe gemakkelijk warmte door de wand en de lagen ernaast gaat. Een vuile pijp laat warmte slecht door. U wordt dan kleiner (hoofdstuk 2).',
        'Het oppervlak en U kan de regelaar niet veranderen. Hij kan alleen het temperatuurverschil groter maken: meer stoom in de mantel geeft een hogere druk en dus hetere stoom (hoofdstuk 4).',
        { note: 'Denk aan een pan op het fornuis. Een grotere pit (meer oppervlak) of een hogere vlam (meer temperatuurverschil) maakt het water sneller warm. Een aangekoekte bodem werkt juist tegen: dat is een kleinere U.' },
      ],
      lawText: [
        'Dit is de **warmteoverdrachtsvergelijking**, ook wel de afkoelingswet van Newton. De warmte die overgaat, is evenredig met het oppervlak en met het temperatuurverschil. U is de factor ertussen.',
      ],
      rule: 'Warmte = U × oppervlak × temperatuurverschil. Meer oppervlak of meer temperatuurverschil = meer warmte.',
      do: [
        { ul: [
          'Vergelijk PT-102 met wat normaal is. Een hogere PT-102 bij hetzelfde setpoint betekent: U is kleiner geworden, er werkt minder oppervlak, of er moet meer vloeistof worden opgewarmd.',
          'Denk aan het oppervlak. Een mantel die volloopt met condensaat, of lucht in de mantel, maakt het werkzame oppervlak kleiner. Op het scherm lijkt dat op vervuiling.',
          'Zet niet met de hand extra stoom bij. De regelaar doet dat al zolang hij kan.',
        ] },
      ],
      lab: {
        kind: 'warmte',
        title: 'Temperatuurverschil en oppervlak',
        intro: 'We houden de flow en U gelijk aan een schone E-101. Kies de manteldruk en het deel van het oppervlak dat werkt. Kijk wat er gebeurt met de warmte Q en met TT-101.',
        pressure: 'Manteldruk PT-102',
        area: 'Werkzaam oppervlak',
        x: 'manteldruk PT-102 [bar(a)]',
        y: 'warmte Q [kW]',
        full: '100 % oppervlak',
        chosen: 'gekozen oppervlak',
        need: 'nodig voor setpoint',
        lmtd: 'Gemiddeld temperatuurverschil',
      },
      quiz: [
        {
          q: 'De stoomdruk in de mantel gaat omhoog en verder blijft alles gelijk. Wat gebeurt er met de warmte naar de vloeistof?',
          options: ['Die wordt minder.', 'Die verandert niet.', 'Die wordt meer.'],
          answer: 2,
          why: 'Hogere druk geeft hetere stoom. Het temperatuurverschil wordt groter, dus er gaat meer warmte door de wand.',
        },
        {
          q: 'Een deel van de mantel staat vol condensaat. Waarom krijgt het proces minder warmte?',
          options: ['Er is minder oppervlak waar stoom kan condenseren.', 'Het condensaat is heter dan de stoom.', 'De pomp draait langzamer.'],
          answer: 0,
          why: 'Alleen waar stoom de pijpen raakt, komt er veel warmte vrij. Een deel dat onder water staat, telt bijna niet mee.',
        },
      ],
      deep: [
        'Voor een klein stukje pijp met oppervlak dA geldt [W1]:',
        { f: 'dQ = U · dA · (T_s − T)' },
        'Langs de pijp warmt de vloeistof op, dus het verschil T_s − T wordt kleiner. Met dQ = ṁ·c_p·dT en integreren over de hele lengte volgt:',
        { f: 'ln((T_s − T_in) / (T_s − T_uit)) = U·A / (ṁ·c_p)   →   T_uit = T_s − (T_s − T_in) · e^(−U·A/(ṁ·c_p))' },
        'Daaruit volgt de bekende vorm met het logaritmisch gemiddelde temperatuurverschil:',
        { f: 'Q = U · A · ΔT_lm,   ΔT_lm = (ΔT_1 − ΔT_2) / ln(ΔT_1 / ΔT_2)' },
        { ul: [
          'U in W/(m²·K), betrokken op het buitenoppervlak van de pijpen.',
          'A = N · π · d_o · L in m² ({n} pijpen van 25 mm, {len} lang: {area}).',
          'ΔT_1 = T_s − T_in en ΔT_2 = T_s − T_uit in K.',
        ] },
        'Rekenvoorbeeld, dag 0:',
        { calc: [
          'ΔT_1 = {ts0} − {tin} = {dT1_0}',
          'ΔT_2 = {ts0} − {sp} = {dT2_0}',
          'ΔT_lm = ({dT1_0} − {dT2_0}) / ln({dT1_0} / {dT2_0}) = {lmtd0}',
          'Q = {u0} × {area} × {lmtd0} = {q0}',
        ] },
        'Op dag 150 is U gezakt naar {u150}. Om toch genoeg warmte over te dragen, moet ΔT_lm stijgen naar {lmtd150}. Dat kan alleen met hetere stoom: {ts150}.',
      ],
      deepQuiz: {
        q: 'Waarom rekent men met ΔT_lm en niet met het gewone gemiddelde van ΔT_1 en ΔT_2?',
        options: ['Omdat stoom een gas is.', 'Omdat het temperatuurverschil langs de pijp volgens een e-macht afneemt, niet rechtlijnig.', 'Omdat U langs de pijp verandert.'],
        answer: 1,
        why: 'De vloeistof warmt eerst snel op en daarna langzamer. Het verschil daalt dus volgens een e-macht, en daarvoor is het logaritmisch gemiddelde het juiste gemiddelde. U nemen we in dit model juist constant over de lengte.',
      },
    },

    // -----------------------------------------------------------------
    // 2. Weerstanden in serie
    // -----------------------------------------------------------------
    {
      title: 'Waar de warmte wordt tegengehouden',
      law: { name: 'Weerstanden in serie (wet van Fourier)', ref: 'W2' },
      see: [
        'De vervuiling zelf zie je niet op het scherm. Je ziet het gevolg: PT-102 loopt op, week na week, bij hetzelfde setpoint.',
        'In de simulator laat de doorsnede van één pijp zien wat er binnenin gebeurt: een bruine laag op de wand, die steeds dikker wordt.',
      ],
      happens: [
        'De warmte uit de stoom moet door een reeks lagen, één voor één:',
        { ul: [
          'de **stoomfilm**: een dun laagje condensaat op de buitenkant van de pijp;',
          'een dun laagje vuil aan de stoomkant (klein bij schone stoom);',
          'de stalen **pijpwand**;',
          'de **vuillaag** aan de binnenkant: afzetting uit het proces;',
          'de **vloeistoffilm**: een dun, trager stromend laagje vloeistof langs de wand.',
        ] },
        'Elke laag is een **weerstand**: iets dat de warmte afremt. De weerstanden tellen op.',
        'Bij een schone pijp is de vloeistoffilm de grootste weerstand: {shareIn0} van het totaal. Na 150 dagen is de vuillaag {shareDep150} van het totaal. Die laag werkt als een isolatiedeken.',
        { note: 'Denk aan kleding: een T-shirt, een trui en een jas. Elke laag houdt warmte vast. Trek je een dikke jas aan, dan maakt het dunne T-shirt bijna niets meer uit. De vuillaag is die dikke jas.' },
      ],
      lawText: [
        'Dit heet **weerstanden in serie**. Het werkt net als elektrische weerstanden achter elkaar. Door elke laag gaat de warmte volgens de **wet van Fourier**: een dikkere laag, of een materiaal dat slecht geleidt, geeft meer weerstand.',
      ],
      rule: 'Totale weerstand = alle lagen bij elkaar opgeteld. U = 1 ÷ totale weerstand.',
      do: [
        { ul: [
          'Je kunt de vuillaag niet zien. Volg daarom de trend van PT-102 en vergelijk met het begin na de laatste reiniging.',
          'Houd de stoomkant schoon: ontlucht de mantel zoals de procedure voorschrijft. Lucht vormt ook een isolerende laag.',
          'Een betere stoomkant helpt weinig zodra de vuillaag de grootste weerstand is. Dan helpt alleen reinigen aan de proceskant.',
        ] },
      ],
      lab: {
        kind: 'weerstand',
        title: 'De weerstanden op een rij',
        intro: 'Schuif door de dagen. De balk laat zien hoe groot elke weerstand is. Kijk hoe de vuillaag de rest wegdrukt.',
        inside: 'Vloeistoffilm',
        foulingInside: 'Vuillaag binnen',
        wall: 'Pijpwand',
        foulingOutside: 'Vuil stoomkant',
        outside: 'Stoomfilm',
        total: 'Totale weerstand',
        aria: 'Gestapelde balk met de vijf warmteweerstanden',
      },
      quiz: [
        {
          q: 'Wat gebeurt er met U als de vuillaag dikker wordt?',
          options: ['U wordt kleiner.', 'U wordt groter.', 'U blijft gelijk.'],
          answer: 0,
          why: 'Een dikkere laag is meer weerstand. U is 1 gedeeld door de totale weerstand, dus U daalt.',
        },
        {
          q: 'Na 150 dagen is de vuillaag de grootste weerstand. Wat helpt dan het meest?',
          options: ['Meer stoom geven.', 'De condenspot vervangen.', 'De pijpen reinigen.'],
          answer: 2,
          why: 'Alleen reinigen haalt de grootste weerstand weg. Meer stoom vangt het tijdelijk op, tot de klep op 100 % staat.',
        },
      ],
      deep: [
        'Een pijpwand is gebogen; daardoor telt de kromming mee. Betrokken op het buitenoppervlak A_o [W2]:',
        { f: '1/U_o = d_o/(d_i·h_binnen) + R_f·d_o/d_i + d_o·ln(d_o/d_i)/(2·λ_wand) + R_f,buiten + 1/h_buiten' },
        { ul: [
          'h in W/(m²·K): filmcoëfficiënt, hoe goed een stromende film warmte doorgeeft.',
          'R_f in m²·K/W: vervuilingsweerstand.',
          'λ in W/(m·K): warmtegeleiding van het materiaal.',
          'd_o/d_i: de binnenkant is kleiner dan de buitenkant, dus weerstanden aan de binnenkant tellen zwaarder.',
        ] },
        'De vuillaag is zelf ook een cilinder. Zo hangen dikte δ en R_f samen [W3]:',
        { f: 'R_f = d_i · ln(d_i/d_eff) / (2·λ_vuil),   δ = (d_i − d_eff)/2' },
        'Rekenvoorbeeld, dag 150:',
        { calc: [
          'R_f · d_o/d_i = {rf150} × 25/21 = {rdep150}',
          '1/U_o = {rtot150}   →   U_o = {u150}',
          'aandeel vuillaag = {rdep150} ÷ {rtot150} = {shareDep150}',
        ] },
        'Opvallend: h_binnen stijgt iets ({hin0} → {hin150}), omdat de vloeistof in de nauwere pijp sneller stroomt [W7]. Dat weegt lang niet op tegen de vuillaag.',
      ],
      deepQuiz: {
        q: 'Schoon is 1/U_o = {rtot0}. Er komt een vuillaag bij met R_f · d_o/d_i = 1,00·10⁻³ m²K/W. Wat wordt U_o?',
        options: ['{u0}: de vuillaag verandert U niet.', '{uPlus1}', '{uMinus}: U min 1 000.'],
        answer: 1,
        why: '1/U_o = {rtot0} + 1,00·10⁻³ = {rtotPlus1}, dus U_o = {uPlus1}. Weerstanden tel je op; U zelf niet.',
      },
    },

    // -----------------------------------------------------------------
    // 3. Vervuiling (Kern-Seaton plus lineaire groei)
    // -----------------------------------------------------------------
    {
      title: 'Vervuiling: een deel spoelt weg, een deel groeit door',
      law: { name: 'Vervuilingsmodel van Kern en Seaton, met lineaire groei', ref: 'W3' },
      see: [
        'PT-102 stijgt in de eerste weken na het reinigen snel: van {pt0} op dag 0 naar {pt30} op dag 30. Daarna gaat het wat langzamer, maar het stopt niet: {pt60} op dag 60 en {pt90} op dag 90.',
        'In de doorsnede van de pijp in de simulator zie je hetzelfde. De laag wordt eerst snel dikker. Daarna groeit hij rustig en gestaag door.',
      ],
      happens: [
        '**Vervuiling** (in het Engels: fouling) is vaste stof die zich op de wand afzet. Denk aan kalk, cokes, polymeer of roest uit het proces.',
        'Het vuil bestaat uit twee soorten. Een deel is zacht. Daar slaat steeds nieuw vuil van neer, en de stroming spoelt een deel weer weg.',
        'Bij dat zachte deel houdt een dunne laag bijna alles vast. Hoe dikker de laag, hoe meer de stroming eraf haalt. Na een tijd zijn aangroei en afspoelen in evenwicht.',
        'Het andere deel is hard, zoals kristallen of ketelsteen. Dat zit vast aan de wand en spoelt niet weg. Het groeit elke dag een beetje, zolang je niet reinigt.',
        { note: 'Denk aan een plat dak in de winter. Verse sneeuw waait er voor een deel weer af: die laag wordt niet eindeloos dik. Maar het ijs dat eronder aanvriest blijft liggen en wordt elke nacht dikker.' },
      ],
      lawText: [
        'Dit is het **model van Kern en Seaton**, met een rechte lijn erbij. Het zachte deel groeit naar een eindwaarde. Na één **tijdconstante** (hier {tau}) zit het op 63 % daarvan.',
        'Het harde deel groeit met een vaste snelheid door: elke dag evenveel. Daarom blijft de totale laag groeien. Alleen reinigen haalt hem weg.',
      ],
      rule: 'Vuillaag = zacht deel (spoelt deels weg) + hard deel (groeit door)',
      do: [
        { ul: [
          'Verwacht in de eerste weken na het reinigen de grootste verandering. Daarna gaat het langzamer, maar het gaat door.',
          'Reken er niet op dat de vervuiling vanzelf stopt. Het harde deel groeit door tot je reinigt. Ook met minder doorzet komt het reinigen er dus toch.',
          'Vergelijk na een reiniging het nieuwe begin met het vorige. Komt PT-102 niet terug op het oude niveau, dan is er niet goed gereinigd of is er iets anders aan de hand.',
          'Verandert het proces (andere voeding, andere temperatuur, minder flow), dan kan de vervuiling sneller gaan. Meld zo’n verandering.',
        ] },
      ],
      lab: {
        kind: 'vervuiling',
        title: 'De groei van de vuillaag',
        intro: 'Schuif door de dagen. De doorgetrokken lijn is het model: zacht en hard deel samen. De stippellijn is alleen het zachte deel, dat naar een eindwaarde gaat.',
        x: 'dagen sinds reinigen',
        y: 'R_f [10⁻³ m²K/W]',
        end: 'eindwaarde zacht deel R_f∞',
        linear: 'alleen zacht deel',
        pctEnd: 'Deel dat hard is',
        rateNow: 'Groeisnelheid nu (start = 100 %)',
      },
      quiz: [
        {
          q: 'Waarom blijft de vuillaag groeien, ook na maanden?',
          options: ['Omdat de stroming steeds minder wegspoelt.', 'Omdat een deel van het vuil hard is: dat spoelt niet weg en groeit door.', 'Omdat de pijp al helemaal dicht zit.'],
          answer: 1,
          why: 'Het zachte deel komt in evenwicht tussen aangroei en afspoelen. Het harde deel, zoals kristallen, zit vast en groeit elke dag een beetje.',
        },
        {
          q: 'Wanneer stijgt PT-102 het snelst?',
          options: ['In de eerste weken na het reinigen.', 'Vlak voordat TV-101 op 100 % komt.', 'Elke week evenveel.'],
          answer: 0,
          why: 'Een schone wand vangt het vuil het snelst. Daarna komt het zachte deel in evenwicht en groeit alleen het harde deel nog door.',
        },
      ],
      deep: [
        'De groei is de som van twee termen [W3]. Voor het zachte deel schrijven Kern en Seaton de groei als verschil van aangroei en afspoelen. De afspoeling is evenredig met de laag zelf:',
        { f: 'dR_zacht/dt = φ_aangroei − R_zacht/τ' },
        'Het harde deel spoelt niet weg en groeit met een vaste snelheid k. Samen geeft dat:',
        { f: 'R_f(t) = R_f∞ · (1 − e^(−t/τ)) + k · t' },
        { ul: [
          'R_f∞: eindwaarde van het zachte deel, hier {rfInf}.',
          'τ: tijdconstante, hier {tau}.',
          'k: groeisnelheid van het harde deel, hier {kLin}.',
          'Groeisnelheid: R_f∞/τ · e^(−t/τ) + k. Aan het begin is dat {rate0}, na lange tijd alleen nog k.',
        ] },
        'Rekenvoorbeeld na één tijdconstante (t = τ = {tau}):',
        { calc: [
          'R_f = {rfInf} × (1 − e^(−1)) + {kLin} × {tau} = {rfTau}',
          'd_eff = d_i · e^(−2·R_f·λ_vuil/d_i) = {diM} × e^(−2 × {rfTau} × {lambdaDep} / {diM}) = {deffTau}',
          'δ = (d_i − d_eff)/2 = {deltaTau}',
        ] },
        'Zonder de rechte lijn zou de laag naar R_f∞ gaan en daar blijven. Dan zou minder doorzet het reinigen voorgoed overbodig maken. Dat klopt niet met de praktijk: harde afzetting groeit door.',
        'In dit model hangt R_f alleen af van de tijd sinds het reinigen. In werkelijkheid hangen aangroei en afspoelen ook af van de wandtemperatuur, de snelheid en de samenstelling van het proces.',
      ],
      deepQuiz: {
        q: 'Het zachte deel zit na twee tijdconstanten (dag 120) op 86 % van R_f∞. Hoe groeit R_f daarna nog?',
        options: ['Niet meer: R_f is bijna op zijn eindwaarde.', 'Vooral met k, het harde deel: elke dag evenveel.', 'Steeds sneller.'],
        answer: 1,
        why: 'De term R_f∞·(1 − e^(−t/τ)) groeit dan nog maar weinig. De term k·t groeit elke dag met k: die bepaalt nu de groei.',
      },
    },

    // -----------------------------------------------------------------
    // 4. Verzadigingslijn
    // -----------------------------------------------------------------
    {
      title: 'Stoomdruk en temperatuur horen bij elkaar',
      law: { name: 'Verzadigingslijn (Clausius-Clapeyron)', ref: 'W5' },
      see: [
        'PT-102 meet de druk in de mantel. Het scherm toont bar(a): de **absolute druk**, gemeten vanaf vacuüm. 1 bar(a) is ongeveer de druk van de buitenlucht.',
        'Op dag 0 staat PT-102 op {pt0}. De stoom condenseert dan bij {ts0}. Op dag 150 is het {pt150}, en de stoom condenseert bij {ts150}.',
      ],
      happens: [
        'In de mantel zijn stoom en condensaat samen aanwezig. De stoom heet dan **verzadigd**. Bij verzadigde stoom horen druk en temperatuur vast bij elkaar: ken je de één, dan ken je de ander.',
        'Daarom regelt TIC-101 de temperatuur via de druk. Meer stoom in de mantel geeft een hogere druk, dus hetere stoom, dus meer warmte naar het proces.',
        'In de stoomleiding staat {header}. Daar hoort {tsHeader} bij. Heter dan dat kan de stoom in E-101 nooit worden.',
        { note: 'Denk aan een snelkookpan. Het deksel houdt de druk vast, en daardoor kookt het water pas boven 100 °C. Daarom is het eten sneller gaar.' },
      ],
      lawText: [
        'De **verzadigingslijn** geeft bij elke druk de temperatuur waarbij water kookt en stoom condenseert. De wet erachter heet **Clausius-Clapeyron**: hoe hoger de druk, hoe hoger het kookpunt.',
        'De lijn loopt steeds vlakker. Bij hoge druk levert een extra bar minder graden op dan bij lage druk.',
        'Nog iets: bij hogere druk geeft elke kilo stoom iets minder warmte af. De **verdampingswarmte** (de warmte die vrijkomt als stoom weer water wordt) daalt van {r1atm} bij de druk van de buitenlucht naar {rHeader} bij {header}.',
      ],
      rule: 'Hogere stoomdruk = hogere stoomtemperatuur',
      do: [
        { ul: [
          'Lees PT-102 als een thermometer: de manteldruk vertelt hoe heet de stoom is.',
          'Een stijgende PT-102 bij hetzelfde setpoint betekent dat E-101 slechter warmte doorgeeft. Het is het vroegste signaal van vervuiling.',
          'Komt PT-102 dicht bij de druk in de stoomleiding, dan raakt de reserve op (hoofdstuk 5 en 8).',
          'Is PT-102 lager dan de druk in het condensaatsysteem, dan kan het condensaat niet weg en loopt de mantel vol.',
        ] },
      ],
      lab: {
        kind: 'verzadiging',
        title: 'De verzadigingslijn',
        intro: 'Kies een manteldruk. De dichte stip laat zien bij welke temperatuur de stoom condenseert. De open stippen zijn PT-102 op dag 0 en dag 150 in de simulator.',
        pressure: 'Manteldruk PT-102',
        x: 'druk [bar(a)]',
        y: 'temperatuur [°C]',
        d0: 'dag 0',
        d150: 'dag 150',
        header: 'leiding',
        latent: 'Verdampingswarmte r',
      },
      quiz: [
        {
          q: 'PT-102 stijgt van {pt0} naar {pt150}. Wat doet de temperatuur van de stoom in de mantel?',
          options: ['Die blijft gelijk.', 'Die stijgt.', 'Die daalt.'],
          answer: 1,
          why: 'Bij verzadigde stoom horen druk en temperatuur bij elkaar. Een hogere druk betekent hetere stoom: van {ts0} naar {ts150}.',
        },
        {
          q: 'Waarom kan de stoom in E-101 niet heter worden dan {tsHeader}?',
          options: ['Omdat de condenspot dat tegenhoudt.', 'Omdat TT-101 dat begrenst.', 'Omdat de manteldruk niet hoger kan worden dan de druk in de stoomleiding.'],
          answer: 2,
          why: 'Stoom stroomt alleen van hoge naar lage druk. De mantel komt dus nooit boven {header}, en daar hoort {tsHeader} bij.',
        },
      ],
      deep: [
        'Clausius-Clapeyron geeft de helling van de verzadigingslijn [W5]:',
        { f: 'dp/dT = r / (T · (v_g − v_f))' },
        { ul: [
          'r: verdampingswarmte in J/kg.',
          'T: absolute temperatuur in K.',
          'v_g, v_f: soortelijk volume van stoom en van water in m³/kg.',
        ] },
        'Water neemt veel minder ruimte in dan stoom (v_f ≪ v_g). Behandel je de stoom als ideaal gas (v_g = R·T/p) en neem je r constant, dan kun je integreren:',
        { f: 'ln(p_2/p_1) = (r/R) · (1/T_1 − 1/T_2)' },
        'Rekenvoorbeeld: van het kookpunt bij 1,013 bar(a) (373,15 K) naar {header}.',
        { calc: [
          'R = 461,5 J/(kg·K),  r = {r1atmJ}',
          '1/T_2 = 1/373,15 − ln({headerNum}/1,013) × 461,5 / {r1atmNum}',
          'T_2 ≈ {ccT10}   (nauwkeurig: {tsHeader})',
        ] },
        'Het model gebruikt de nauwkeurige formule uit de stoomtabelnorm IAPWS-IF97 [W5] en een IF97-tabel voor r [W6]. Clausius-Clapeyron met een constante r zit er hier {ccErr} naast, omdat r in werkelijkheid daalt met de druk.',
      ],
      deepQuiz: {
        q: 'Hoe verandert de verdampingswarmte r als PT-102 stijgt van {pt0} naar {pt150}?',
        options: ['r stijgt.', 'r blijft gelijk.', 'r daalt: van {r0} naar {r150}.'],
        answer: 2,
        why: 'Bij hogere druk lijken water en stoom meer op elkaar, dus kost verdampen minder energie. Bij het kritieke punt (220,6 bar) is r nul. Voor dezelfde warmte is daarom iets meer stoom nodig.',
      },
    },

    // -----------------------------------------------------------------
    // 5. Stoomklep: kritische stroming
    // -----------------------------------------------------------------
    {
      title: 'De stoomklep: eerst bijna stil, daarna snel naar 100 %',
      law: { name: 'Kritische (gesmoorde) stroming door een klep', ref: 'W10' },
      see: [
        'In de eerste weken na het reinigen beweegt TV-101 bijna niet. Hij staat rond {valve0} en zakt zelfs iets, naar {valveMin}. Toch stijgt PT-102 in die tijd van {pt0} naar {ptCrit}.',
        'Daarna verandert het beeld. TV-101 loopt op: {valve90} op dag 90, {valve120} op dag 120. Op dag {day100} staat hij op 100 %.',
      ],
      happens: [
        'Stoom stroomt door de klep van hoge druk (de leiding, {header}) naar lagere druk (de mantel). Zolang de druk in de mantel laag is, haalt de stoom in de klepopening de hoogst mogelijke snelheid: de geluidssnelheid. Dat heet **kritische stroming** (of gesmoorde stroming).',
        'Bij kritische stroming maakt de druk in de mantel niet uit. Hoeveel stoom erdoor gaat, hangt alleen af van hoe ver de klep openstaat. Dat geldt zolang de manteldruk onder ongeveer de helft van de leidingdruk blijft: hier {ptCrit}.',
        'In die fase is er ongeveer even veel stoom nodig. Daarom blijft de klep bijna stil, terwijl PT-102 wel stijgt. Hij zakt zelfs iets, omdat de flow daalt en er wat minder warmte nodig is (hoofdstuk 7).',
        'Komt PT-102 boven {ptCrit}, dan wordt de stroming **subkritisch**. Nu duwt de mantel terug. Het drukverschil over de klep wordt kleiner, en per procent klepopening gaat er minder stoom door. De regelaar moet de klep verder openen voor dezelfde stoom.',
        'Hoe dichter PT-102 bij {header} komt, hoe kleiner het drukverschil. Daarom loopt de klep aan het eind steeds sneller op.',
        { note: 'Denk aan water dat over een stuw in een sloot stroomt. Zolang het water achter de stuw lager staat dan de rand, stroomt er even veel over, hoe laag het daar ook staat. Komt het water achter de stuw boven de rand, dan remt het de stroming af.' },
      ],
      lawText: [
        'Dit is de wet van de **kritische stroming** van een gas door een vernauwing: onder een bepaalde tegendruk neemt de stroming niet meer toe. De klepvergelijking uit de norm IEC 60534 beschrijft beide gebieden.',
      ],
      rule: 'Manteldruk onder 0,55 × leidingdruk: de stoom hangt alleen af van de klepstand. Daarboven: minder drukverschil = minder stoom per procent klepopening.',
      do: [
        { ul: [
          'Gebruik de klepstand niet als vroeg signaal van vervuiling. In de eerste weken zegt hij bijna niets. Kijk naar PT-102.',
          'Komt PT-102 boven {ptCrit}, houd TV-101 dan extra in de gaten: vanaf nu loopt hij op.',
          'Loopt TV-101 richting 100 %, meld het dan op tijd. Daarna is er geen regelreserve meer (hoofdstuk 8).',
          'Een lagere druk in de stoomleiding heeft hetzelfde effect als een hogere manteldruk: minder drukverschil over de klep.',
        ] },
      ],
      lab: {
        kind: 'klep',
        title: 'Kritisch en subkritisch',
        intro: 'Schuif door de dagen. De eerste grafiek laat zien hoeveel stoom de klep maximaal doorlaat (100 % open) bij elke manteldruk, en hoeveel stoom er nodig is. De klepstand is nodig gedeeld door maximaal. De tweede grafiek toont de klepstand over de dagen.',
        x: 'manteldruk PT-102 [bar(a)]',
        y: 'stoom [kg/h]',
        cap: 'maximaal (100 % open)',
        need: 'nodig',
        crit: 'kritisch',
        sub: 'subkritisch',
        valveTitle: 'klepstand TV-101 [%]',
        dayAxis: 'dag',
        capNow: 'Maximaal bij 100 % open',
        needNow: 'Stoom nodig',
        aria: 'Maximale stoomstroom door de klep tegen de manteldruk, met het werkpunt van vandaag',
        ariaValve: 'Klepstand TV-101 over de dagen',
      },
      quiz: [
        {
          q: 'De vervuiling groeit terwijl de stroming door de klep kritisch is. Wat zie je aan TV-101?',
          options: ['Hij beweegt bijna niet.', 'Hij gaat snel open.', 'Hij gaat dicht tot 0 %.'],
          answer: 0,
          why: 'Bij kritische stroming hangt de stoomstroom alleen af van de klepstand. Er is ongeveer even veel stoom nodig, dus de klep blijft bijna stil. PT-102 stijgt wel.',
        },
        {
          q: 'Waarom gaat TV-101 aan het eind steeds sneller open?',
          options: ['Omdat de pomp harder gaat draaien.', 'Omdat het drukverschil over de klep steeds kleiner wordt.', 'Omdat de stoom kouder wordt.'],
          answer: 1,
          why: 'PT-102 komt steeds dichter bij de leidingdruk. Met minder drukverschil gaat er per procent klepopening minder stoom door, dus moet de klep verder open.',
        },
      ],
      deep: [
        'De klepvergelijking voor een samendrukbaar medium (IEC 60534-2-1) [W10]:',
        { f: 'ṁ = Kv · Y · √(ρ_ref · x · p_1 · ρ_1 / Δp_ref) / 3600,   x = (p_1 − p_2) / p_1' },
        { ul: [
          'Kv in m³/h: klepcapaciteit, hier {kvMax} bij 100 % open (lineair met de stand).',
          'p_1: leidingdruk, p_2: manteldruk.',
          'ρ_1: dichtheid van de stoom vóór de klep, uit de ideale gaswet [W11].',
          'Y = 1 − x/(3·x_k): expansiefactor.',
          'x_k = {xk}: kritische drukverhouding.',
        ] },
        'Is x ≥ x_k, dan rekent de formule met x = x_k: de stroming is gesmoord. Met x_k = {xk} is dat zo zolang p_2 ≤ (1 − {xk}) · p_1 = {ptCrit}.',
        'Rekenvoorbeeld:',
        { calc: [
          'Dag 0:   x = ({headerNum} − {pt0num}) / {headerNum} = {x0} ≥ {xk}  →  kritisch',
          '         maximaal bij 100 % = {cap0};  nodig = Q/r = {steam0}',
          '         klepstand = {steam0} ÷ {cap0} = {valve0}',
          'Dag 150: x = {x150} < {xk}  →  subkritisch',
          '         maximaal bij 100 % = {cap150}: de klep staat op 100 % en TT-101 haalt {tt150}',
        ] },
      ],
      deepQuiz: {
        q: 'Stel: de leidingdruk is 8 bar(a) in plaats van {header}. Vanaf welke manteldruk wordt de stroming subkritisch?',
        options: ['{pCrit8wrong}', '{ptCrit}', '{pCrit8}'],
        answer: 2,
        why: 'p_2 = (1 − {xk}) × 8 bar(a) = {pCrit8}.',
      },
    },

    // -----------------------------------------------------------------
    // 6. Drukval (Darcy-Weisbach)
    // -----------------------------------------------------------------
    {
      title: 'Drukval: waarom een iets nauwere pijp veel meer weerstand geeft',
      law: { name: 'Wet van Darcy-Weisbach', ref: 'W8' },
      see: [
        'PDT-104 meet het drukverschil tussen de inlaat en de uitlaat van de pijpen. Schoon is dat {pdt0}. Na 150 dagen is het {pdt150}.',
        'De vuillaag is dan maar {delta150} dik, in een pijp van {di}. Toch stijgt de drukval duidelijk.',
      ],
      happens: [
        '**Drukval** is de druk die de vloeistof verliest door wrijving langs de wand. De pomp moet die druk leveren.',
        'Een vuillaag maakt de pijp nauwer. In een nauwere pijp moet dezelfde hoeveelheid vloeistof sneller stromen. En sneller stromen kost veel meer druk: twee keer zo snel is ongeveer vier keer zoveel drukval.',
        'Bij dezelfde flow geeft een pijp die 10 % nauwer is ongeveer 70 % meer drukval. Op dag 150 is de pijp {narrowPct} nauwer. Bij gelijke flow zou de drukval dan {pdtFactorSame} zo groot zijn: {pdtSame150}.',
        'Dat PDT-104 maar tot {pdt150} stijgt, komt doordat de flow tegelijk zakt (hoofdstuk 7).',
        { note: 'Denk aan drinken door een rietje. Door een dun rietje zuigen kost veel meer moeite dan door een dik, ook al is het verschil klein. Of denk aan een tuinslang die van binnen dichtslibt.' },
      ],
      lawText: [
        'Dit is de wet van **Darcy-Weisbach**: de drukval groeit met de lengte van de pijp en met het kwadraat van de snelheid, en wordt kleiner bij een grotere diameter. Omdat de snelheid zelf ook van de diameter afhangt, telt de diameter heel zwaar mee.',
      ],
      rule: 'Bij dezelfde flow: drukval ∼ 1 ÷ diameter⁵. Iets nauwer = veel meer drukval.',
      do: [
        { ul: [
          'Volg PDT-104 als maat voor de laag in de pijpen. Dit signaal komt direct van de vernauwing.',
          'Kijk altijd naar PDT-104 en FT-103 samen. Een stijgende PDT-104 bij een dalende flow wijst op een vernauwing. Dalen ze allebei, dan levert de pomp minder.',
          'Een plotselinge sprong in PDT-104 wijst eerder op een verstopping, bijvoorbeeld door vuil of een losgeraakt stuk, dan op langzame vervuiling.',
        ] },
      ],
      lab: {
        kind: 'drukval',
        title: 'Een iets nauwere pijp',
        intro: 'Kies de dikte van de laag. De flow blijft gelijk aan de schone flow ({ft0}). Kijk hoe hard de drukval stijgt.',
        delta: 'Laagdikte δ',
        dp: 'Drukval bij gelijke flow',
        factor: 'Keer zo groot als schoon',
        rule: 'Vuistregel (d_i/d_eff)⁵',
        x: 'laagdikte δ [mm]',
        y: 'drukval [bar]',
        ref150: 'dag 150',
      },
      quiz: [
        {
          q: 'De pijp wordt door vuil iets nauwer. Wat gebeurt er met de drukval bij dezelfde flow?',
          options: ['Hij wordt een klein beetje groter.', 'Hij wordt kleiner.', 'Hij wordt veel groter.'],
          answer: 2,
          why: 'De vloeistof moet sneller stromen, en de drukval groeit met het kwadraat van de snelheid. Bij dezelfde flow groeit hij ongeveer met 1 ÷ diameter⁵.',
        },
        {
          q: 'PDT-104 stijgt en FT-103 daalt. Wat is de meest logische oorzaak?',
          options: ['Een vernauwing in de pijpen van E-101.', 'Een versleten pompwaaier.', 'Een lekkende condenspot.'],
          answer: 0,
          why: 'Een vernauwing geeft meer weerstand: meer drukval over E-101 en minder flow. Een zwakkere pomp geeft minder flow én minder drukval.',
        },
      ],
      deep: [
        'Darcy-Weisbach voor n_pass doorgangen, met een extra verlies K per doorgang (instroom, uitstroom en keerkamer) [W8]:',
        { f: 'ΔP = n_pass · (f · L/d + K) · ρ · v²/2' },
        { ul: [
          'f: wrijvingsfactor (Swamee-Jain bij turbulente stroming, 64/Re bij laminaire).',
          'L = {len}, d = d_eff, ρ = 850 kg/m³.',
          'v = V̇ / (N/n_pass · π·d²/4): snelheid in de pijp in m/s.',
          'Re = ρ·v·d/μ: het Reynoldsgetal. Boven ongeveer 4 000 is de stroming turbulent.',
        ] },
        'Bij gelijke flow is v ∝ 1/d², dus v² ∝ 1/d⁴. Samen met de factor L/d geeft dat:',
        { f: 'ΔP_wrijving ∝ f / d⁵' },
        'Rekenvoorbeeld:',
        { calc: [
          'Dag 0:   v = {v0}, Re = {re0}  →  turbulent',
          'Dag 150: d_i/d_eff = {di} ÷ {deff150} = {dRatio};  ({dRatio})⁵ = {dRatio5}',
          'Model, gelijke flow: {pdt0} → {pdtSame150} (× {pdtFactorSameNum})',
        ] },
        'Het model komt iets lager uit dan de vuistregel. De K-verliezen gaan met 1/d⁴ in plaats van 1/d⁵, en f verandert een beetje mee.',
      ],
      deepQuiz: {
        q: 'Hoeveel keer zo groot wordt de wrijvingsdrukval bij dezelfde flow als d 20 % kleiner wordt (f gelijk)?',
        options: ['ongeveer 1,25 ×', 'ongeveer 3 ×', 'ongeveer 2 ×'],
        answer: 1,
        why: '1 ÷ 0,8⁵ = 3,05.',
      },
    },

    // -----------------------------------------------------------------
    // 7. Pomp en leiding
    // -----------------------------------------------------------------
    {
      title: 'Pomp en leiding: waarom de circulatie zakt',
      law: { name: 'Werkpunt: pompkromme = systeemkromme (energiebalans van de kring)', ref: 'W9' },
      see: [
        'FT-103 zakt in 150 dagen van {ft0} naar {ft150}: {ftDrop} minder. Aan de pomp is niets veranderd.',
        'Het drukverschil over P-101 stijgt juist: van {pump0} naar {pump150}. De pomp maakt meer druk, maar levert minder flow.',
      ],
      happens: [
        'P-101 is een **centrifugaalpomp**. Zo’n pomp levert minder flow naarmate hij meer druk moet maken. Dat verband heet de **pompkromme**.',
        'De leidingen en E-101 vragen druk om de vloeistof rond te pompen. Hoe meer flow, hoe meer druk er nodig is. Dat verband heet de **systeemkromme**.',
        'De pomp draait op het punt waar die twee gelijk zijn: het **werkpunt**.',
        'Vervuiling maakt E-101 nauwer. De systeemkromme wordt steiler. Het werkpunt schuift naar minder flow en meer druk.',
        'In deze kring zit schoon al {share65} van alle wrijving in E-101. Daarom merk je de vervuiling zo duidelijk aan de flow.',
        { note: 'Denk aan fietsen tegen de wind in. Je trapt harder (meer druk), maar je gaat toch langzamer (minder flow).' },
      ],
      lawText: [
        'Achter het werkpunt zit een **energiebalans voor de kring**: de druk die de pomp maakt, gaat helemaal op aan wrijving in de leidingen en in E-101. In een gesloten kring is er geen hoogteverschil om te overwinnen.',
      ],
      rule: 'Pompdruk = wrijving in de kring. Meer weerstand = minder flow.',
      do: [
        { ul: [
          'Zakt FT-103 langzaam terwijl het drukverschil over de pomp stijgt? Denk dan aan meer weerstand in de kring.',
          'Zakt FT-103 en zakt ook het drukverschil over de pomp? Dan levert de pomp minder, bijvoorbeeld door een versleten waaier.',
          'Knijp de flow niet extra in om TT-101 te halen zonder overleg. Minder flow betekent minder warmte naar het proces.',
        ] },
      ],
      lab: {
        kind: 'pomp',
        title: 'Pompkromme en systeemkromme',
        intro: 'Schuif door de dagen. De systeemkromme wordt steiler. Het werkpunt (de dichte stip) schuift langs de pompkromme naar links. De open stip is het werkpunt met een schone E-101.',
        x: 'flow [m³/h]',
        y: 'druk [bar]',
        pump: 'pompkromme',
        sys0: 'systeem schoon',
        sysNow: 'systeem nu',
        share: 'Aandeel E-101 in de wrijving',
      },
      quiz: [
        {
          q: 'E-101 raakt vervuild. Wat gebeurt er met de flow door de kring?',
          options: ['Die stijgt.', 'Die daalt.', 'Die blijft gelijk; de pomp past zich aan.'],
          answer: 1,
          why: 'Meer weerstand maakt de systeemkromme steiler. Het werkpunt schuift naar minder flow.',
        },
        {
          q: 'FT-103 daalt en het drukverschil over P-101 stijgt. Wat is de meest logische oorzaak?',
          options: ['Meer weerstand in de kring.', 'Een versleten pompwaaier.', 'Een lagere stoomdruk.'],
          answer: 0,
          why: 'Bij meer weerstand schuift het werkpunt over dezelfde pompkromme naar minder flow en meer druk. Een versleten waaier geeft minder flow én minder druk.',
        },
      ],
      deep: [
        'Pompkromme (kwadratische benadering) en systeemkromme [W9]:',
        { f: 'ΔP_pomp = ρ·g·H₀ · (1 − (V̇/V̇_max)²),   ΔP_systeem = k_leiding·V̇² + ΔP_E-101(V̇)' },
        { ul: [
          'H₀ = {h0}: opvoerhoogte bij nul flow.',
          'V̇_max = {qmax}: flow waarbij de pomp geen druk meer maakt.',
          'k_leiding = {kpipe}: weerstand van de leidingen buiten E-101.',
          'ΔP_E-101 volgt uit Darcy-Weisbach (hoofdstuk 6) en hangt af van d_eff.',
        ] },
        'Het werkpunt is de flow waarbij beide gelijk zijn. Het model zoekt die flow door steeds te halveren (bisectie).',
        'Rekenvoorbeeld, dag 0:',
        { calc: [
          'ρ·g·H₀ = 850 × 9,81 × {h0num} = {pumpMax}',
          'V̇ = {ft0}  →  ΔP_pomp = {pump0}',
          'k_leiding·V̇² = {pipe0};  ΔP_E-101 = {pdt0};  samen {pump0}',
          'aandeel E-101 = {pdt0} ÷ {pump0} = {share65}',
        ] },
      ],
      deepQuiz: {
        q: 'Bij gelijke flow zou de drukval over E-101 op dag 150 {pdtFactorSame} zo groot zijn. Waarom zakt de flow dan maar {ftDrop}?',
        options: ['Omdat de stoomklep verder opengaat.', 'Omdat de vloeistof warmer wordt.', 'Omdat de pomp bij minder flow meer druk maakt, en een deel van de wrijving in de leidingen zit.'],
        answer: 2,
        why: 'Het werkpunt schuift langs de pompkromme: bij minder flow maakt de pomp meer druk ({pump0} → {pump150}). Bovendien zit {pipeShare} van de wrijving in de leidingen, en die vervuilen niet.',
      },
    },

    // -----------------------------------------------------------------
    // 8. Regelen
    // -----------------------------------------------------------------
    {
      title: 'Regelen: TIC-101, de klep op 100 % en een onhaalbaar setpoint',
      law: { name: 'Grens van de warmteoverdracht bij maximale stoomdruk (regelkring met klepbegrenzing)', ref: 'W12' },
      see: [
        'Tot dag {day100} staat TT-101 netjes op het setpoint van {sp}. Het scherm ziet er rustig uit.',
        'Op dag {day100} staat TV-101 op 100 %. Daarna zakt TT-101 onder het setpoint, eerst langzaam: {tt150} op dag 150. In de simulator wordt de statusbalk rood: Setpoint niet gehaald.',
      ],
      happens: [
        'TIC-101 meet TT-101, vergelijkt die met het setpoint en stuurt TV-101. Is het te koud, dan gaat de klep verder open.',
        'Dat werkt zolang de regelaar **regelreserve** heeft: ruimte om de klep verder open te sturen. Bij 100 % is die op. De regelaar vraagt meer, maar de klep kan niet verder.',
        'Vanaf dan bepaalt E-101 de temperatuur, niet de regelaar. Hoeveel warmte erdoor kan, ligt vast door U, het oppervlak en de hoogste stoomdruk die de klep in de mantel kan krijgen.',
        'Een hoger setpoint maakt het probleem eerder zichtbaar: er is meer warmte nodig, dus de klep komt eerder op 100 %.',
        { note: 'Denk aan een auto die een lange helling oprijdt. Zolang je nog gas kunt bijgeven, houd je de snelheid. Staat het gaspedaal op de bodem, dan zakt de snelheid toch.' },
      ],
      lawText: [
        'De grens komt uit de **warmteoverdrachtsvergelijking** uit hoofdstuk 1, bij de hoogste stoomdruk die de klep kan geven. Meer warmte kan E-101 niet overdragen, wat de regelaar ook vraagt.',
      ],
      rule: 'Klep op 100 % = geen regelreserve. Dan bepaalt E-101 de temperatuur, niet TIC-101.',
      do: [
        { ul: [
          'Een regelaar op 100 % is een melding waard: het setpoint is niet meer haalbaar.',
          'Verhoog het setpoint dan niet. Dat helpt niet, en een echte regelaar loopt dan verder op (in het Engels: windup). Als het later beter gaat, reageert hij daardoor traag.',
          'Overleg over de mogelijkheden: een lager setpoint of minder belasting als het proces dat toelaat, en het reinigen plannen.',
          'Controleer of de druk in de stoomleiding normaal is. Een te lage leidingdruk geeft hetzelfde beeld.',
        ] },
      ],
      lab: {
        kind: 'regelen',
        title: 'Wanneer is het setpoint niet meer haalbaar?',
        intro: 'Kies een dag en een setpoint. Het model rekent uit wat TIC-101 kan bereiken. In het rode gebied staat TV-101 op 100 %.',
        sp: 'Setpoint TIC-101',
        reach: 'Setpoint haalbaar',
        reachUntil: 't/m dag {day}',
        reachAll: 'alle 180 dagen',
        reachNone: 'ook schoon niet',
        x: 'dagen sinds reinigen',
        y: 'TT-101 [°C]',
        band: 'klep 100 %',
        spLine: 'setpoint',
      },
      quiz: [
        {
          q: 'TV-101 staat op 100 % en TT-101 zit onder het setpoint. Wat helpt NIET?',
          options: ['Het setpoint verhogen.', 'E-101 reinigen.', 'Controleren of de stoomleiding op druk is.'],
          answer: 0,
          why: 'De klep kan niet verder open. Een hoger setpoint vraagt nog meer, en de regelaar loopt alleen verder op. Reinigen maakt U weer groter. Een te lage leidingdruk herstellen geeft meer drukverschil over de klep.',
        },
        {
          q: 'Wat betekent regelreserve?',
          options: ['De voorraad stoom in de mantel.', 'De ruimte die de klep nog heeft om verder open te gaan.', 'Een tweede regelaar die het overneemt.'],
          answer: 1,
          why: 'Regelreserve is hoeveel de regelaar nog kan bijsturen. Bij een klep op 100 % is die op.',
        },
      ],
      deep: [
        'Bij een ideale regelaar volgt de benodigde stoomtemperatuur uit de formule voor T_uit uit hoofdstuk 1, opgelost naar T_s [W12]:',
        { f: 'T_s,nodig = (SP − T_in · e^(−NTU)) / (1 − e^(−NTU)),   NTU = U·A / (ṁ·c_p)' },
        { ul: [
          'NTU: het aantal overdrachtseenheden (zonder eenheid). Het zegt hoe groot E-101 is ten opzichte van de stroom die moet opwarmen.',
          'Uit T_s,nodig volgt de manteldruk (verzadigingslijn) en daaruit de klepstand (klepvergelijking).',
          'Komt de klepstand boven 100 %, dan wordt de klep begrensd. Het model zoekt dan de manteldruk bij 100 % en rekent TT-101 terug.',
        ] },
        'Rekenvoorbeeld:',
        { calc: [
          'Dag 0:   NTU = {ua0} ÷ {mcp0} = {ntu0}  →  T_s,nodig = {tsReq0}',
          'Dag 150: NTU = {ua150} ÷ {mcp150} = {ntu150}  →  T_s,nodig = {tsReq150}',
          '         met de klep op 100 % haalt de mantel {pt150} = {ts150}: te weinig, TT-101 = {tt150}',
        ] },
        'Let op: T_s,nodig ligt op dag 150 nog onder {tsHeader}. Toch lukt het niet. De klep heeft drukverschil nodig om stoom door te laten (hoofdstuk 5), dus de mantel komt nooit helemaal op leidingdruk.',
      ],
      deepQuiz: {
        q: 'Wat gebeurt er met NTU als de flow daalt en U gelijk blijft?',
        options: ['NTU daalt.', 'NTU stijgt.', 'NTU blijft gelijk.'],
        answer: 1,
        why: 'NTU = U·A/(ṁ·c_p). Een kleinere ṁ in de noemer geeft een grotere NTU: elke kilo vloeistof is langer in contact met het oppervlak.',
      },
    },

    // -----------------------------------------------------------------
    // 9. Herkennen en beslissen
    // -----------------------------------------------------------------
    {
      title: 'Herkennen en beslissen: de vingerafdruk van vervuiling',
      law: { name: 'Energiebalans: U uit de meetwaarden (warmtebalans)', ref: 'W1' },
      see: [
        'Vervuiling laat een vaste combinatie van signalen zien, een **vingerafdruk**:',
        { ul: [
          'PT-102 omhoog: er is hetere stoom nodig.',
          'PDT-104 omhoog: de pijpen worden nauwer.',
          'FT-103 omlaag: de kring heeft meer weerstand.',
          'Q omlaag: er gaat minder warmte naar het proces, ook al staat TT-101 op setpoint.',
          'Pas aan het eind: TV-101 op 100 % en TT-101 onder setpoint.',
        ] },
      ],
      happens: [
        'Elk signaal apart kan ook een andere oorzaak hebben. De combinatie maakt het verschil. De laatste kolom is de **onderkoeling**: hoeveel graden het condensaat (TT-106) kouder is dan de verzadigingstemperatuur bij PT-102.',
        { table: {
          head: ['Oorzaak', 'PT-102', 'PDT-104', 'FT-103', 'Q', 'Onderkoeling'],
          rows: [
            ['Vervuiling in de pijpen (dag {foulDays})', '{sig_fouling_pt102}', '{sig_fouling_pdt104}', '{sig_fouling_ft103}', '{sig_fouling_q}', '{sub_fouling}'],
            ['Lucht in de mantel ({airPct} inert gas)', '{sig_air_pt102}', '{sig_air_pdt104}', '{sig_air_ft103}', '{sig_air_q}', '{sub_air}'],
            ['Condensaat blijft staan ({floodPct} van het oppervlak)', '{sig_flooded_pt102}', '{sig_flooded_pdt104}', '{sig_flooded_ft103}', '{sig_flooded_q}', '{sub_flooded}'],
            ['Versleten pompwaaier ({wearPct} minder opvoerhoogte)', '{sig_wear_pt102}', '{sig_wear_pdt104}', '{sig_wear_ft103}', '{sig_wear_q}', '{sub_wear}'],
          ],
        } },
        'PDT-104 is de sleutel. Alleen een vernauwing in de pijpen laat PDT-104 stijgen terwijl FT-103 daalt. Bij een versleten waaier dalen ze allebei.',
        'Lucht en staand condensaat lijken op elkaar: PT-102 gaat omhoog en de proceskant merkt niets. Het verschil zit in het condensaat. Met lucht is het een paar graden kouder dan bij PT-102 hoort. Staand condensaat koelt veel verder af.',
        'De pijlen en getallen komen uit het rekenmodel. Alle vier de oorzaken zitten erin. Oefen ze in het tabblad Oefenen, of zet ze aan in het storingsmenu van de simulator.',
      ],
      lawText: [
        'Alles samen volgt uit de **energiebalans** en de wetten uit de vorige hoofdstukken. Een handige samenvatting is de **warmtebalans**: uit de meetwaarden kun je U uitrekenen. Daalt U over de weken, dan wordt E-101 vuiler, ook als flow of setpoint veranderen.',
      ],
      rule: 'U = warmte ÷ (oppervlak × temperatuurverschil). Dalende U = vervuiling.',
      do: [
        'Wat je doet hangt af van de oorzaak:',
        { table: {
          wrap: true,
          head: ['Oorzaak', 'Wat doe je?'],
          rows: [
            ['Vervuiling in de pijpen', '{do_fouling}'],
            ['Lucht in de mantel', '{do_air}'],
            ['Condensaat blijft staan', '{do_flooded}'],
            ['Versleten pompwaaier', '{do_wear}'],
          ],
        } },
        'Bij vervuiling kies je wanneer je reinigt. Je hebt drie keuzes:',
        { ul: [
          '**Doorgaan** als TV-101 pas over {decMargin} dagen of later op 100 % komt. Hier is dat op dag {day100}.',
          '**Doorzet verlagen** naar {decReduced} als overbrugging naar een gepland reinigen. Er stroomt minder door E-101, dus er is minder warmte nodig. Dat kost wel productie. En de vervuiling groeit door: met {decReduced} komt TV-101 op dag {day100Reduced} alsnog op 100 %. Dat is {bridgeDays} dagen later, niet nooit. Let op: in de praktijk kan een lagere snelheid in de pijpen de vervuiling juist versnellen, omdat de stroming minder vuil wegspoelt. Doorzet verlagen is daarom altijd een korte overbrugging, nooit een oplossing.',
          '**Reinigen** als het geplande reinigen te ver weg is. Reinigen kost tijd: uit bedrijf nemen, aftappen, spoelen, opstarten. Reken op {decCleanDays} dagen.',
        ] },
        'De stoomdruk verhogen is geen keuze voor de operator. De mantel kan niet boven de leidingdruk komen. Hij heeft een ontwerpdruk en een veiligheidsklep.',
        { ul: [
          'Volg de signalen samen, als trend over weken. Leg ze naast het begin na de vorige reiniging.',
          'Weeg ook de warmte mee. Q is op dag 150 al {qDrop} lager dan schoon, ook al zakt TT-101 maar een beetje onder setpoint ({tt150}).',
          'Controleer na het reinigen of PT-102, PDT-104 en FT-103 terug zijn op hun schone waarden. Zo niet, zoek dan verder.',
        ] },
      ],
      lab: {
        kind: 'vingerafdruk',
        title: 'De vingerafdruk op één dag',
        intro: 'Kies een dag. De tabel vergelijkt elk signaal met dag 0. Een signaal past bij vervuiling als het meer dan 5 % in de verwachte richting is veranderd.',
        signal: 'Signaal',
        day0: 'Dag 0',
        now: 'Nu',
        change: 'Verandering',
        fits: 'Past bij vervuiling',
        yes: 'ja',
        no: 'nee',
        info: 'ter informatie',
        verdict: '{n} van de 4 kenmerken van vervuiling',
        margin: 'TV-101 komt bij dit verloop over {days} dagen op 100 %.',
        marginPast: 'TV-101 staat op 100 % sinds dag {day}.',
        marginNone: 'TV-101 komt binnen 180 dagen niet op 100 %.',
        caption: 'Signalen vergeleken met dag 0',
      },
      quiz: [
        {
          q: 'PT-102 stijgt, maar PDT-104 en FT-103 blijven gelijk. Wat is waarschijnlijk?',
          options: ['Vervuiling in de pijpen.', 'Een probleem aan de stoomkant, zoals lucht of condensaat in de mantel.', 'Een versleten pomp.'],
          answer: 1,
          why: 'Vervuiling in de pijpen geeft ook een hogere PDT-104 en een lagere FT-103. Blijven die gelijk, dan zit het probleem aan de stoomkant.',
        },
        {
          q: 'Wanneer plan je het reinigen?',
          options: ['Pas als TT-101 onder het setpoint zakt.', 'Als FT-103 nul is.', 'Ruim voordat TV-101 op 100 % staat.'],
          answer: 2,
          why: 'Reinigen kost voorbereiding en tijd. Wacht je tot de klep op 100 % staat, dan haalt het proces al het setpoint niet meer.',
        },
      ],
      deep: [
        'Uit de meetwaarden kun je U uitrekenen [W1]:',
        { f: 'U = Q / (A · ΔT_lm),   Q = ṁ · c_p · (TT-101 − TT-105),   T_s = T_sat(PT-102)' },
        'De extra weerstand ten opzichte van schoon heet de schijnbare vervuilingsweerstand [W2]:',
        { f: 'R_f,schijnbaar = 1/U − 1/U_schoon' },
        'Rekenvoorbeeld, dag 150:',
        { calc: [
          'Q = {q150},  ΔT_lm = {lmtd150},  A = {area}',
          'U = {q150} ÷ ({area} × {lmtd150}) = {u150}',
          'R_f,schijnbaar = 1/{u150num} − 1/{u0num} = {rfApp150}',
        ] },
        'Dat is iets minder dan R_f · d_o/d_i = {rdep150}, omdat h_binnen tegelijk iets beter is geworden. U (of R_f,schijnbaar) trenden is een goede manier om het reinigen te plannen: je ziet de vervuiling los van veranderingen in flow of setpoint.',
      ],
      deepQuiz: {
        q: 'Je meet op een dag: Q = 900 kW, A = {area} en ΔT_lm = 50 K. Wat is U?',
        options: ['{uQuizNoT}', '{uQuiz}', '{uQuizNoA}'],
        answer: 1,
        why: 'U = 900 000 W ÷ ({area} × 50 K) = {uQuiz}.',
      },
    },
  ];

  const languages = { nl };

  function get(code) {
    return languages[code] || languages.nl;
  }

  return { languages, get };
});
