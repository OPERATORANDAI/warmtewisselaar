# Natuurwetten en formules — E-101

Elk onderwerp in de leermodule hoort bij één of meer van onderstaande wetten.
De nummers **[W1]..[W16]** komen terug in `src/model.js` en in de tests.

Afspraken:
- Intern rekent het model in SI: Pa, K, W, kg/s, m, m³/s, s. Alleen voor
  weergave wordt omgerekend naar bar(a), °C, kW, m³/h en kg/h (`units` in het model).
- Stofeigenschappen van het procesmedium zijn constant (ρ, c_p, μ, λ).
- Het model is **stationair** (quasi-stationair): vervuiling verloopt in dagen,
  de warmte- en drukdynamiek in minuten. De tijd komt alleen binnen via R_f(t).

## Overzicht van de samenhang

```
t ─► R_f(t) [W3] ─► δ, d_eff [W3] ─► systeemkromme ↔ pompkromme [W8, W9] ─► V̇ (FT-103), ΔP (PDT-104)
                                                                     │
                     h_binnen(Re, Pr) [W7] ◄─────────────────────────┘
                              │
                     U_o [W2] ─► T_uit, Q [W1] ◄─► T_s(p_mantel) [W5], r [W6]
                                                       │
                     klepdebiet [W10, W11] = condensatie Q/r [W4] ─► p_mantel (PT-102)
                                                       │
                     regelaar TIC-101 → klepstand TV-101, begrensd 0–100 % [W12]

Storingen (options.faults):
  lucht y        ─► h_buiten↓ en T_s = T_sat((1−y)·p_mantel) [W13]          ─► PT-102↑, TT-106 iets onder T_sat
  ondergelopen φ ─► deel φ·A_o alleen voelbare warmte, poolbalans [W14]     ─► PT-102↑, TT-106 ver onder T_sat
  slijtage s     ─► H₀·(1 − s) in de pompkromme [W15], zelfde d_eff          ─► FT-103↓, PDT-104↓, Q↓

Bediening (options.throughputFactor):
  doorzet f      ─► V̇ = f·V̇_werkpunt [W16], Q = ṁ·c_p·(SP − T_in) ↓         ─► PT-102↓, TV-101↓, setpoint langer gehaald
```

---

## [W1] Energiebalans en logaritmisch gemiddeld temperatuurverschil

**Wet:** eerste hoofdwet van de thermodynamica (behoud van energie) en de
overdrachtsvergelijking voor een warmtewisselaar.

| Vergelijking | |
|---|---|
| Proceszijde | Q = ṁ · c_p · (T_uit − T_in) |
| Overdracht | Q = U_o · A_o · ΔT_lm |
| ΔT_lm | ΔT_lm = (ΔT₁ − ΔT₂) / ln(ΔT₁/ΔT₂), met ΔT₁ = T_s − T_in, ΔT₂ = T_s − T_uit |
| Uitlaat (T_s constant) | T_uit = T_s − (T_s − T_in) · exp(−U_o·A_o / (ṁ·c_p)) |

| Symbool | Betekenis | Eenheid |
|---|---|---|
| Q | warmtestroom naar het proces | W |
| ṁ | massastroom procesmedium | kg/s |
| c_p | soortelijke warmte procesmedium | J/(kg·K) |
| T_in, T_uit | proces in- en uitlaattemperatuur (TT-105, TT-101) | K |
| T_s | condensatietemperatuur stoom | K |
| U_o | warmtedoorgangscoëfficiënt op buitenoppervlak | W/(m²·K) |
| A_o | buitenoppervlak pijpen = N·π·d_o·L | m² |
| ΔT_lm | logaritmisch gemiddeld temperatuurverschil | K |

**Afleiding uitlaatformule:** bij condenserende stoom is T_s langs de hele wisselaar
gelijk. Integreren van dQ = U·(T_s − T)·dA = ṁ·c_p·dT geeft de exponentiële vorm.
Die is wiskundig gelijk aan Q = U·A·ΔT_lm, maar heeft geen iteratie nodig.
NTU = U_o·A_o/(ṁ·c_p).

**Limieten:**
- ΔT₁ = ΔT₂ → ΔT_lm = ΔT₁ (rekenkundig gemiddelde).
- ΔT₂ → 0 (flow → 0) → ΔT_lm → 0 en T_uit → T_s.
- T_s ≤ T_in → geen condensatie, Q = 0.

Numerieke kanttekening: bij NTU ≳ 20 verdwijnt T_s − T_uit in de afrondruis. De
identiteit Q = U·A·ΔT_lm is dan niet meer nauwkeurig na te rekenen via ΔT_lm.
De uitlaatformule zelf blijft goed.

**Bron:** Bergman, Lavine, Incropera & DeWitt, *Fundamentals of Heat and Mass
Transfer*, Wiley, hoofdstuk Heat Exchangers (LMTD-methode, één zijde met
constante temperatuur).

---

## [W2] Totale warmtedoorgangscoëfficiënt (weerstanden in serie, cilinderwand)

**Wet:** warmteweerstanden in serie; geleiding door een cilinderwand volgens de
wet van Fourier.

