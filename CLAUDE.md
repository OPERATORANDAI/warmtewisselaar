# Warmtewisselaar — leermodule voor procesoperators

Interactieve Nederlandse leermodule voor procesoperators (VaPro A/B) over een
stoomverwarmde warmtewisselaar (reboiler/verwarmer) die dichtslibt.
Eindproduct: één offline HTML-bestand, later publiek via GitHub Pages.
Licentie MIT, © 2026 Wouter de Weerd.

## Harde regels

1. **Clean room.** Geen tekst, code of getallen uit eerder werk voor een werkgever.
   Alleen algemene techniek en natuurwetten. Gebruik generieke ISA-tags.
2. **Natuurwet bij elk onderwerp.** Elk onderwerp in de module wordt expliciet
   gekoppeld aan de geldende natuurwet en formule (besloten 2026-12-10: in het schema-zijpaneel
   alleen de wet bij naam in gewone taal met een link naar het lesboek; formules alleen in het
   lesboek, blok Verdieping, en in docs/wetten.md). Elke formule staat in
   `docs/wetten.md` met eenheden, geldigheidsgebied en bron ([W1]..[W16]).
3. **Taaltabel.** Alle schermtekst komt in een taaltabel, zodat er later een
   Engelse versie kan komen (`src/i18n.js` en, voor het lesboek, `src/i18n-lessen.js`). Het rekenmodel geeft alleen getallen en statuscodes
   terug (bijv. `VALVE_SATURATED`), nooit tekst.
4. **Huisstijl.** Gebruik alleen de CSS-variabelen uit `$HOME\vetzuurkolom`.
   **Vraag eerst toestemming voordat je buiten deze projectmap leest.**
   Toestemming gegeven (2026-12-10): uit `$HOME\vetzuurkolom` mogen **alleen de
   CSS-variabelen** gelezen worden (kleuren, lettertypen, maten). Neem geen tekst,
   code of andere bestanden over. Voor alles daarbuiten moet je opnieuw toestemming vragen.
5. **Volgorde.** Eerst het rekenmodel als losse module, getest; pas daarna schermen.

## Afspraken

- **Eenheden:** intern uitsluitend SI (Pa, K, W, kg/s, m, m³/s, s). Omrekenen naar
  bar(a), °C, kW, m³/h en kg/h alleen voor weergave (`HXModel.units`).
- **Geen dependencies.** De tests gebruiken `node:test` (`npm test`). Het model en de
  config zijn gewone JavaScript (UMD-patroon): `require` in Node, `window.HXModel`
  en `window.HXConfig` in de browser. Zo kunnen ze in één HTML-bestand.
- **Demogetallen** staan alleen in `src/config.js`, zelf gekozen.
- **Code:** identifiers in het Engels, commentaar en documentatie in het Nederlands.
- **Tags:** E-101 (warmtewisselaar), P-101 (circulatiepomp), TT-101 (uitlaattemperatuur,
  geregeld), TIC-101 (temperatuurregelaar), TV-101 (stoomklep), PT-102 (manteldruk),
  FT-103 (circulatieflow), PDT-104 (drukval E-101), TT-105 (inlaattemperatuur),
  TT-106 (condensaattemperatuur, voor de onderkoeling).

## Bevestigde modelkeuzes

1. Het proces stroomt door de pijpen (vervuilingszijde, te reinigen), de stoom zit in de mantel. R_f,buiten is klein en constant.
2. Eén fase: het medium wordt in E-101 alleen verwarmd en kookt er niet.
3. De stoom is verzadigd, het condensaat wordt niet onderkoeld, en de condenspot werkt ideaal.
4. T_sat volgt IAPWS-IF97 regio 4. r = h_g − h_f komt uit een IF97-tabel (1–12 bar(a), stap 1 bar), lineair geïnterpoleerd.
5. Nu = 3,66 bij Re ≤ 2300, Dittus-Boelter bij Re ≥ 10 000, lineair daartussen. h_buiten is constant.
6. Geen dunne wand: U is betrokken op A_o, met de cilinderformule (zie [W2]).
7. Laag cilindrisch: R_f = d_i·ln(d_i/d_eff)/(2·λ_vuil), dus d_eff = d_i·exp(−2·R_f·λ_vuil/d_i). De ruwheid is constant.
8. f = 64/Re laminair en Swamee-Jain turbulent.
9. Gesloten kring: de systeemkromme bestaat alleen uit wrijving. De pompkromme is kwadratisch.
   E-101 levert schoon 60–70 % van de kringwrijving.
