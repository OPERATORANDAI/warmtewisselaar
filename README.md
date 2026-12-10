# Warmtewisselaar — leermodule

Interactieve Nederlandse leermodule over een stoomverwarmde warmtewisselaar (E-101) die
dichtslibt. Je ziet waarom bij groeiende vervuiling:

- de stoomdruk in de mantel (PT-102) omhoog moet,
- de drukval over de wisselaar (PDT-104) stijgt en de circulatie (FT-103) zakt,
- de stoomklep (TV-101) uiteindelijk op 100 % staat en het setpoint niet meer haalt,

en hoe reinigen alles terugzet. Ook drie andere oorzaken zitten in het model: lucht in de
mantel, condensaat dat blijft staan en een versleten pompwaaier. Zo leer je vervuiling van
die oorzaken onderscheiden.

Alles draait op een eigen rekenmodel met natuurwetten. Er zitten geen gegevens van een
bestaande installatie in; de tags zijn generieke ISA-tags.

## Voor wie

Procesoperators in opleiding op **VaPro A**-niveau, met uitloop naar **VaPro B**. De
basistekst gebruikt gewone taal en hoogstens één eenvoudige formule per hoofdstuk. Elk
hoofdstuk heeft een inklapbaar blok "Verdieping (VaPro B)" met formules, eenheden en een
rekenvoorbeeld.

## Online openen

**https://operatorandai.github.io/warmtewisselaar/**

De module draait direct in je browser, ook op een telefoon. Er wordt niets opgeslagen of
verstuurd.

## Offline openen

1. Download of kloon deze repository.
2. Dubbelklik op **`index.html`** in de hoofdmap.

De module opent in je browser. Er is geen internet, installatie of server nodig: alles
(rekenmodel, teksten, stijl) zit in dat ene bestand. `dist/index.html` is hetzelfde bestand.

## De vier tabbladen

### Schema

Klikbaar procesbeeld met 11 onderdelen. Per onderdeel zie je wat het doet, wat je ziet,
wat er misgaat en wat je doet, de natuurwet erachter en een link naar het lesboek.

![Tabblad Schema](docs/screenshots/tab-schema-1366.png)

### Simulator

DCS-beeld met live tags, een doorsnede van een pijp met de vuillaag en zeven trends. Een
tijdschuif loopt over 0–180 dagen. Je kunt afspelen, reinigen en opnieuw beginnen. In het
storingsmenu zet je lucht in de mantel, ondergelopen oppervlak of een versleten waaier aan.

![Tabblad Simulator](docs/screenshots/tab-simulator-1366.png)

### Lesboek

Tien hoofdstukken (0–9). Elk hoofdstuk: wat je ziet, wat er gebeurt, de wet erachter, wat
je doet, een mini-interactie met het rekenmodel, toetsvragen en de verdieping voor VaPro B.
De getallen in de tekst komen rechtstreeks uit het model.

![Tabblad Lesboek](docs/screenshots/tab-lesboek-1366.png)

### Oefenen

- **Diagnose:** 8 situaties met een trend van 30 dagen. Welke oorzaak is het? Je krijgt
  terugkoppeling met het doorslaggevende instrument, wat je doet, de wet en een score.
- **Beslissen:** doorgaan, doorzet verlagen of nu reinigen, met de gevolgen voor TT-101.

![Tabblad Oefenen](docs/screenshots/tab-oefenen-1366.png)

## Natuurwetten

Elk onderwerp is gekoppeld aan de natuurwet erachter. Alle formules staan met eenheden,
geldigheidsgebied en bron in **[docs/wetten.md](docs/wetten.md)** ([W1]..[W16]):

| Nr. | Onderwerp |
|---|---|
| W1 | Energiebalans en logaritmisch gemiddeld temperatuurverschil |
| W2 | Warmtedoorgangscoëfficiënt: weerstanden in serie, cilinderwand |
| W3 | Vervuilingsgroei: Kern-Seaton (deel spoelt weg) plus lineaire groei (deel groeit door) |
| W4 | Stoomzijde: energiebalans en manteldruk |
| W5 | Verzadigingslijn water/stoom (IAPWS-IF97) |
| W6 | Verdampingswarmte (IAPWS-IF97) |
| W7 | Warmteoverdracht binnenzijde (Nusselt, Dittus-Boelter) |
| W8 | Drukval in de pijpen (Darcy-Weisbach) |
| W9 | Pompkromme, systeemkromme en werkpunt |
| W10 | Stoomklep: kritische en subkritische stroming (IEC 60534-2-1) |
| W11 | Stoomdichtheid (ideale gaswet) |
| W12 | Temperatuurregeling met klepbegrenzing |
| W13 | Lucht in de mantel (wet van Dalton, gasfilm) |
| W14 | Ondergelopen oppervlak (voelbare warmte, energiebalans van de poel) |
| W15 | Versleten pompwaaier (lagere pompkromme) |
| W16 | Lagere doorzet (energiebalans bij minder flow) |

## Voor ontwikkelaars

Vereist [Node.js](https://nodejs.org/) 20 of nieuwer. Er zijn geen andere afhankelijkheden.

```sh
npm test             # alle tests (incl. controle dat index.html en dist/index.html actueel zijn)
npm run build        # bouwt dist/index.html en de kopie index.html in de hoofdmap
npm run trend        # verloop over de vervuilingscyclus als tabel
npm run screenshots  # Edge headless: consolecontrole + screenshots in docs/screenshots/
```

| Pad | Inhoud |
|---|---|
| `index.html` | de leermodule (kopie van `dist/index.html`, voor GitHub Pages) |
| `dist/index.html` | de leermodule: één offline bestand |
| `src/model.js` | rekenmodel (SI-eenheden, geen schermtekst) |
| `src/config.js` | demogetallen (zelf gekozen) |
| `src/i18n.js` | taaltabel: alle schermtekst |
| `src/i18n-lessen.js` | taaltabel: het lesboek |
| `src/ui/` | sjabloon, stijl en app |
| `test/` | tests met `node:test` |
| `docs/wetten.md` | formules, eenheden, geldigheid en bronnen |

Alle schermtekst staat in een taaltabel; een Engelse versie is voorzien. Zie
[CHANGELOG.md](CHANGELOG.md) voor de versies.

## Licentie

MIT — zie [LICENSE](LICENSE). © 2026 Wouter de Weerd.