```
1/U_o = d_o/(d_i·h_binnen) + R_f,binnen·d_o/d_i + d_o·ln(d_o/d_i)/(2·λ_wand) + R_f,buiten + 1/h_buiten
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| d_o, d_i | buiten- en binnendiameter schone pijp | m |
| h_binnen | filmcoëfficiënt procesmedium [W7] | W/(m²·K) |
| h_buiten | filmcoëfficiënt condenserende stoom (constant) | W/(m²·K) |
| R_f,binnen | vervuilingsweerstand proceszijde [W3] | m²·K/W |
| R_f,buiten | vervuilingsweerstand stoomzijde (constant) | m²·K/W |
| λ_wand | warmtegeleidingscoëfficiënt pijpwand | W/(m·K) |

**Geldigheid:** stationaire, radiale geleiding. Alle termen zijn betrokken op het
buitenoppervlak A_o. De weerstanden aan de binnenzijde worden geschaald met
d_o/d_i en zijn betrokken op het schone binnenoppervlak, zoals in de TEMA-praktijk.

**Waarom geen dunne-wandbenadering:** bij 25×2 mm is d_o/d_i = 1,19. Met de demogetallen
geeft de dunne-wandvorm een U die 12 % (schoon) tot 18 % (dag 150) te hoog is,
omdat de binnenweerstanden dan steeds zwaarder gaan wegen.

**Bron:** Bergman e.a., *Fundamentals of Heat and Mass Transfer*, hoofdstukken
over eendimensionale geleiding (cilinderwand) en warmtewisselaars.

---

## [W3] Vervuilingsgroei — Kern-Seaton plus lineaire groei, en de vervuilingslaag

**Wet:** massabalans van de afzetting, in twee delen.
1. **Zacht deel (Kern-Seaton):** neerslag met een constante snelheid, afspoelen
   evenredig met de laagdikte. Dat deel komt in evenwicht en groeit asymptotisch
   naar R_f∞.
2. **Hard deel (lineair):** afzetting die vastzit en niet wegspoelt, zoals
   kristallisatie of ketelsteen. Die groeit met een vaste snelheid k door.

```
dR_zacht/dt = φ_aangroei − R_zacht/τ      met φ_aangroei = R_f∞/τ
dR_hard/dt  = k

R_f(t) = R_f∞ · (1 − e^(−t/τ))  +  k · t        t = tijd sinds laatste reiniging
reinigen:  t := 0  →  R_f = 0                    (reinigen verwijdert beide delen)

cilindrische laag, consistent met [W2] (weerstand betrokken op het schone binnenoppervlak):
R_f    = d_i · ln(d_i/d_eff) / (2·λ_vuil)
d_eff  = d_i · exp(−2·R_f·λ_vuil / d_i)      (effectieve binnendiameter)
δ      = (d_i − d_eff) / 2                   (laagdikte)
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| R_f∞ | eindwaarde van het zachte deel (Kern-Seaton) | m²·K/W |
| τ | tijdconstante van het zachte deel | s (config: 60 dagen) |
| k | groeisnelheid van het harde deel | m²·K/(W·s) (config: 1,7·10⁻⁵ m²·K/W per dag) |
| λ_vuil | warmtegeleidingscoëfficiënt van de afzetting | W/(m·K) |
| δ | laagdikte | m |
| d_eff | effectieve doorstroomdiameter | m |

**Eigenschappen:** het zachte deel zit na één τ op 63 % van R_f∞, na 3τ op 95 %.
De groeisnelheid is dR_f/dt = (R_f∞/τ)·e^(−t/τ) + k: aan het begin
2,7·10⁻⁵ m²·K/W per dag, op lange termijn alleen k. R_f heeft dus **geen
eindwaarde**. In de demo is het harde deel op dag 120 al 80 % van R_f
(2,04 van 2,56·10⁻³ m²·K/W).

**Waarom de lineaire term (v1.0.1):** met alleen Kern-Seaton vlakt R_f af. E-101
zou dan met 90 % doorzet blijvend op setpoint blijven ([W16]), en de module zou
leren dat reinigen dan niet meer nodig is. Dat klopt niet met de praktijk: harde,
kristallijne afzetting groeit door. Met de lineaire term stelt lagere doorzet het
reinigen uit, maar voorkomt het niet.

**Geldigheid en aannames:**
- Een uniforme laag in alle pijpen. De ruwheid van de wand blijft gelijk.
- Beide delen hebben dezelfde λ_vuil. R_f hangt alleen af van de tijd sinds het
  reinigen, niet van de wandtemperatuur of de samenstelling van het proces.
- **Beperking: de vervuilingssnelheid hangt in dit model niet af van de stroomsnelheid.**
  R_f∞, τ en k zijn constanten. In werkelijkheid hangt het afspoelen af van de
  wandschuifspanning (ongeveer evenredig met v²): bij een lagere snelheid spoelt de
  stroming minder vuil weg en is de grenslaag dikker, zodat vervuiling vaak sneller
  gaat. Het model rekent bij lagere doorzet [W16] dus met dezelfde vervuiling, en is
  daarin optimistisch. Het lesboek (H9) en de oefening Beslissen zeggen dit ook:
  doorzet verlagen is altijd een korte overbrugging, nooit een oplossing.
- De laag wordt exact als cilinder gerekend, net als de pijpwand in [W2]. De vlakke
  benadering δ = R_f·λ_vuil zou in de demo 4 % (dag 30) tot 16 % (dag 150) te dik uitkomen.
- λ_vuil = 1,0 W/(m·K) (ordegrootte mineraal ketelsteen of cokes; organische
  afzettingen liggen lager, 0,1–0,5). λ_vuil bepaalt hoe dik de laag is per
  eenheid R_f, en dus hoe sterk de hydrauliek [W8, W9] reageert op dezelfde
  thermische vervuiling.
- Demowaarden R_f∞ = 0,6·10⁻³ m²·K/W en k = 1,7·10⁻⁵ m²·K/W per dag. Op dag 150 is
  R_f = 3,1·10⁻³ m²·K/W. Dat ligt bewust boven de gebruikelijke ontwerpwaarden
  (ordegrootte 10⁻⁴–10⁻³ m²·K/W), zodat het einde van de cyclus binnen de demo
  zichtbaar wordt. Dag 150: δ ≈ 2,68 mm, d_eff 21 → 15,6 mm.
- Afstemming: TV-101 komt bij 100 % doorzet op dag 120 op 100 %, bij 90 % doorzet
  op dag 179. Het uitstel (59 dagen) wordt vooral bepaald door de warmtebalans: bij
  90 % doorzet mag R_f ongeveer 40 % hoger worden voordat de klep op 100 % staat.