10. Klep volgens IEC 60534-2-1: kritisch onder 0,55·p_leiding, subkritisch daarboven, met een lineaire karakteristiek.
    De manteldruk volgt uit het evenwicht klepdebiet = condensatie.
11. Ideale stationaire regelaar, begrensd op 0–100 %. Een PI-regelaar kan later.
12. Q en de circulatieflow worden altijd los teruggegeven naast T_uit.
13. Lucht in de mantel [W13]: Dalton, T_s = T_sat((1 − y)·p_mantel), en een gasfilm in serie,
    h_eff = h_buiten/(1 + y/y_half) met y_half = 0,01. Het condensaat verlaat de mantel op T_s.
14. Ondergelopen oppervlak [W14]: het aandeel φ·A_o is het eerste stuk van het procespad. Een goed
    gemengde poel (T_p, h_poel = 600) geeft alleen voelbare warmte. Poolbalans
    ṁ_stoom·c_w·(T_s − T_p) = Q_poel, met bisectie op T_p. Het condensaat verlaat de mantel op T_p.
15. Versleten waaier [W15]: H₀·(1 − s) in de pompkromme, V̇_max gelijk.
16. Lagere doorzet [W16]: `options.throughputFactor` f legt V̇ = f·V̇_werkpunt vast (smoren of lager toerental;
    het overschot aan pompdruk komt terug als throttlePressureDrop). T_in en SP gelijk, dus Q daalt met f.
    Omdat de vervuiling lineair doorgroeit (keuze 17), stelt f = 0,9 het reinigen uit (TV-101 op 100 % op dag 179
    i.p.v. 120) maar voorkomt het niet: doorzet verlagen is een eindige overbrugging.
    Via `options.faults` {inertFraction, floodedFraction, impellerWear}; met ernst 0 is de uitkomst bit-gelijk aan het basismodel.
17. Vervuiling [W3] (v1.0.1, 2026-12-10): R_f(t) = R_f∞·(1 − e^(−t/τ)) + k·t. De eerste term is het zachte deel
    (Kern-Seaton: evenwicht tussen afzetting en wegspoelen), de tweede het harde deel (kristallisatie, spoelt niet weg).
    Zonder k zou E-101 bij 90 % doorzet blijvend op setpoint blijven; dat leert iets wat niet klopt.
    Config: R_f∞ = 0,6·10⁻³ m²·K/W, τ = 60 d, k = `linearRate` = 1,7·10⁻⁵ m²·K/W per dag (in SI: per s).
    Het uitstel bij 90 % (59 dagen) kan in dit model niet veel korter: bij 90 % mag R_f ~40 % hoger worden.

## Structuur

```
src/model.js      rekenmodel (puur, geen DOM)
src/config.js     demogetallen
src/i18n.js       taaltabel (alle schermtekst)
src/i18n-lessen.js  taaltabel deel 2: het lesboek (hoofdstuk 0–9), per taal
src/ui/           sjabloon, stijl en app van de leermodule
dist/index.html   gebouwde offline leermodule (npm run build; test controleert actualiteit)
index.html        kopie van dist/index.html in de hoofdmap, voor GitHub Pages vanaf main (zelfde build)
CHANGELOG.md      versies (Semantic Versioning)
test/*.test.js    node:test — stoom, warmte, hydrauliek, regeling, gedrag, ui, lessen, storingen
scripts/build.js  bouwt dist/index.html
scripts/screenshots.js  Edge headless: consolefouten + screenshots (docs/screenshots/)
scripts/trend.js  tabel van het verloop over de demo-tijdas (npm run trend)
scripts/if97-referentie.js  IF97 regio 1+2 (h_f, h_g): bron van de r-tabel, gecontroleerd tegen de norm
docs/wetten.md    alle formules met eenheden, geldigheid en bron ([W1]..[W16])
```

