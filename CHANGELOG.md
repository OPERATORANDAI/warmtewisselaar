# Changelog

Alle noemenswaardige wijzigingen in dit project. De versies volgen
[Semantic Versioning](https://semver.org/lang/nl/).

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

[1.0.0]: https://github.com/OPERATORANDAI/warmtewisselaar/releases/tag/v1.0.0