**Bron:** Kern, D.Q. & Seaton, R.E. (1959), "A theoretical analysis of thermal
surface fouling", *British Chemical Engineering* 4(5), 258–262. Typische vormen
van vervuilingscurven (lineair, afnemend, asymptotisch): Epstein, N. (1983), "Thinking
about heat transfer fouling: a 5×5 matrix", *Heat Transfer Engineering* 4(1), 43–56.
De lineaire term is het Kern-Seaton-model zonder afspoelen. Typische
vervuilingsweerstanden: TEMA Standards (Tubular Exchanger Manufacturers Association).

---

## [W4] Stoomzijde: energiebalans en manteldruk

**Wet:** behoud van energie bij condensatie, en behoud van massa in de mantel.

```
Q = ṁ_stoom · r(T_s)
ṁ_klep(stand, p_leiding, p_mantel) = Q(T_s(p_mantel)) / r(T_s(p_mantel))
```

De manteldruk (PT-102) is het punt waar wat de klep doorlaat gelijk is aan wat
er condenseert. De linkerkant daalt met p_mantel [W10] en de rechterkant stijgt
ermee (hogere T_s geeft meer Q). Er is dus precies één oplossing. Die wordt met
bisectie gevonden tussen p_sat(T_in) en p_leiding.

| Symbool | Betekenis | Eenheid |
|---|---|---|
| ṁ_stoom | stoomverbruik = condensaatstroom | kg/s |
| r | verdampingswarmte [W6] | J/kg |
| p_mantel | druk aan de mantelzijde (PT-102) | Pa |
| p_leiding | druk in de stoomleiding vóór de klep (constant, 10 bar(a)) | Pa |

**Aannames:** de stoom is verzadigd, het condensaat verlaat de mantel op T_s (niet
onderkoeld), en de condenspot voert ideaal af.

**Klep dicht:** dan zakt de mantel naar p_sat(T_in), bij de demogetallen 0,846 bar(a),
en is Q = 0. In de praktijk geeft dat onderdruk en kan de condensafvoer stagneren.
Dat zit niet in het model, maar is een mogelijk leeronderwerp.

**Bron:** eerste hoofdwet; IAPWS-IF97 voor de stoomeigenschappen.

---

## [W5] Verzadigingslijn water/stoom — IAPWS-IF97 regio 4

**Wet:** fase-evenwicht vloeistof/damp. Onderliggend ligt de vergelijking van
Clausius-Clapeyron: dp/dT = r / (T · (v_damp − v_vloeistof)). Hogere druk geeft
een hogere condensatietemperatuur.

Het model gebruikt de verzadigingsvergelijkingen van de openbare
industriestandaard IAPWS-IF97 (vgl. 30: p_sat(T), vgl. 31: T_sat(p)), met de tien
coëfficiënten n₁..n₁₀ uit die norm.

```
β = (p/1 MPa)^0,25
E = β² + n₃β + n₆ ;  F = n₁β² + n₄β + n₇ ;  G = n₂β² + n₅β + n₈
D = 2G / (−F − √(F² − 4EG))
T_sat = [n₁₀ + D − √((n₁₀ + D)² − 4(n₉ + n₁₀D))] / 2      [K]
```

**Geldigheid:** 273,15 K ≤ T ≤ 647,096 K; 611,213 Pa ≤ p ≤ 22,064 MPa. Buiten dat
gebied geeft het model de foutcode `PRESSURE_OUT_OF_RANGE` of `TEMPERATURE_OUT_OF_RANGE`.

**Controle (test):**

| p [bar(a)] | stoomtabel T_sat [°C] | model [°C] | afwijking |
|---|---|---|---|
| 1 | 99,61 | 99,606 | < 0,01 °C |
| 3 | 133,52 | 133,525 | < 0,01 °C |
| 6 | 158,83 | 158,832 | < 0,01 °C |
| 10 | 179,88 | 179,886 | < 0,01 °C |

**Bron:** IAPWS R7-97(2012), *Revised Release on the IAPWS Industrial Formulation
1997 for the Thermodynamic Properties of Water and Steam*; Wagner, W. e.a. (2000),
*J. Eng. Gas Turbines Power* 122, 150–182.

---

## [W6] Verdampingswarmte — tabel uit IAPWS-IF97

**Wet:** de verdampingswarmte is het enthalpieverschil tussen verzadigde damp en
verzadigde vloeistof bij dezelfde druk: r = h_g − h_f. Hij neemt af met de druk en
is 0 op het kritieke punt. Via Clausius-Clapeyron [W5] hangt r samen met de
helling van de verzadigingslijn.

Het model interpoleert lineair in p in een tabel van 1 tot 12 bar(a), in
stappen van 1 bar:

| p [bar(a)] | T_sat [°C] | h_f [kJ/kg] | h_g [kJ/kg] | r = h_g − h_f [kJ/kg] |
|---|---|---|---|---|
| 1 | 99,61 | 417,44 | 2674,95 | 2257,5 |
| 2 | 120,21 | 504,68 | 2706,24 | 2201,6 |
| 3 | 133,53 | 561,46 | 2724,89 | 2163,4 |
| 4 | 143,61 | 604,72 | 2738,06 | 2133,3 |
| 5 | 151,84 | 640,19 | 2748,11 | 2107,9 |
| 6 | 158,83 | 670,50 | 2756,14 | 2085,6 |
| 7 | 164,95 | 697,14 | 2762,75 | 2065,6 |
| 8 | 170,41 | 721,02 | 2768,30 | 2047,3 |
| 9 | 175,36 | 742,72 | 2773,04 | 2030,3 |
| 10 | 179,89 | 762,68 | 2777,12 | 2014,4 |
| 11 | 184,07 | 781,20 | 2780,67 | 1999,5 |
| 12 | 187,96 | 798,50 | 2783,77 | 1985,3 |