## Status

**Stap 1 — rekenmodel (afgerond 2026-12-09, bijgewerkt 2026-12-10)**
- Model, config, 44 tests: alle tests slagen.
- Afgestemd: Kv_max = 34 (schoon 50,6 %), k_leiding = 5,6·10⁷ (E-101 65 %),
  λ_vuil = 1,0, R_f∞ = 0,6·10⁻³ m²·K/W, τ = 60 d, k = 1,7·10⁻⁵ m²·K/W per dag (v1.0.1; was R_f∞ = 2,9·10⁻³ zonder k).
  TV-101 komt op dag 120 op 100 % (bij 90 % doorzet op dag 179). De circulatie zakt 33 % tussen dag 0 en dag 150.
- Leerpunt voor de schermen: bij gesmoorde stroming volgt de klepstand alleen het
  stoomverbruik (licht dalend), terwijl PT-102 ruim verdubbelt. PT-102 is het vroege signaal.
- Besloten (2026-12-10): h_binnen blijft rekenen met d_eff, zodat hydrauliek en
  warmteoverdracht dezelfde diameter gebruiken. Dit wijkt bewust af van de
  TEMA-conventie (zie [W7]). h_binnen stijgt daardoor met de vervuiling
  (2 630 → 3 240 W/m²K op dag 150).

**Stap 2 — offline leermodule (afgerond 2026-12-10)**
- `dist/index.html`: één offline bestand (`npm run build`). Bronnen: `src/ui/index.html`,
  `src/ui/styles.css`, `src/ui/app.js`, `src/i18n.js` (taaltabel, ook de uitleg per onderdeel).
- Tabblad Schema: klikbaar procesbeeld (11 onderdelen) met wat, wet + formule en storingen.
  Op een smal scherm is er ook een rij knoppen per onderdeel.
- Tabblad Simulator: DCS-beeld met live tags, doorsnede van een pijp (δ), 6 trends
  (PT-102, TV-101, FT-103, PDT-104, Q, TT-101) met een band waar de klep op 100 % staat, en een tabel.
- Bediening: tijdschuif 0–180 dagen, Afspelen, Reinigen (op de huidige dag), Opnieuw beginnen.
- Huisstijl: alleen de CSS-variabelen (kleuren, maten) uit vetzuurkolom, licht + donker.
  Daar staan geen variabelen voor lettertypen, dus de module gebruikt een systeemlettertype.
- `npm run screenshots`: Edge headless via het DevTools-protocol. Faalt bij consolefouten.
  Screenshots staan in `docs/screenshots/`.
- ISA-tags (E-101, TT-101, …) staan als vaste namen in de code en worden niet vertaald.

**Stap 3 — lesboek (afgerond 2026-12-10)**
- Tabblad Lesboek met hoofdstuk 0–9. Doelgroep VaPro A, met uitloop naar VaPro B.
- Opbouw per hoofdstuk: wat je ziet, wat er gebeurt, de wet erachter (in gewone taal, met hoogstens
  één eenvoudige formule in "In het kort"), wat je doet, een mini-interactie met het rekenmodel,
  twee toetsvragen, en een inklapbaar blok "Verdieping (VaPro B)" met formules, eenheden,
  een rekenvoorbeeld en één extra toetsvraag.
- Getallen in de lestekst zijn plaatshouders ({pt150}, {day100}, …), ingevuld door `lessonVars()`
  in app.js uit het model. Zo blijven tekst en simulator gelijk als de config verandert.
