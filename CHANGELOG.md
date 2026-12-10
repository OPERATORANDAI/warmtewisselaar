# Changelog

Alle noemenswaardige wijzigingen in dit project. De versies volgen
[Semantic Versioning](https://semver.org/lang/nl/).

## [1.0.2] — 2026-12-10

Tekstaanvulling; het rekenmodel is ongewijzigd.

### Toegevoegd
- Waarschuwing uit de praktijk bij doorzet verlagen, in H9 en in de terugkoppeling van
  Beslissen (zodra verlagen gekozen wordt of het advies is): een lagere snelheid in de
  pijpen kan de vervuiling juist versnellen, omdat de stroming minder vuil wegspoelt.
  Doorzet verlagen is daarom altijd een korte overbrugging, nooit een oplossing.
- `docs/wetten.md`: bij de beperkingen van [W3] staat nu expliciet dat de
  vervuilingssnelheid in het model niet afhangt van de stroomsnelheid. [W16] verwijst
  daarnaar en noemt het uitstel van 59 dagen een bovengrens.
- Edge-test controleert de waarschuwing in H9 en in Beslissen.

## [1.0.1] — 2026-12-10

Correctie van het vervuilingsmodel.

### Gewijzigd
- **Vervuiling [W3]:** R_f(t) = R_f∞·(1 − e^(−t/τ)) + k·t. Met alleen Kern-Seaton vlakte
  R_f af naar een eindwaarde, en bleef E-101 bij 90 % doorzet blijvend op setpoint. Dat
  leerde dat reinigen dan niet meer nodig is. De lineaire term beschrijft harde,
  kristallijne afzetting die niet wegspoelt en doorgroeit.
- Nieuwe demowaarden: R_f∞ = 0,6·10⁻³ m²·K/W (was 2,9·10⁻³), τ = 60 dagen,
  k = 1,7·10⁻⁵ m²·K/W per dag (`fouling.linearRate` in `src/config.js`).
  TV-101 komt bij 100 % doorzet op dag 120 op 100 % (was 129), bij 90 % doorzet op
  dag 179 (was nooit). De circulatie zakt 33 % tussen dag 0 en dag 150 (was 28 %).
- **Lesboek H3** herschreven: een deel van het vuil spoelt weer weg, een deel blijft
  zitten en groeit door. De mini-interactie toont het totaal en het zachte deel apart.
  H5 en H9 aangepast aan het nieuwe verloop.
- **Oefening Beslissen:** doorzet verlagen is een eindige overbrugging. Verlagen is
  alleen de beste keuze als het geplande reinigen valt vóór de dag waarop TV-101 ook
  bij 90 % op 100 % komt. Nieuwe situatie (dag 160, reinigen over 25 dagen) waarin
  verlagen weinig kost maar te kort helpt. De terugkoppeling noemt de overbrugging.
- `docs/wetten.md`: [W3] met beide termen; getallen in [W7], [W9], [W10], [W16], tabel H9
  en de demogetallen bijgewerkt.
- Tests voor de lineaire term en voor "uitstellen, niet voorkomen"; Edge-test met een
  screenshot van H3.

## [1.0.0] — 2026-12-10

Eerste volledige versie van de leermodule.

### Rekenmodel
- Stationair model van E-101 in SI-eenheden, zonder schermtekst: energiebalans en LMTD,
  warmtedoorgang met cilinderwand, vervuilingsgroei (Kern-Seaton) als cilindrische laag,
  verzadigingslijn en verdampingswarmte uit IAPWS-IF97, Nusselt/Dittus-Boelter,
  Darcy-Weisbach, pomp- en systeemkromme, stoomklep volgens IEC 60534-2-1 en een
  begrensde temperatuurregelaar ([W1]..[W12]).
- Drie storingen: lucht in de mantel [W13], ondergelopen oppervlak [W14] en een versleten
  pompwaaier [W15]. Lagere doorzet als bedieningskeuze [W16].
- Alle formules met eenheden, geldigheid en bron in `docs/wetten.md`.

### Leermodule (één offline HTML-bestand)
- **Schema:** klikbaar procesbeeld met 11 onderdelen, per onderdeel de natuurwet en een
  link naar het lesboek.
- **Simulator:** DCS-beeld met live tags, pijpdoorsnede, zeven trends, tijdschuif
  0–180 dagen, reinigen en een storingsmenu.
- **Lesboek:** hoofdstuk 0–9 voor VaPro A, met per hoofdstuk een verdieping voor VaPro B,
  mini-interacties en toetsvragen. Getallen in de tekst komen uit het model.
- **Oefenen:** diagnose (8 situaties met terugkoppeling en score) en beslissen (doorgaan,
  doorzet verlagen of reinigen).
- Vaste kop, licht en donker thema, geschikt voor telefoon en desktop.
- Alle schermtekst in een taaltabel, voorbereid op een Engelse versie.

### Repository
- `index.html` in de hoofdmap: kopie van `dist/index.html` voor GitHub Pages. Beide worden
  door `npm run build` geschreven; de tests controleren dat ze actueel zijn.
- Tests met `node:test` voor model, storingen, schermen en lesboek; screenshots via Edge
  headless.

[1.0.2]: https://github.com/OPERATORANDAI/warmtewisselaar/releases/tag/v1.0.2
[1.0.1]: https://github.com/OPERATORANDAI/warmtewisselaar/releases/tag/v1.0.1
[1.0.0]: https://github.com/OPERATORANDAI/warmtewisselaar/releases/tag/v1.0.0