**Herkomst:** h_f uit IF97 regio 1 en h_g uit IF97 regio 2, op T_sat(p) uit regio 4.
De waarden zijn gegenereerd met `scripts/if97-referentie.js`. Dat script
reproduceert alle zes verificatiewaarden van de norm (tabellen 5 en 15) binnen
2·10⁻⁹ relatief. De tests controleren dat elke keer opnieuw.

**Geldigheid en nauwkeurigheid:** 1–12 bar(a). Daarbinnen is de grootste afwijking
van de lineaire interpolatie ten opzichte van IF97 0,16 % (bij ≈ 1,45 bar, waar de
kromming het grootst is). Buiten de tabel wordt het randsegment lineair doorgetrokken.
Dat gebeurt alleen bij klep dicht (mantel 0,85 bar(a), Q = 0); de afwijking is daar 0,15 %.
De test eist < 0,5 % op de tabelpunten en in stappen van 0,1 bar daartussen.

**Bron:** IAPWS R7-97(2012), regio 1 (vgl. 7, tabel 2) en regio 2 (vgl. 15–17,
tabellen 10 en 11); verificatiewaarden tabellen 5 en 15.

---

## [W7] Warmteoverdracht binnenzijde — Nusselt

**Wet:** gelijkvormigheid (dimensieloze getallen), met h = Nu · λ / d.

```
Re = ρ·v·d_eff/μ          Pr = μ·c_p/λ          h_binnen = Nu·λ/d_eff
Re ≤ 2 300           : Nu = 3,66                      (laminair, volledig ontwikkeld, constante wandtemperatuur)
Re ≥ 10 000          : Nu = 0,023 · Re^0,8 · Pr^0,4   (Dittus-Boelter, verwarmen)
2 300 < Re < 10 000  : lineaire interpolatie in Re tussen 3,66 en Nu_DB(10 000)
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| v | snelheid in de pijp = V̇ / (N/n_pass · π·d_eff²/4) | m/s |
| ρ, μ, λ, c_p | dichtheid, dynamische viscositeit, warmtegeleiding, soortelijke warmte | kg/m³, Pa·s, W/(m·K), J/(kg·K) |

**Geldigheid:**
- Dittus-Boelter: Re ≥ 10 000, 0,6 ≤ Pr ≤ 160, L/d ≳ 10, matige temperatuurverschillen.
  Demo: Pr = 13,5, L/d = 190, Re ≈ 54 000–59 000.
- Nu = 3,66: volledig ontwikkelde laminaire stroming bij constante
  wandtemperatuur. Dat sluit aan bij condenserende stoom. Intreeffecten zijn
  verwaarloosd, wat conservatief is.
- Het overgangsgebied is een bewuste, continue interpolatie en geen natuurwet.
  Het zorgt ervoor dat de grensgevallen (flow → 0) zonder sprongen verlopen.
- Dittus-Boelter is een **empirische correlatie**.

**Gevolg in dit model:** h_binnen wordt berekend met d_eff. Per pijp geldt
h ∝ V̇^0,8 · d_eff^−1,8: minder flow verlaagt h, een nauwere pijp verhoogt h. In de
demo wint de vernauwing. De flow zakt 33 % (98 → 66 m³/h), maar d_eff gaat van
21 naar 15,6 mm. Daardoor stijgt de snelheid van 2,6 naar 3,2 m/s en neemt
h_binnen **toe** (2 630 → 3 240 W/(m²·K)). Het verlies aan U komt volledig van R_f.
h_binnen zou pas dalen als V̇ sterker zakt dan met (d_eff/d_i)^2,25.

**Bewuste afwijking van de TEMA-ontwerpconventie.** In het ontwerp van
warmtewisselaars (TEMA-praktijk) rekent men h_binnen met de schone diameter d_i
en stopt men alle vervuiling in R_f. Dat is handig bij het dimensioneren: de
vervuilingstoeslag is één getal en de geometrie blijft vast. Deze module rekent
h_binnen bewust met d_eff, zodat **hydrauliek en warmteoverdracht dezelfde
diameter gebruiken**. De laag die de drukval verhoogt en de circulatie
verlaagt [W8, W9], is dezelfde laag die de snelheid langs de wand verhoogt. Met
de TEMA-conventie zou het model in één toestand twee verschillende pijpen
beschrijven. Gevolg: in deze module komt het verlies aan warmteoverdracht volledig
uit R_f, en de lagere circulatie zie je terug in Q en niet in h_binnen.

**Bron:** Dittus, F.W. & Boelter, L.M.K. (1930), *University of California
Publications in Engineering* 2, 443–461; Bergman e.a., *Fundamentals of Heat and
Mass Transfer*, hoofdstuk Internal Flow.

---

## [W8] Drukval in de pijpen — Darcy-Weisbach

**Wet:** impulsbalans met wandwrijving. ΔP ∝ v².

```
ΔP_E-101 = n_pass · (f · L/d_eff + K_pass) · ρ·v²/2
f = 64/Re                                            Re ≤ 2 300 (Hagen-Poiseuille)
f = 0,25 / [log₁₀(ε/(3,7·d_eff) + 5,74/Re^0,9)]²     Re ≥ 4 000 (Swamee-Jain, expliciete Colebrook)
2 300 < Re < 4 000: lineaire interpolatie
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| f | Darcy-wrijvingsfactor | − |
| L | pijplengte per pass | m |
| K_pass | verliescoëfficiënt in-/uitstroom + keerkamer per pass | − |
| ε | wandruwheid | m |
| n_pass | aantal passes pijpzijde | − |

**Gevolg van vervuiling:** bij gelijke volumestroom is v ∝ 1/d_eff², dus de
wrijvingsterm schaalt als f/d_eff⁵. De term met K_pass schaalt als 1/d_eff⁴.
Een laag van 1 mm (d 21 → 19 mm) geeft bij gelijke flow ≈ 1,6× de drukval over E-101.
Een laag van 2 mm (21 → 17 mm) geeft ≈ 2,8× (alleen pijpwrijving: 2,95×; 1/d⁵ zou 2,9× geven).

