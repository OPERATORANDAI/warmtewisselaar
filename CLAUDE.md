# Warmtewisselaar — leermodule voor procesoperators

Interactieve Nederlandse leermodule voor procesoperators (VaPro A/B) over een
stoomverwarmde warmtewisselaar (reboiler/verwarmer) die dichtslibt.
Eindproduct: één offline HTML-bestand, later publiek via GitHub Pages.
Licentie MIT, © 2026 Wouter de Weerd.

## Harde regels

1. **Clean room.** Geen tekst, code of getallen uit eerder werk voor een werkgever.
   Alleen algemene techniek en natuurwetten. Gebruik generieke ISA-tags.
2. **Natuurwet bij elk onderwerp.** Elk onderwerp in de module wordt expliciet
   gekoppeld aan de geldende natuurwet en formule. Elke formule staat in
   `docs/wetten.md` met eenheden, geldigheidsgebied en bron ([W1]..[W12]).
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
  FT-103 (circulatieflow), PDT-104 (drukval E-101), TT-105 (inlaattemperatuur).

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

## Structuur

```
src/model.js      rekenmodel (puur, geen DOM)
src/config.js     demogetallen
src/i18n.js       taaltabel (alle schermtekst)
src/i18n-lessen.js  taaltabel deel 2: het lesboek (hoofdstuk 0–9), per taal
src/ui/           sjabloon, stijl en app van de leermodule
dist/index.html   gebouwde offline leermodule (npm run build; test controleert actualiteit)
test/*.test.js    node:test — stoom, warmte, hydrauliek, regeling, gedrag, ui, lessen
scripts/build.js  bouwt dist/index.html
scripts/screenshots.js  Edge headless: consolefouten + screenshots (docs/screenshots/)
scripts/trend.js  tabel van het verloop over de demo-tijdas (npm run trend)
scripts/if97-referentie.js  IF97 regio 1+2 (h_f, h_g): bron van de r-tabel, gecontroleerd tegen de norm
docs/wetten.md    alle formules met eenheden, geldigheid en bron
```

## Status

**Stap 1 — rekenmodel (afgerond 2026-12-09, bijgewerkt 2026-12-10)**
- Model, config, 44 tests: alle tests slagen.
- Afgestemd: Kv_max = 34 (schoon 50,6 %), k_leiding = 5,6·10⁷ (E-101 65 %),
  λ_vuil = 1,0, R_f∞ = 2,9·10⁻³ m²·K/W, τ = 60 d. TV-101 komt op dag 129 op 100 %.
  De circulatie zakt 28 % tussen dag 0 en dag 150.
- Leerpunt voor de schermen: bij gesmoorde stroming volgt de klepstand alleen het
  stoomverbruik (licht dalend), terwijl PT-102 ruim verdubbelt. PT-102 is het vroege signaal.
- Besloten (2026-12-10): h_binnen blijft rekenen met d_eff, zodat hydrauliek en
  warmteoverdracht dezelfde diameter gebruiken. Dit wijkt bewust af van de
  TEMA-conventie (zie [W7]). h_binnen stijgt daardoor met de vervuiling
  (2 630 → 3 190 W/m²K).

**Ideeën voor later**
- Oefening "versleten pompwaaier": H₀ van P-101 lager bij gelijke R_f. De flow zakt
  dan zonder vernauwing, dus h_binnen daalt wel. Dat is het contrast met vervuiling.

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

**Volgende stap:** nog niet bepaald.
