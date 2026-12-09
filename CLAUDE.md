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
   Engelse versie kan komen. Het rekenmodel geeft alleen getallen en statuscodes
   terug (bijv. `VALVE_SATURATED`), nooit tekst.
4. **Huisstijl.** Gebruik alleen de CSS-variabelen uit `$HOME\vetzuurkolom`.
   **Vraag eerst toestemming voordat je buiten deze projectmap leest.**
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
4. T_sat volgt IAPWS-IF97 regio 4. r volgt Watson (exponent 0,38).
5. Nu = 3,66 bij Re ≤ 2300, Dittus-Boelter bij Re ≥ 10 000, lineair daartussen. h_buiten is constant.
6. Geen dunne wand: U is betrokken op A_o, met de cilinderformule (zie [W2]).
7. δ = R_f·λ_vuil en d_eff = d_i − 2δ. De ruwheid is constant.
8. f = 64/Re laminair en Swamee-Jain turbulent.
9. Gesloten kring: de systeemkromme bestaat alleen uit wrijving. De pompkromme is kwadratisch.
10. Klep volgens IEC 60534-2-1: kritisch onder 0,55·p_leiding, subkritisch daarboven, met een lineaire karakteristiek.
    De manteldruk volgt uit het evenwicht klepdebiet = condensatie.
11. Ideale stationaire regelaar, begrensd op 0–100 %. Een PI-regelaar kan later.
12. Q en de circulatieflow worden altijd los teruggegeven naast T_uit.

## Structuur

```
src/model.js      rekenmodel (puur, geen DOM)
src/config.js     demogetallen
test/*.test.js    node:test — stoom, warmte, hydrauliek, regeling, gedrag
scripts/trend.js  tabel van het verloop over de demo-tijdas (npm run trend)
docs/wetten.md    alle formules met eenheden, geldigheid en bron
```

## Status

**Stap 1 — rekenmodel (afgerond 2026-12-09)**
- Model, config, 36 tests: alle tests slagen.
- Afgestemd: R_f∞ = 2,4·10⁻³ m²·K/W, τ = 60 d, Kv_max = 20. TV-101 komt op dag 125 op 100 %.
- Open aandachtspunten:
  - δ = R_f·λ_vuil is de vlakke-laagbenadering, terwijl [W2] cilindrisch rekent.
    De exacte vorm geeft ongeveer 5 % minder δ. Gelijktrekken?
  - h_binnen stijgt licht met de vervuiling (hogere snelheid in de vernauwde pijp).
  - Bij gesmoorde stroming blijft de klepstand vlak terwijl PT-102 stijgt. Dat is
    een leerpunt voor de schermen.

**Volgende stap (nog niet gestart):** schermen + taaltabel. Vraag eerst
toestemming om de CSS-variabelen in `$HOME\vetzuurkolom` te lezen.