**Geldigheid:** Swamee-Jain 5 000 ≤ Re ≤ 10⁸ en 10⁻⁶ ≤ ε/d ≤ 10⁻² (binnen ±1–2 %
van Colebrook). Vanaf 4 000 gebruikt, met interpolatie naar laminair. Het
overgangsgebied is een bewuste vereenvoudiging.

**Bron:** Moody, L.F. (1944), *Trans. ASME* 66, 671–684; Colebrook, C.F. (1939),
*J. Inst. Civil Eng.* 11, 133–156; Swamee, P.K. & Jain, A.K. (1976), *J. Hydraulics
Division ASCE* 102(HY5), 657–664.

---

## [W9] Circulatiepomp: pompkromme, systeemkromme en werkpunt

**Wet:** in het werkpunt is de energie die de pomp levert gelijk aan de energie
die de kring verliest door wrijving.

```
pompkromme      : ΔP_pomp(V̇) = ρ·g·H₀·(1 − (V̇/V̇_max)²)
systeemkromme   : ΔP_sys(V̇)  = k_leiding·V̇² + ΔP_E-101(V̇, d_eff)      (gesloten kring: geen statische hoogte)
werkpunt        : ΔP_pomp(V̇) = ΔP_sys(V̇)
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| H₀ | opvoerhoogte bij nul debiet | m |
| V̇_max | debiet bij opvoerhoogte 0 | m³/s |
| k_leiding | weerstandscoëfficiënt leidingen buiten E-101 | Pa/(m³/s)² |
| g | 9,80665 | m/s² |

**Gedrag:** vervuiling maakt ΔP_E-101 groter, waardoor de systeemkromme steiler
wordt. Het snijpunt schuift naar links: minder flow (FT-103) en meer opvoerdruk.
De drukval over E-101 (PDT-104) stijgt.

**Verdeling van de kringweerstand:** hoe sterk de flow reageert, hangt af van het
aandeel van E-101 in de totale wrijving. Een vergelijkbare stijging van ΔP_E-101
heeft weinig effect als de leidingen de meeste weerstand leveren. In de demo levert
E-101 schoon 65 % (0,77 van 1,19 bar bij 98 m³/h). Op dag 150 is dat
1,50 van 1,69 bar, en de circulatie is dan 33 % lager (98 → 66 m³/h).

**Geldigheid:** de pompkromme is een kwadratische benadering van een
centrifugaalpomp bij vast toerental. De systeemkromme gaat door de oorsprong
omdat de kring gesloten is.

**Bron:** algemene pomptheorie, bijv. Gülich, J.F., *Centrifugal Pumps*, Springer;
Perry's *Chemical Engineers' Handbook*, sectie Pumps.

---

## [W10] Stoomklep TV-101 — kritische en subkritische stroming

**Wet:** stroming van een samendrukbaar medium door een vernauwing. Boven een
kritische drukverhouding is de stroming gesmoord: het debiet hangt dan niet meer
af van de tegendruk.

```
x    = (p_leiding − p_mantel) / p_leiding
x_k  = F_γ · x_T                                     (kritische drukvalverhouding; demo 0,45)
Y    = 1 − min(x, x_k) / (3·x_k)                     (expansiefactor; 2/3 bij kritisch)
ṁ    = Kv · Y · √(ρ_ref · min(x, x_k) · p_leiding · ρ₁ / Δp_ref) / 3600      [kg/s]
Kv   = Kv_max · stand                                (lineaire karakteristiek, stand 0..1)
ρ_ref = 1000 kg/m³ ; Δp_ref = 10⁵ Pa                 (definitie Kv: m³/h water bij 1 bar)
```

- **Kritisch** als x ≥ x_k, dus als p_mantel ≤ 0,55·p_leiding (< 5,5 bar(a)).
  Het debiet hangt dan alleen af van klepstand en leidingdruk.
- **Subkritisch** als p_mantel > 0,55·p_leiding. Het debiet daalt dan met stijgende manteldruk.
- Op de overgang is het debiet continu.

| Symbool | Betekenis | Eenheid |
|---|---|---|
| Kv | klepcoëfficiënt | m³/h |
| ρ₁ | dichtheid stoom vóór de klep [W11] | kg/m³ |
| F_γ | verhouding soortelijke warmtes / 1,4 | − |
| x_T | kritische drukvalverhouding van de klep (fabrikant) | − |

**Les voor operators — PT-102 is het vroege signaal, niet de klepstand.**
Zolang de stroming gesmoord (kritisch) is, hangt het stoomdebiet alleen af van de
klepstand en de leidingdruk, en niet van de manteldruk. De regelaar hoeft de klep
dan niet verder te openen om bij een hogere manteldruk evenveel stoom door te
laten. De klepstand volgt alleen het stoomverbruik (ṁ ∝ stand), en dat volgt de
warmtevraag Q = ṁ_proces·c_p·(SP − T_in). Omdat de circulatie zakt, daalt die
warmtevraag. In de demo gaat de klep daardoor zelfs iets **dicht**
(50,6 % → 46,6 % tussen dag 0 en dag 50), terwijl PT-102 ruim verdubbelt
(2,4 → 5,5 bar(a)). Wie alleen op de klepstand let, ziet de vervuiling in deze fase
dus niet. **De stijgende manteldruk is het vroege signaal.**

Pas als p_mantel boven 0,55·p_leiding komt (subkritisch), gaat de tegendruk tellen
en loopt de klep op. Eerst nauwelijks (laagste punt 46,2 % op dag 61), daarna
steeds sneller: 51 % op dag 90, 68 % op dag 110, 94 % op dag 119 en 100 % op dag 120. Op 100 % blijft de manteldruk onder de 10 bar(a) leidingdruk
(demo ≈ 9,7 bar(a)), omdat de klep zelf een drukval nodig heeft om stoom door te
laten (klepverlies).

**Bron:** IEC 60534-2-1:2011, *Industrial-process control valves — Part 2-1: Flow
capacity — Sizing equations for fluid flow under installed conditions*
(vergelijkingen voor samendrukbare media, vereenvoudigd: geen fitting-factor F_P).

---

## [W11] Stoomdichtheid — ideale gaswet

**Wet:** p·v = R·T (ideaal gas), toegepast op verzadigde stoom bij leidingdruk.

```
ρ₁ = p_leiding / (R_stoom · T_sat(p_leiding))       R_stoom = 461,526 J/(kg·K)
```

**Geldigheid:** bij 10 bar(a) verzadigd is de compressibiliteitsfactor Z ≈ 0,93.
De ideale gaswet geeft daar 4,78 kg/m³ tegen 5,15 kg/m³ in de stoomtabel (−7 %).
Omdat Kv_max een demogetal is, valt dit binnen de afstemming van de klep.

**Bron:** ideale gaswet; R_stoom uit IAPWS-IF97.

---

## [W12] Temperatuurregeling TIC-101 met klepbegrenzing

**Principe:** de regelaar meet T_uit (TT-101) en stuurt de stoomklep (TV-101).
In stap 1 is dat een **ideale stationaire regelaar**: hij kiest precies de
klepstand waarbij T_uit = setpoint, zolang dat binnen 0–100 % kan.

```
NTU          = U_o·A_o / (ṁ·c_p)
T_s,nodig    = (SP − T_in·e^(−NTU)) / (1 − e^(−NTU))          (uit [W1], opgelost naar T_s)
p_mantel     = p_sat(T_s,nodig)                                [W5]
ṁ_stoom      = ṁ·c_p·(SP − T_in) / r(T_s,nodig)                [W4], [W6]
stand        = ṁ_stoom / ṁ_klep(100 %, p_leiding, p_mantel)    [W10]