- Links naar het lesboek staan bij elk onderdeel in het schema, onder elke trend, bij de
  pijpdoorsnede, bij het DCS-beeld (H9) en in de statusbalk (H5 of H8). Adres: `#les-N`.
- `test/lessen.test.js` controleert de opbouw, dat de basistekst geen formuleblokken heeft,
  de wet-verwijzingen, de plaatshouders, de toetsvragen en de zinslengte.
- De tabel "andere oorzaken" in H9 (lucht in de mantel, condensaat in de mantel, versleten
  waaier) is kwalitatief. Die oorzaken zitten niet in het model, en de les zegt dat ook.

**Stap 4 — storingen en oefeningen (afgerond 2026-12-10)**
- Model: drie storingen [W13]–[W15] (zie modelkeuzes 13–15). `signalDirections(ref, s)` geeft UP/DOWN/SAME
  (drempel 0,5 %) voor PT-102, PDT-104, FT-103, Q en klep. Nieuwe velden: condensateTemperature,
  shellSaturationTemperature, steamPartialPressure, hOutside, floodedHeat, faults.
- `test/storingen.test.js`: vingerafdruk per oorzaak (demo-ernst `config.faults.demo`), energiebalans,
  Dalton, en een controle dat tabel H9 uit plaatshouders {sig_<oorzaak>_<signaal>} en {sub_<oorzaak>} bestaat.
  De app vult die met `faultVars()` (dezelfde functie en ernst).
- Vingerafdruk t.o.v. dag 0: vervuiling PT↑ PDT↑ FT↓ Q↓; lucht PT↑ = = = (1,8 K onderkoeling);
  ondergelopen PT↑ = = = (32 K); waaier PT↓ PDT↓ FT↓ Q↓. Onderkoeling onderscheidt lucht van staand condensaat.
- Simulator: storingsmenu (3 schuiven + alles uit), TT-106 in het DCS-beeld, 7e trend onderkoeling,
  actieve storing in de statusbalk.
- Tabblad Oefenen: diagnose (8 situaties, elke oorzaak 2×, willekeurige ernst/achtergrond/begindag,
  30 dagen trend, terugkoppeling met doorslaggevend instrument, "Wat doe je?" en wet, score) en beslissen.
  `HXApp.diagnosis.newRound(seed)` geeft een herhaalbare ronde (mulberry32).
- Beslissen (bijgewerkt 2026-12-10): keuzes doorgaan, doorzet verlagen (90 %) of nu reinigen (3 dagen).
  Situaties met een gepland reinigen staan in `config.demo.decision.cases`. Regel: doorgaan als TV-101 pas
  over ≥ 30 dagen (of na het geplande reinigen) op 100 % komt; doorzet verlagen als het geplande reinigen vóór
  de dag valt waarop TV-101 ook bij 90 % op 100 % komt (eindige overbrugging, v1.0.1) en (1 − f)·dagen ≤ 3 dagen
  stop; anders reinigen (reden 'bridge' of 'loss', elk met een eigen terugkoppeling). 6 situaties. Stoomdruk verhogen
  is bewust géén keuze: de mantel heeft een ontwerpdruk en een veiligheidsklep (staat in de terugkoppeling).
- Acties per oorzaak staan één keer in de taaltabel (`cause.<oorzaak>.do`); H9 toont ze via {do_<oorzaak>}.
- Edge-test: storingen via de schuiven met richtingcontrole, volledige diagnoseronde (7/8), beslissen.

**Opmaak na praktijkreview (2026-12-10, model ongewijzigd)**
- Vaste kop (sticky): titel, tabbladen en themaknop op één balk, op elk tabblad op exact dezelfde plek.
  Geen tekst of bediening tussen kop en panelen. De kophoogte wordt gemeten in `--kop-h`.
