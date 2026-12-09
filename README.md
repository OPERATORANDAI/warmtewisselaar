# Warmtewisselaar — leermodule

Interactieve Nederlandse leermodule voor procesoperators (VaPro A/B) over een
stoomverwarmde warmtewisselaar (E-101) die dichtslibt. De module laat zien
waarom bij groeiende vervuiling:

- de stoomdruk in de mantel (PT-102) omhoog moet,
- de drukval over de wisselaar (PDT-104) stijgt en de circulatie (FT-103) zakt,
- de stoomklep (TV-101) uiteindelijk op 100 % staat en het setpoint niet meer haalt,

en hoe reinigen alles terugzet. Elk onderwerp is gekoppeld aan de natuurwet
erachter: zie [docs/wetten.md](docs/wetten.md).

Het eindproduct wordt één offline HTML-bestand. Een Engelse versie is voorzien.

## Status

Stap 1: het rekenmodel en de tests zijn klaar. De schermen volgen.

## Gebruik

Vereist [Node.js](https://nodejs.org/) 20 of nieuwer. Er zijn geen andere afhankelijkheden.

```sh
npm test         # alle tests
npm run trend    # verloop over de vervuilingscyclus als tabel
```

## Opbouw

| Pad | Inhoud |
|---|---|
| `src/model.js` | rekenmodel (SI-eenheden, geen schermtekst) |
| `src/config.js` | demogetallen (zelf gekozen) |
| `test/` | tests met `node:test` |
| `docs/wetten.md` | formules, eenheden, geldigheid en bronnen |

## Licentie

MIT — zie [LICENSE](LICENSE). © 2026 Wouter de Weerd.
