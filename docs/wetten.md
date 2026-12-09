# Natuurwetten en formules — E-101

Elk onderwerp in de leermodule hoort bij één of meer van onderstaande wetten.
De nummers **[W1]..[W12]** komen terug in `src/model.js` en in de tests.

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
geeft de dunne-wandvorm een U die 12 % (schoon) tot 17 % (dag 150) te hoog is,
omdat de binnenweerstanden dan steeds zwaarder gaan wegen.

**Bron:** Bergman e.a., *Fundamentals of Heat and Mass Transfer*, hoofdstukken
over eendimensionale geleiding (cilinderwand) en warmtewisselaars.

---

## [W3] Vervuilingsgroei — Kern-Seaton, en de vervuilingslaag

**Wet:** massabalans van de afzetting: neerslag met een constante snelheid,
afslijting evenredig met de laagdikte. Dat geeft een asymptotische groei.

```
R_f(t) = R_f∞ · (1 − e^(−t/τ))         t = tijd sinds laatste reiniging
reinigen:  t := 0  →  R_f = 0
δ      = R_f · λ_vuil                  (laagdikte)
d_eff  = d_i − 2·δ                     (effectieve binnendiameter)
```

| Symbool | Betekenis | Eenheid |
|---|---|---|
| R_f∞ | asymptotische vervuilingsweerstand | m²·K/W |
| τ | tijdconstante van de vervuiling | s (config: 60 dagen) |
| λ_vuil | warmtegeleidingscoëfficiënt van de afzetting | W/(m·K) |
| δ | laagdikte | m |
| d_eff | effectieve doorstroomdiameter | m |

**Eigenschappen:** na één τ is 63 % van R_f∞ bereikt, na 3τ 95 %.

**Geldigheid en aannames:**
- Een uniforme laag in alle pijpen. De ruwheid van de wand blijft gelijk.
- δ = R_f·λ_vuil is de vlakke-laagbenadering. De exacte cilindervorm is
  d_eff = d_i·exp(−2·R_f·λ_vuil/d_i). Bij δ ≈ 1 mm in een pijp van 21 mm scheelt
  dat ongeveer 5 % in δ. Dit is de bevestigde vereenvoudiging. Kandidaat om gelijk
  te trekken met [W2].
- Demowaarde R_f∞ = 2,4·10⁻³ m²·K/W. Dat ligt bewust boven de gebruikelijke
  ontwerpwaarden (ordegrootte 10⁻⁴–10⁻³ m²·K/W), zodat het einde van de
  cyclus binnen de demo zichtbaar wordt.

**Bron:** Kern, D.Q. & Seaton, R.E. (1959), "A theoretical analysis of thermal
surface fouling", *British Chemical Engineering* 4(5), 258–262. Typische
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

**Klep dicht:** dan zakt de mantel naar p_sat(T_in), bij de demogetallen 0,85 bar(a),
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

## [W6] Verdampingswarmte — Watson-correlatie

**Wet:** de verdampingswarmte neemt af naar de kritieke temperatuur en is daar 0
(correspondentie van toestanden).

```
r(T) = r_ref · ((T_k − T)/(T_k − T_ref))^0,38
T_k = 647,096 K ;  T_ref = 373,124 K (kookpunt bij 1 atm) ;  r_ref = 2256,5 kJ/kg
```

**Geldigheid:** vloeistofgebied tot T_k. Met de standaardexponent 0,38 is de
afwijking tussen 1 en 10 bar(a) hooguit 1,8 %. De afwijking neemt toe met de druk:

| p [bar(a)] | stoomtabel r [kJ/kg] | model [kJ/kg] | afwijking |
|---|---|---|---|
| 1 | 2257,4 | 2257,7 | +0,01 % |
| 3 | 2163,5 | 2147,2 | −0,75 % |
| 6 | 2085,7 | 2058,4 | −1,31 % |
| 10 | 2014,4 | 1979,4 | −1,74 % |

De test eist 2 %. Voor de leerdoelen is dat ruim voldoende. De energiebalans
sluit binnen het model altijd exact, omdat beide kanten dezelfde r gebruiken.

**Bron:** Watson, K.M. (1943), "Thermodynamics of the liquid state",
*Industrial & Engineering Chemistry* 35(4), 398–406. Referentiewaarden: IAPWS-IF97.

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
  Demo: Pr = 13,5, L/d = 190, Re ≈ 50 000.
- Nu = 3,66: volledig ontwikkelde laminaire stroming bij constante
  wandtemperatuur. Dat sluit aan bij condenserende stoom. Intreeffecten zijn
  verwaarloosd, wat conservatief is.
- Het overgangsgebied is een bewuste, continue interpolatie en geen natuurwet.
  Het zorgt ervoor dat de grensgevallen (flow → 0) zonder sprongen verlopen.
- Dittus-Boelter is een **empirische correlatie**.

**Gevolg in dit model:** h_binnen wordt berekend met d_eff. In een vernauwde pijp
stijgt de snelheid bij gelijke flow. Daardoor neemt h_binnen in de demo licht
**toe** met de vervuiling (≈ 2 300 → 2 600 W/(m²·K)), ondanks de iets lagere flow.
Het verlies aan U komt volledig van R_f.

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
Een laag van 2 mm (21 → 17 mm) geeft ≈ 2,8× (alleen pijpwrijving: 2,9×; 1/d⁵ zou 2,9× geven).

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

**Wat operators zien:** zolang de stroming kritisch is, verandert de klepstand
nauwelijks terwijl PT-102 stijgt. Het stoomverbruik volgt de warmtevraag, en die
daalt zelfs licht omdat de flow zakt. Pas in het subkritische gebied loopt de klep
snel op naar 100 %. Op 100 % blijft de manteldruk ruim onder de 10 bar(a) leidingdruk
(demo ≈ 8,8 bar(a)), omdat de klep zelf een drukval nodig heeft (klepverlies).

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

## Demogetallen (src/config.js)

| Grootheid | Waarde |
|---|---|
| Pijpen | 120 × (25 × 2 mm), L = 4 m, 4 passes, A_o = 37,7 m², koolstofstaal λ = 50 W/(m·K) |
| Procesmedium | ρ 850 kg/m³, c_p 2,2 kJ/(kg·K), μ 0,8 mPa·s, λ 0,13 W/(m·K) |
| Temperaturen | T_in 95 °C, setpoint 115 °C |
| Stoom | leiding 10 bar(a) verzadigd, h_buiten 8 000 W/(m²·K), R_f,buiten 1·10⁻⁴ m²·K/W |
| Vervuiling | R_f∞ 2,4·10⁻³ m²·K/W, τ 60 dagen, λ_vuil 0,5 W/(m·K) |
| Pomp P-101 | H₀ 25 m, V̇_max 150 m³/h |
| Leidingen | k = 1,6·10⁸ Pa/(m³/s)² |
| Klep TV-101 | Kv_max 20 m³/h, lineair, x_k = 0,45 |

Alle getallen zijn zelf gekozen en plausibel, en komen niet van een bestaande installatie.