stand ≤ 1   → status ON_SETPOINT
stand > 1   → stand = 1, p_mantel uit het evenwicht [W4], T_uit < SP → status VALVE_SATURATED
SP ≤ T_in   → klep dicht → status NO_HEAT_DEMAND
handbediening (klepstand opgegeven) → status MANUAL
```

**Betekenis van 100 %:** er is geen regelreserve meer. Elke verdere toename van
R_f laat T_uit onder setpoint zakken.

**Belangrijk voor de les:** het model geeft Q en de circulatieflow **los** terug
naast T_uit. Bij zakkende flow kan T_uit nog op setpoint staan terwijl er minder
warmte naar het proces gaat (Q = ṁ·c_p·(SP − T_in) daalt evenredig met ṁ).

**Bron:** regeltechnisch principe; begrenzing volgt uit [W10].

---

## [W13] Lucht en inerte gassen in de mantel — wet van Dalton en gasfilm

**Wet van Dalton:** in een mengsel van gassen is de totale druk de som van de
partiële drukken. PT-102 meet de totale druk. De stoom condenseert bij de
verzadigingstemperatuur van zijn **eigen** partiële druk.

```
p_stoom   = (1 − y)·p_mantel                      (y = molfractie inert gas bij de wand)
T_s       = T_sat(p_stoom)  <  T_sat(p_mantel)    [W5]
```

**Gasfilm als extra weerstand:** de stoom stroomt naar de koude wand en condenseert
daar. De lucht blijft achter en vormt een laagje waar de stoom doorheen moet
diffunderen. Dat laagje is een weerstand in serie met de condensaatfilm ([W2]).
Het model neemt die weerstand evenredig met y:

```
1/h_eff = 1/h_buiten + (y/y_half)/h_buiten     →     h_eff = h_buiten / (1 + y/y_half)
```

| Symbool | Betekenis | Eenheid | Demo |
|---|---|---|---|
| y | aandeel inert gas (molfractie) | – | 0–0,10 (schuif), tabel H9: 0,05 |
| y_half | aandeel waarbij h_buiten halveert | – | 0,01 |
| h_eff | condensatiecoëfficiënt met inert gas | W/(m²·K) | 8 000 → 1 333 bij y = 0,05 |

**Gedrag (dag 0, y = 0,05):** U_o daalt, dus de regelaar heeft een hogere T_s
nodig. Daarbovenop moet de totale druk nog (1 − y)⁻¹ hoger dan p_sat(T_s).
PT-102 stijgt van 2,41 naar 4,06 bar(a). TV-101 gaat iets verder open
(50,6 → 51,7 %), want bij een hogere manteldruk laat de klep per % minder stoom door.
FT-103, PDT-104 en Q veranderen niet. Het condensaat (TT-106) is 142,3 °C, terwijl
bij PT-102 126,2 → 144,2 °C hoort: **1,8 K onderkoeling**.

**Geldigheid:** y_half = 0,01 is een zelfgekozen demo-instelling in de orde van wat
de literatuur noemt (al ongeveer 1 % lucht verlaagt de condensatie sterk). In
werkelijkheid hoopt lucht zich op op de koudste plek en hangt het effect af van de
ontluchting en de stroming in de mantel. Het model neemt y uniform. Het
condensaat verlaat de mantel op T_s (de condenspot werkt ideaal, keuze 3).

**Bron:** wet van Dalton (algemene thermodynamica); Othmer, D.F. (1929),
*The condensation of steam*, Ind. Eng. Chem. 21, 576–583;
Colburn, A.P. & Hougen, O.A. (1934), *Design of cooler condensers for mixtures of
vapors with noncondensing gases*, Ind. Eng. Chem. 26, 1178–1182; VDI-Wärmeatlas,
hoofdstuk over condensatie met inerte gassen.

---

## [W14] Ondergelopen oppervlak — voelbare warmte en energiebalans van de poel

**Principe:** als de condenspot het condensaat niet goed afvoert, loopt de mantel
onder. Op het ondergelopen deel (aandeel φ van A_o) condenseert geen stoom. Daar
geeft stilstaand water alleen **voelbare warmte** af, met een veel lagere
warmteoverdrachtscoëfficiënt dan condenserende stoom.

Het model verdeelt de pijpen in twee stukken op het procespad:

```
stuk 1 (ondergelopen, φ·A_o):  bron = poel met temperatuur T_p, U_f met h_buiten = h_poel
                               T₁ = T_p − (T_p − T_in)·exp(−U_f·φ·A_o/(ṁ·c_p))       [W1]
                               Q_poel = ṁ·c_p·(T₁ − T_in)
