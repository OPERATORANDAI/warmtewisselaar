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

Het rekenmodel en de offline leermodule zijn klaar: een schema, een simulator en een lesboek
met 10 hoofdstukken (VaPro A, met verdieping voor VaPro B). Open `dist/index.html` in een
browser; er is geen internet of installatie nodig.

![Simulator op dag 150](docs/screenshots/simulator-dag150.png)

## Gebruik

Vereist [Node.js](https://nodejs.org/) 20 of nieuwer. Er zijn geen andere afhankelijkheden.

```sh
npm test             # alle tests (incl. controle dat dist/index.html actueel is)
npm run build        # bouwt dist/index.html
npm run trend        # verloop over de vervuilingscyclus als tabel
npm run screenshots  # Edge headless: consolecontrole + screenshots in docs/screenshots/
```

## Opbouw

| Pad | Inhoud |
|---|---|
| `dist/index.html` | de leermodule: één offline bestand |
| `src/model.js` | rekenmodel (SI-eenheden, geen schermtekst) |
| `src/i18n.js` | taaltabel: alle schermtekst |
| `src/i18n-lessen.js` | taaltabel: het lesboek |
| `src/ui/` | sjabloon, stijl en app |
| `src/config.js` | demogetallen (zelf gekozen) |
| `test/` | tests met `node:test` |
| `docs/wetten.md` | formules, eenheden, geldigheid en bronnen |

## Licentie

MIT — zie [LICENSE](LICENSE). © 2026 Wouter de Weerd.