- Schema: procesbeeld bovenaan, vult de schermhoogte (`--scherm-h` = 100dvh − kop); de hint staat eronder.
  Zijpaneel per onderdeel: wat het doet, wat je ziet, wat er misgaat en wat je doet, de wet bij naam
  (`law: {name, text}`), link "Meer in het lesboek, hoofdstuk X". Geen formules (test in ui.test.js).
- Simulator: compacte balk (tijdschuif, knoppen, statusregel van één regel met link H5/H8), daaronder
  DCS-beeld + pijpdoorsnede op schermhoogte, dan de trends, en onderaan "Storingen" (inklapbaar, dicht).
  Weg uit de simulator: lange statusuitleg (regime, regelreserve), KPI-tegels, formule bij de pijp.
- Edge-test: kop- en tabpositie vergeleken op alle vier de tabbladen (ook na scrollen) bij
  1920×1080, 1366×768 en 390×844; procesbeeld, DCS-beeld, tijdschuif en pijp zonder scrollen in beeld.
  Beeldvullende screenshots `tab-<tabblad>-1366.png`.
- Oefenen (zelfde indeling als Schema): links het DCS-beeld op schermhoogte met de trends (Diagnose) of de
  TT-101-gevolgen (Beslissen) eronder; rechts een sticky paneel dat zelf scrolt, met bovenaan de keuze
  Diagnose/Beslissen, en daaronder situatie, vraag, knoppen, terugkoppeling en score. Telefoon: beeld, paneel, trends.
  Edge-test: het hele DCS-beeld (alle instrumenten en waarden) in beeld bij 1920×1080 en 1366×768, en het
  beeld verschuift niet bij het beantwoorden.

**v1.0.0 — release (2026-12-10)**
- README bijgewerkt (doelgroep, vier tabbladen met screenshot, offline openen, natuurwetten, licentie),
  CHANGELOG.md, package.json op 1.0.0, git-tag `v1.0.0`.
- Repo op GitHub: `OPERATORANDAI/warmtewisselaar`. Sinds 2026-12-10 **openbaar**, met GitHub Pages vanaf main, map /
  (root): https://operatorandai.github.io/warmtewisselaar/ (serveert `index.html` uit de hoofdmap). Vóór openbaar maken
  is de hele geschiedenis gecontroleerd op bedrijfsnamen, e-mailadressen (alleen het noreply-adres) en geheimen.

**v1.0.1 — correctie vervuilingsmodel (2026-12-10)**
- Lineaire term k·t in R_f (modelkeuze 17, [W3]); H3 herschreven (zacht deel spoelt deels weg, hard deel groeit door),
  mini-interactie H3 toont totaal en zacht deel apart. Adviesregel Beslissen: verlagen is een eindige overbrugging;
  situatie dag 160 / gepland over 25 dagen toegevoegd. Screenshot `lesboek-h3.png` toegevoegd aan de Edge-test.

**v1.0.2 — tekstaanvulling (2026-12-10, model ongewijzigd)**
- Waarschuwing "lagere snelheid kan vervuiling versnellen; verlagen is altijd een korte overbrugging, nooit een
  oplossing" in H9 en als `oef.dec.reducePractice` in Beslissen (alleen als verlagen gekozen wordt of het advies is).
- docs/wetten.md [W3]: beperking dat de vervuilingssnelheid niet van de stroomsnelheid afhangt; [W16] verwijst ernaar.

## Release

- **Bij elke release wordt `index.html` in de hoofdmap opnieuw gebouwd.** Het is een kopie van
  `dist/index.html`, bedoeld voor GitHub Pages direct vanaf main. `npm run build` schrijft beide
  bestanden; `test/ui.test.js` faalt als een van de twee verouderd is. Commit ze altijd samen.
- Stappen: `npm run build` → `npm test` (alleen bij groen verder) → versie in `package.json` en
  `CHANGELOG.md` → commit → tag `vX.Y.Z` → push met de tag.

**Volgende stap:** nog niet bepaald.