stuk 2 (condenserend, (1−φ)·A_o): bron = stoom op T_s
                               T_uit = T_s − (T_s − T₁)·exp(−U_o·(1−φ)·A_o/(ṁ·c_p))   [W1]
                               Q_cond = ṁ·c_p·(T_uit − T₁),   ṁ_stoom = Q_cond / r     [W4]
energiebalans poel:            ṁ_stoom·c_w·(T_s − T_p) = Q_poel
totaal:                        Q = ṁ_stoom·(r + c_w·(T_s − T_p))
```

Het condensaat stroomt door de poel en verlaat de mantel op T_p (TT-106). De
balans daalt monotoon in T_p; het model vindt T_p met bisectie tussen T_in en T_s.
De regelaar zoekt T_s (bisectie) zodat T_uit = SP.

| Symbool | Betekenis | Eenheid | Demo |
|---|---|---|---|
| φ | aandeel ondergelopen oppervlak | – | 0–0,80 (schuif), tabel H9: 0,40 |
| h_poel | staand condensaat → pijpwand (vrije convectie) | W/(m²·K) | 600 |
| c_w | warmtecapaciteit condensaat | J/(kg·K) | 4 200 |
| T_p | temperatuur van de poel = condensaat | K | |

**Gedrag (dag 0, φ = 0,40):** er blijft minder condenserend oppervlak over, dus
PT-102 stijgt van 2,41 naar 3,33 bar(a). De poel levert 61 kW voelbare warmte en
koelt af tot 104,7 °C, terwijl bij PT-102 137,1 °C hoort: **32,4 K onderkoeling**.
FT-103, PDT-104 en Q veranderen niet. TV-101 gaat iets dicht (50,6 → 48,3 %): een
deel van de warmte komt uit het condensaat, dus er is minder stoom nodig. Vanaf
ongeveer φ = 0,8 komt TV-101 op 100 % en zakt TT-101 onder setpoint.

**Geldigheid:** de poel is goed gemengd (één temperatuur) en ligt aan de inlaatkant
van het procespad. In werkelijkheid ligt het ondergelopen deel onderin de mantel en
verdeelt het zich over alle passes; dat verandert de getallen, niet de richting.
De mantel wordt stationair beschouwd: het waterniveau is constant.

**Bron:** energiebalans (eerste hoofdwet); Kern, D.Q. (1950), *Process Heat Transfer*,
McGraw-Hill, hoofdstuk over condensatie en ondergedompelde oppervlakken;
Perry's *Chemical Engineers' Handbook*, sectie Heat Transfer (vrije convectie).

---

## [W15] Versleten pompwaaier — lagere pompkromme

**Principe:** slijtage van de waaier (en een grotere spleet tussen waaier en huis)
verlaagt de opvoerhoogte. Het model schaalt H₀ in de pompkromme van [W9]:

```
ΔP_pomp(V̇) = ρ·g·H₀·(1 − s)·(1 − (V̇/V̇_max)²)          (s = slijtage, aandeel H₀ dat verloren is)
```

| Symbool | Betekenis | Eenheid | Demo |
|---|---|---|---|
| s | verlies aan opvoerhoogte | – | 0–0,40 (schuif), tabel H9: 0,20 |

**Gedrag (dag 0, s = 0,20):** de systeemkromme blijft gelijk, de pompkromme zakt.
Het werkpunt schuift naar minder flow: FT-103 98,3 → 91,8 m³/h. Dezelfde pijp met
minder flow geeft minder drukval ([W8]): PDT-104 0,77 → 0,68 bar. Q daalt evenredig
met de massastroom (1 021 → 954 kW), want TT-101 blijft op setpoint. Er is minder
stoom nodig: TV-101 50,6 → 47,2 %, PT-102 2,41 → 2,37 bar(a).

**Het contrast met vervuiling:** bij vervuiling daalt FT-103 en **stijgt** PDT-104
(nauwere pijp). Bij slijtage dalen ze **allebei**. De flow zakt zonder vernauwing,
dus h_binnen daalt ook ([W7]).

**Geldigheid:** het model laat V̇_max gelijk; in werkelijkheid verschuift ook de
vorm van de kromme. De richting van FT-103 en PDT-104 hangt daar niet van af.

**Bron:** Gülich, J.F., *Centrifugal Pumps*, Springer (slijtage en spleetverliezen);
algemene pomptheorie zoals in [W9].

---

## [W16] Lagere doorzet — energiebalans bij minder flow

**Principe:** de operator verlaagt de doorzet door E-101 (lager toerental van P-101,
smoren in de persleiding of minder voeding; voor E-101 telt alleen de flow). Het
model legt de flow vast op een deel f van het vrije werkpunt uit [W9]:

```
V̇           = f · V̇_werkpunt                         (0,3 ≤ f ≤ 1)
Q           = ṁ·c_p·(SP − T_in)                       [W1]: evenredig met ṁ zolang TT-101 op setpoint staat
ΔP_smoor    = ΔP_pomp(V̇) − ΔP_sys(V̇)  ≥ 0             [W9]: het overschot aan pompdruk wordt gesmoord
```

Met minder flow is minder warmte nodig. De regelaar heeft dan een lagere T_s nodig:
NTU = U_o·A_o/(ṁ·c_p) wordt groter, terwijl U_o maar weinig daalt (h_binnen ∝ v^0,8,
maar de vuillaag is de grootste weerstand).

| Dag | Doorzet | PT-102 | TV-101 | FT-103 | PDT-104 | Q | TT-101 |
|---|---|---|---|---|---|---|---|
| 115 | 100 % | 9,42 bar(a) | 78,8 % | 72,8 m³/h | 1,36 bar | 756 kW | 115,0 °C |
| 115 | 90 % | 8,07 bar(a) | 42,8 % | 65,5 m³/h | 1,11 bar | 681 kW | 115,0 °C |
| 150 | 100 % | 9,75 bar(a) | 100 % | 65,6 m³/h | 1,50 bar | 644 kW | 113,9 °C |
| 150 | 90 % | 9,22 bar(a) | 55,5 % | 59,0 m³/h | 1,22 bar | 613 kW | 115,0 °C |
| 180 | 90 % | 9,82 bar(a) | 100 % | 53,7 m³/h | 1,31 bar | 557 kW | 115,0 °C (TV-101 op 100 % vanaf dag 179) |

**Gedrag:** 10 % minder doorzet zet TV-101 van 78,8 naar 42,8 %. Dat is veel, omdat de
klep vlak onder 100 % in het subkritische gebied werkt: daar levert een kleine
verandering in stoombehoefte een grote verandering in klepstand op ([W10], H5).
Maar de vervuiling groeit door ([W3], lineaire term). Met 90 % doorzet komt TV-101
op dag 179 alsnog op 100 %, 59 dagen later dan bij volle doorzet (dag 120).
Lagere doorzet is dus een **eindige overbrugging**: het reinigen schuift op, maar
blijft nodig. De prijs is productie: elke dag 10 % minder.

**Oefening Beslissen:** doorgaan als TV-101 pas over ≥ 30 dagen (of pas na het
geplande reinigen) op 100 % komt; doorzet verlagen als het geplande reinigen vóór
de dag valt waarop TV-101 ook bij 90 % op 100 % komt (dag 179), en het
productieverlies (1 − f)·dagen niet groter is dan een extra stop (3 dagen); anders
reinigen. De situatie "dag 160, reinigen over 25 dagen" laat zien dat verlagen dan
niet meer helpt, ook al kost het weinig: de overbrugging is te kort.

**Waarom niet de stoomdruk verhogen?** De manteldruk kan niet boven de leidingdruk
komen ([W4], [W10]). De mantel heeft een ontwerpdruk en een veiligheidsklep; een
hogere leidingdruk is een ontwerpbeslissing, niet de keuze van de operator.

**Geldigheid:** T_in en het setpoint blijven gelijk. In werkelijkheid verandert bij
een lagere doorzet ook de rest van het proces (bijv. de kolom); dat zit niet in dit
model. Het model neemt aan dat de vervuilingssnelheid niet van de flow afhangt (zie de
beperking bij [W3]); in werkelijkheid groeit vervuiling bij lagere snelheid vaak sneller.
Het uitstel van 59 dagen is daarom een bovengrens.

**Bron:** energiebalans [W1]; pomp- en systeemkromme [W9].

---

## Vergelijking van de oorzaken (demo-ernst, tabel H9)

Uit `test/storingen.test.js`; het lesboek vult tabel H9 met dezelfde berekening.
Referentie: schone E-101, dag 0. Richting met een drempel van 0,5 %.

| Oorzaak | PT-102 | TV-101 | FT-103 | PDT-104 | Q | Onderkoeling |
|---|---|---|---|---|---|---|
| Geen (dag 0) | 2,41 bar(a) | 50,6 % | 98,3 m³/h | 0,77 bar | 1 021 kW | 0 K |
| Vervuiling, dag 60 | 6,20 ↑ | 46,2 | 84,7 ↓ | 1,11 ↑ | 880 ↓ | 0 K |
| Lucht, y = 0,05 | 4,06 ↑ | 51,7 | 98,3 = | 0,77 = | 1 021 = | 1,8 K |
| Ondergelopen, φ = 0,40 | 3,33 ↑ | 48,3 | 98,3 = | 0,77 = | 1 021 = | 32,4 K |
| Versleten waaier, s = 0,20 | 2,37 ↓ | 47,2 | 91,8 ↓ | 0,68 ↓ | 954 ↓ | 0 K |

---

## Demogetallen (src/config.js)

| Grootheid | Waarde |
|---|---|
| Pijpen | 120 × (25 × 2 mm), L = 4 m, 4 passes, A_o = 37,7 m², koolstofstaal λ = 50 W/(m·K) |
| Procesmedium | ρ 850 kg/m³, c_p 2,2 kJ/(kg·K), μ 0,8 mPa·s, λ 0,13 W/(m·K) |
| Temperaturen | T_in 95 °C, setpoint 115 °C |
| Stoom | leiding 10 bar(a) verzadigd, h_buiten 8 000 W/(m²·K), R_f,buiten 1·10⁻⁴ m²·K/W |
| Vervuiling | R_f∞ 0,6·10⁻³ m²·K/W, τ 60 dagen, k 1,7·10⁻⁵ m²·K/W per dag, λ_vuil 1,0 W/(m·K) |
| Pomp P-101 | H₀ 25 m, V̇_max 150 m³/h (ongewijzigd) |
| Leidingen | k = 5,6·10⁷ Pa/(m³/s)² → E-101 schoon 65 % van de kringwrijving |
| Klep TV-101 | Kv_max 34 m³/h, lineair, x_k = 0,45 → schoon 50,6 % open |
| Storingen | y_half 0,01; h_poel 600 W/(m²·K); c_w 4 200 J/(kg·K); demo-ernst y 0,05, φ 0,40, s 0,20 |
| Oefening Beslissen | reinigen 3 dagen uit bedrijf; doorzet verlagen naar 90 %; doorgaan bij ≥ 30 dagen marge; 6 situaties met gepland reinigen |

Afgestemd gedrag: TV-101 op 100 % vanaf dag 120 (bij 90 % doorzet vanaf dag 179);
circulatie −33 % tussen dag 0 en 150.

Alle getallen zijn zelf gekozen en plausibel, en komen niet van een bestaande installatie.
