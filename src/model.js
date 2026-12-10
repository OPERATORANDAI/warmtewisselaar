/*
 * Rekenmodel stoomverwarmde warmtewisselaar E-101 met vervuiling.
 *
 * - Puur rekenwerk: geen DOM, geen schermtekst. Uitkomsten bevatten alleen
 *   getallen en statuscodes (bijv. 'VALVE_SATURATED'); de vertaling naar
 *   tekst gebeurt later via de taaltabel.
 * - Intern uitsluitend SI-eenheden: Pa, K, W, kg/s, m, m³/s, s.
 * - Elke formule staat met eenheden, geldigheid en bron in docs/wetten.md;
 *   de nummers [W1]..[W16] verwijzen daarnaar.
 * - Storingen [W13]–[W15]: lucht in de mantel, ondergelopen oppervlak en een
 *   versleten pompwaaier, via options.faults van solveSteadyState.
 * - Lagere doorzet [W16] via options.throughputFactor (oefening Beslissen).
 * - Werkt in Node (require) en in de browser (window.HXModel), zodat het
 *   later in één offline HTML-bestand kan worden opgenomen.
 *
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HXModel = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------------
  // Constanten
  // ---------------------------------------------------------------------
  const G = 9.80665;            // m/s², standaard valversnelling
  const R_STEAM = 461.526;      // J/(kg·K), specifieke gasconstante water (IAPWS)
  const T_CRIT = 647.096;       // K, kritieke temperatuur water (IAPWS)
  const P_CRIT = 22.064e6;      // Pa, kritieke druk water (IAPWS)
  const P_TRIPLE = 611.213;     // Pa, ondergrens IF97 regio 4
  const KELVIN = 273.15;
  const DAY_SECONDS = 86400;

  // Verdampingswarmte r = h_g − h_f [kJ/kg] bij 1..12 bar(a), uit IAPWS-IF97
  // (regio 1 en 2 op de verzadigingslijn; gegenereerd en gecontroleerd met
  // scripts/if97-referentie.js tegen de verificatiewaarden van de norm).
  const LATENT_TABLE_BAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const LATENT_TABLE_KJ = [
    2257.5, 2201.6, 2163.4, 2133.3, 2107.9, 2085.6,
    2065.6, 2047.3, 2030.3, 2014.4, 1999.5, 1985.3,
  ];

  // Storingsinstellingen als de config ze niet geeft (zie src/config.js, faults)
  const DEFAULT_FAULTS = { inertHalvingFraction: 0.01, floodedCoefficient: 600, condensateHeatCapacity: 4200 };

  // Kv-definitie: m³/h water (1000 kg/m³) bij 1 bar drukval.
  const KV_RHO_REF = 1000;      // kg/m³
  const KV_DP_REF = 1e5;        // Pa

  // Overgangen stromingsregimes binnen de pijp.
  const RE_LAMINAR = 2300;
  const RE_TURBULENT_HEAT = 10000;  // ondergrens Dittus-Boelter
  const RE_TURBULENT_FRICTION = 4000; // ondergrens Swamee-Jain (praktisch)
  const NU_LAMINAR = 3.66;          // volledig ontwikkeld, constante wandtemperatuur

  // ---------------------------------------------------------------------
  // Hulpfuncties
  // ---------------------------------------------------------------------
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  /** Bisectie op een monotone functie met f(a) en f(b) van tegengesteld teken. */
  function bisect(f, a, b, absTol, maxIter) {
    let fa = f(a);
    if (fa === 0) return a;
    const fb = f(b);
    if (fb === 0) return b;
    if (Math.sign(fa) === Math.sign(fb)) throw new RangeError('NO_BRACKET');
    let lo = a, hi = b;
    for (let i = 0; i < (maxIter || 200); i++) {
      const mid = 0.5 * (lo + hi);
      const fm = f(mid);
      if (fm === 0 || hi - lo < absTol) return mid;
      if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm; } else { hi = mid; }
    }
    return 0.5 * (lo + hi);
  }

  const units = {
    cToK: (c) => c + KELVIN,
    kToC: (k) => k - KELVIN,
    barToPa: (bar) => bar * 1e5,
    paToBar: (pa) => pa / 1e5,
    m3hToM3s: (m3h) => m3h / 3600,
    m3sToM3h: (m3s) => m3s * 3600,
    kgsToKgh: (kgs) => kgs * 3600,
    wToKw: (w) => w / 1000,
    daysToSeconds: (d) => d * DAY_SECONDS,
  };

  // ---------------------------------------------------------------------
  // [W5] Verzadigingslijn water/stoom — IAPWS-IF97 regio 4
  // ---------------------------------------------------------------------
  const IF97_N = [
    0,
    0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2,
    0.12020824702470e5, -0.32325550322333e7, 0.14915108613530e2,
    -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849,
    0.65017534844798e3,
  ];

  /** Verzadigingstemperatuur [K] bij druk p [Pa]. IF97 vgl. 31. */
  function saturationTemperature(p) {
    if (!(p >= P_TRIPLE && p <= P_CRIT)) throw new RangeError('PRESSURE_OUT_OF_RANGE');
    const n = IF97_N;
    const beta = Math.pow(p / 1e6, 0.25);
    const E = beta * beta + n[3] * beta + n[6];
    const F = n[1] * beta * beta + n[4] * beta + n[7];
    const Gc = n[2] * beta * beta + n[5] * beta + n[8];
    const D = (2 * Gc) / (-F - Math.sqrt(F * F - 4 * E * Gc));
    return (n[10] + D - Math.sqrt((n[10] + D) ** 2 - 4 * (n[9] + n[10] * D))) / 2;
  }

  /** Verzadigingsdruk [Pa] bij temperatuur T [K]. IF97 vgl. 30. */
  function saturationPressure(T) {
    if (!(T >= 273.15 && T <= T_CRIT)) throw new RangeError('TEMPERATURE_OUT_OF_RANGE');
    const n = IF97_N;
    const th = T + n[9] / (T - n[10]);
    const A = th * th + n[1] * th + n[2];
    const B = n[3] * th * th + n[4] * th + n[5];
    const C = n[6] * th * th + n[7] * th + n[8];
    return Math.pow((2 * C) / (-B + Math.sqrt(B * B - 4 * A * C)), 4) * 1e6;
  }

  // [W6] Verdampingswarmte — lineaire interpolatie in de IF97-tabel
  /**
   * Verdampingswarmte r [J/kg] bij verzadigingsdruk p [Pa].
   * Lineair geïnterpoleerd tussen 1 en 12 bar(a); daarbuiten lineair
   * doorgetrokken vanaf het randsegment (alleen gebruikt waar Q ≈ 0, bijv.
   * klep dicht: mantel op p_sat(T_in) < 1 bar).
   */
  function latentHeatAtPressure(p) {
    const bar = p / 1e5;
    const xs = LATENT_TABLE_BAR, ys = LATENT_TABLE_KJ;
    let i = 0;
    while (i < xs.length - 2 && bar > xs[i + 1]) i++;
    const w = (bar - xs[i]) / (xs[i + 1] - xs[i]);
    return (ys[i] + w * (ys[i + 1] - ys[i])) * 1000;
  }

  /** Verdampingswarmte r [J/kg] bij verzadigingstemperatuur T [K]. */
  function latentHeat(T) {
    return latentHeatAtPressure(saturationPressure(T));
  }

  // [W11] Stoomdichtheid — ideale gaswet bij verzadiging
  /** Dichtheid [kg/m³] van verzadigde stoom bij druk p [Pa], ideaal gas. */
  function steamDensity(p) {
    return p / (R_STEAM * saturationTemperature(p));
  }

  // ---------------------------------------------------------------------
  // [W3] Vervuiling — Kern-Seaton plus lineaire groei
  // ---------------------------------------------------------------------
  /**
   * R_f(t) [m²·K/W]; t = tijd sinds laatste reiniging [s].
   *   R_f = R_f∞·(1 − e^(−t/τ))  +  k·t
   * Eerste term: evenwicht tussen afzetting en wegspoelen (Kern-Seaton).
   * Tweede term: afzetting die niet wegspoelt (kristallisatie), groeit lineair; k in m²·K/(W·s).
   */
  function foulingResistance(t, rInf, tau, linearRate) {
    if (t <= 0) return 0;
    return rInf * (1 - Math.exp(-t / tau)) + (linearRate || 0) * t;
  }

  /**
   * Effectieve binnendiameter [m] uit de cilindrische laagweerstand,
   * consistent met [W2]:  R_f = d_i·ln(d_i/d_eff)/(2·λ_vuil)
   *   →  d_eff = d_i · exp(−2·R_f·λ_vuil/d_i)
   */
  function effectiveDiameter(rf, depositConductivity, dIn) {
    return dIn * Math.exp((-2 * rf * depositConductivity) / dIn);
  }

  /** Laagdikte δ [m] = (d_i − d_eff)/2. */
  function depositThickness(rf, depositConductivity, dIn) {
    return (dIn - effectiveDiameter(rf, depositConductivity, dIn)) / 2;
  }

  // ---------------------------------------------------------------------
  // Geometrie
  // ---------------------------------------------------------------------
  function innerDiameter(ex) {
    return ex.outerDiameter - 2 * ex.wallThickness;
  }

  /** Buitenoppervlak A_o [m²] = N·π·d_o·L. */
  function outerArea(ex) {
    return ex.tubeCount * Math.PI * ex.outerDiameter * ex.length;
  }

  /** Doorstroomd oppervlak per pass [m²] bij (effectieve) diameter d. */
  function flowAreaPerPass(ex, d) {
    return (ex.tubeCount / ex.passes) * Math.PI * d * d / 4;
  }

  // ---------------------------------------------------------------------
  // [W7] Warmteoverdracht binnenzijde — Nusselt
  // ---------------------------------------------------------------------
  function dittusBoelter(re, pr) {
    return 0.023 * Math.pow(re, 0.8) * Math.pow(pr, 0.4);
  }

  /**
   * Nusselt-getal in de pijp:
   *   Re ≤ 2300          → 3,66 (laminair, constante wandtemperatuur)
   *   Re ≥ 10 000        → Dittus-Boelter (verwarmen: exponent Pr 0,4)
   *   daartussen         → lineaire interpolatie in Re
   */
  function nusseltInside(re, pr) {
    if (re <= RE_LAMINAR) return NU_LAMINAR;
    if (re >= RE_TURBULENT_HEAT) return dittusBoelter(re, pr);
    const w = (re - RE_LAMINAR) / (RE_TURBULENT_HEAT - RE_LAMINAR);
    return NU_LAMINAR + w * (dittusBoelter(RE_TURBULENT_HEAT, pr) - NU_LAMINAR);
  }

  // ---------------------------------------------------------------------
  // [W2] Totale warmtedoorgangscoëfficiënt op buitenoppervlak
  // ---------------------------------------------------------------------
  /**
   * 1/U_o = d_o/(d_i·h_i) + R_f,i·d_o/d_i + d_o·ln(d_o/d_i)/(2λ_w) + R_f,o + 1/h_o
   * Geeft U_o [W/(m²·K)] en de afzonderlijke weerstanden [m²·K/W].
   */
  function overallCoefficient(p) {
    const ratio = p.dOut / p.dIn;
    const resistances = {
      inside: ratio / p.hIn,
      foulingInside: p.foulingInside * ratio,
      wall: (p.dOut * Math.log(ratio)) / (2 * p.wallConductivity),
      foulingOutside: p.foulingOutside,
      outside: 1 / p.hOut,
    };
    const total = resistances.inside + resistances.foulingInside + resistances.wall
      + resistances.foulingOutside + resistances.outside;
    return { U: 1 / total, totalResistance: total, resistances };
  }

  // ---------------------------------------------------------------------
  // [W1] Logaritmisch gemiddeld temperatuurverschil en uitlaattemperatuur
  // ---------------------------------------------------------------------
  /** ΔT_lm [K] uit de twee eindverschillen; met de juiste limieten. */
  function lmtd(dT1, dT2) {
    if (dT1 <= 0 || dT2 <= 0) return 0;          // limiet: één eind zonder drijvende kracht
    if (Math.abs(dT1 - dT2) <= 1e-9 * Math.max(dT1, dT2)) return 0.5 * (dT1 + dT2);
    return (dT1 - dT2) / Math.log(dT1 / dT2);
  }

  /**
   * Uitlaattemperatuur [K] bij condenserende stoom (T_s constant):
   *   T_uit = T_s − (T_s − T_in)·exp(−U·A/(ṁ·c_p))
   * Dit is Q = U·A·ΔT_lm, exact opgelost naar T_uit.
   */
  function outletTemperature(Ts, Tin, UA, mcp) {
    if (Ts <= Tin) return Tin;     // stoom warmer dan proces is vereist voor condensatie
    if (mcp <= 0) return Ts;       // geen flow: proces neemt de stoomtemperatuur aan
    return Ts - (Ts - Tin) * Math.exp(-UA / mcp);
  }

  // ---------------------------------------------------------------------
  // [W8] Drukval in de pijpen — Darcy-Weisbach
  // ---------------------------------------------------------------------
  function swameeJain(re, relRoughness) {
    const x = Math.log10(relRoughness / 3.7 + 5.74 / Math.pow(re, 0.9));
    return 0.25 / (x * x);
  }

  /** Darcy-wrijvingsfactor f [-]. */
  function frictionFactor(re, relRoughness) {
    if (re <= 0) throw new RangeError('REYNOLDS_NOT_POSITIVE');
    if (re <= RE_LAMINAR) return 64 / re;
    if (re >= RE_TURBULENT_FRICTION) return swameeJain(re, relRoughness);
    const w = (re - RE_LAMINAR) / (RE_TURBULENT_FRICTION - RE_LAMINAR);
    return 64 / RE_LAMINAR + w * (swameeJain(RE_TURBULENT_FRICTION, relRoughness) - 64 / RE_LAMINAR);
  }

  /**
   * Drukval over de pijpbundel [Pa] bij volumestroom flow [m³/s] en
   * effectieve diameter d [m]:
   *   ΔP = n_pass·(f·L/d + K_pass)·ρ·v²/2
   */
  function exchangerPressureDrop(flow, cfg, d) {
    const ex = cfg.exchanger;
    const fl = cfg.process;
    if (flow <= 0) return { friction: 0, minor: 0, total: 0, velocity: 0, reynolds: 0, frictionFactor: 0 };
    const v = flow / flowAreaPerPass(ex, d);
    const re = (fl.density * v * d) / fl.viscosity;
    const f = frictionFactor(re, ex.roughness / d);
    const dyn = 0.5 * fl.density * v * v;
    const friction = ex.passes * f * (ex.length / d) * dyn;
    const minor = ex.passes * ex.minorLossPerPass * dyn;
    return { friction, minor, total: friction + minor, velocity: v, reynolds: re, frictionFactor: f };
  }

  // ---------------------------------------------------------------------
  // [W9] Pompkromme, systeemkromme en werkpunt (gesloten kring)
  // ---------------------------------------------------------------------
  /** Opvoerdruk pomp [Pa]: ρ·g·H₀·(1 − (V/V_max)²). */
  function pumpPressure(flow, cfg) {
    const p = cfg.pump;
    return cfg.process.density * G * p.shutoffHead * (1 - (flow / p.maxFlow) ** 2);
  }

  /** Systeemdruk [Pa]: alleen wrijving (gesloten kring, geen statische hoogte). */
  function systemPressure(flow, cfg, d) {
    return cfg.piping.resistance * flow * flow + exchangerPressureDrop(flow, cfg, d).total;
  }

  /** Werkpunt: volumestroom [m³/s] waarbij pompkromme = systeemkromme. */
  function operatingPoint(cfg, d) {
    const flow = bisect(
      (q) => pumpPressure(q, cfg) - systemPressure(q, cfg, d),
      0, cfg.pump.maxFlow, 1e-12, 200
    );
    return { flow, pumpPressure: pumpPressure(flow, cfg) };
  }

  // ---------------------------------------------------------------------
  // [W10] Stoomklep — IEC 60534-2-1 (samendrukbaar medium)
  // ---------------------------------------------------------------------
  /**
   * Massastroom door de klep [kg/s].
   *   x   = (p1 − p2)/p1
   *   x_k = F_γ·x_T  (kritische drukvalverhouding)
   *   Y   = 1 − min(x, x_k)/(3·x_k)
   *   ṁ   = Kv·Y·√(ρ_ref·min(x, x_k)·p1·ρ1 / Δp_ref) / 3600
   * Kritisch (gesmoord) als x ≥ x_k: dan hangt ṁ niet meer af van p2.
   * Lineaire karakteristiek: Kv = Kv_max · stand.
   */
  function valveFlow(opening, pUp, pDown, valveCfg) {
    const x = Math.max(0, (pUp - pDown) / pUp);
    const xk = valveCfg.criticalPressureDropRatio;
    const xe = Math.min(x, xk);
    const Y = 1 - xe / (3 * xk);
    const kv = valveCfg.kvMax * clamp(opening, 0, 1);
    const rho1 = steamDensity(pUp);
    const massFlow = (kv / 3600) * Y * Math.sqrt((KV_RHO_REF * xe * pUp * rho1) / KV_DP_REF);
    return { massFlow, critical: x >= xk, pressureDropRatio: x, expansionFactor: Y };
  }

  // ---------------------------------------------------------------------
  // [W4] Stoomzijde: evenwicht klepdebiet = condensatie
  // ---------------------------------------------------------------------
  /** Condensaatstroom [kg/s] = Q/r bij manteldruk p. */
  function condensationRate(p, Tin, UA, mcp) {
    const Ts = saturationTemperature(p);
    const Tout = outletTemperature(Ts, Tin, UA, mcp);
    return (mcp * (Tout - Tin)) / latentHeat(Ts);
  }

  /**
   * Manteldruk [Pa] bij gegeven klepstand: het punt waar wat de klep
   * doorlaat gelijk is aan wat er condenseert.
   * Klep dicht → mantel komt op de verzadigingsdruk van T_in (geen warmte).
   */
  function solveShellPressure(opening, pHeader, Tin, UA, mcp, valveCfg) {
    return solveShellPressureWith(opening, pHeader, saturationPressure(Tin),
      (p) => condensationRate(p, Tin, UA, mcp), valveCfg);
  }

  /** Idem, met een willekeurige condensatiefunctie ṁ(p) en ondergrens pLow (klep dicht). */
  function solveShellPressureWith(opening, pHeader, pLow, condensation, valveCfg) {
    if (opening <= 0 || pHeader <= pLow) return pLow;
    return bisect(
      (p) => valveFlow(opening, pHeader, p, valveCfg).massFlow - condensation(p),
      pLow, pHeader, 1e-7, 300
    );
  }

  // ---------------------------------------------------------------------
  // [W13] Lucht / inert gas in de mantel
  // ---------------------------------------------------------------------
  /**
   * Condensatiecoëfficiënt met inert gas: de gaslaag bij de wand is een extra
   * weerstand in serie met de condensaatfilm, evenredig met het aandeel inert gas y:
   *   1/h_eff = 1/h_buiten + (y/y_half)/h_buiten   →   h_eff = h_buiten / (1 + y/y_half)
   * y_half = aandeel waarbij h_buiten halveert (demo-instelling, zie config).
   */
  function inertCondensingCoefficient(h, y, yHalf) {
    return y > 0 ? h / (1 + y / yHalf) : h;
  }

  /** Partiële stoomdruk [Pa] bij totale manteldruk p en molfractie inert gas y (wet van Dalton). */
  function steamPartialPressure(p, y) {
    return p * (1 - (y || 0));
  }

  // ---------------------------------------------------------------------
  // [W14] Ondergelopen oppervlak (condensaat blijft staan)
  // ---------------------------------------------------------------------
  /**
   * Warmteoverdracht bij condensatietemperatuur Ts [K].
   * Zonder ondergelopen deel (UAf = 0): [W1] zoals altijd.
   * Met ondergelopen deel: het proces stroomt eerst langs het ondergelopen
   * oppervlak (bron: condensaatpoel met temperatuur Tp, alleen voelbare warmte),
   * daarna langs het condenserende oppervlak (bron: Ts). De poel wordt gevoed
   * door het condensaat en koelt dat af:
   *   ṁ_stoom·c_w·(Ts − Tp) = Q_poel,   ṁ_stoom = Q_condensatie / r
   * Tp volgt met bisectie tussen T_in en Ts (de balans daalt monotoon in Tp).
   * Geeft { Tout, Q, steam, Tcond, Qflooded, r }; Tcond = temperatuur van het
   * afgevoerde condensaat.
   */
  function heatTransfer(Ts, Tin, UAc, UAf, mcp, cw) {
    const r = latentHeat(Ts);
    if (!(UAf > 0)) {
      const Tout = outletTemperature(Ts, Tin, UAc, mcp);
      const Q = mcp * (Tout - Tin);
      return { Tout, Q, steam: Q / r, Tcond: Ts, Qflooded: 0, r };
    }
    if (Ts <= Tin) return { Tout: Tin, Q: 0, steam: 0, Tcond: Ts, Qflooded: 0, r };
    const at = (Tp) => {
      const T1 = outletTemperature(Tp, Tin, UAf, mcp);
      const Tout = outletTemperature(Ts, T1, UAc, mcp);
      return { Tout, Qf: mcp * (T1 - Tin), Qc: mcp * (Tout - T1) };
    };
    const Tp = bisect((x) => { const a = at(x); return (a.Qc / r) * cw * (Ts - x) - a.Qf; }, Tin, Ts, 1e-7, 200);
    const a = at(Tp);
    return { Tout: a.Tout, Q: a.Qf + a.Qc, steam: a.Qc / r, Tcond: Tp, Qflooded: a.Qf, r };
  }

  /**
   * Richting van de verandering van DCS-signalen van toestand ref naar s:
   * 'UP', 'DOWN' of 'SAME' (relatieve verandering binnen relTol, standaard 0,5 %).
   */
  function signalDirections(ref, s, relTol) {
    const tol = relTol === undefined ? 0.005 : relTol;
    const dir = (a, b) => {
      const d = (b - a) / Math.abs(a);
      return d > tol ? 'UP' : d < -tol ? 'DOWN' : 'SAME';
    };
    return {
      pt102: dir(ref.shellPressure, s.shellPressure),
      pdt104: dir(ref.exchangerPressureDrop, s.exchangerPressureDrop),
      ft103: dir(ref.flow, s.flow),
      q: dir(ref.heatDuty, s.heatDuty),
      valve: dir(ref.valveOpening, s.valveOpening),
    };
  }

  // ---------------------------------------------------------------------
  // Volledige stationaire toestand
  // ---------------------------------------------------------------------
  /**
   * Rekent de stationaire toestand van E-101 uit.
   * @param cfg     configuratie (zie src/config.js)
   * @param options { time: s sinds reiniging (standaard 0),
   *                  valveOpening: 0..1 voor handbediening; weglaten = regelaar TIC-101,
   *                  faults: { inertFraction 0..0,5 [W13], floodedFraction 0..0,95 [W14],
   *                            impellerWear 0..0,9 [W15] } — weglaten = geen storing,
   *                  throughputFactor: 0,3..1 — lagere doorzet [W16], weglaten = 1 }
   * @returns object met SI-grootheden en statuscodes.
   */
  function solveSteadyState(cfg, options) {
    const opts = options || {};
    const time = opts.time || 0;
    const ex = cfg.exchanger;
    const fl = cfg.process;
    const st = cfg.steamSide;
    const Tin = fl.inletTemperature;
    const SP = fl.setpoint;
    const pHeader = st.headerPressure;
    const FC = cfg.faults || DEFAULT_FAULTS;
    const fo = opts.faults || {};
    const y = clamp(fo.inertFraction || 0, 0, 0.5);
    const phi = clamp(fo.floodedFraction || 0, 0, 0.95);
    const wear = clamp(fo.impellerWear || 0, 0, 0.9);
    const throughput = opts.throughputFactor === undefined ? 1 : clamp(opts.throughputFactor, 0.3, 1);
    // [W15] Versleten waaier: lagere opvoerhoogte H₀ in de pompkromme
    const pumpCfg = wear > 0
      ? Object.assign({}, cfg, { pump: Object.assign({}, cfg.pump, { shutoffHead: cfg.pump.shutoffHead * (1 - wear) }) })
      : cfg;

    // Vervuiling → laagdikte → effectieve diameter
    const dIn = innerDiameter(ex);
    const rf = foulingResistance(time, cfg.fouling.asymptoticResistance, cfg.fouling.timeConstant, cfg.fouling.linearRate);
    const dEff = effectiveDiameter(rf, cfg.fouling.depositConductivity, dIn);
    const delta = (dIn - dEff) / 2;

    // Hydrauliek: werkpunt pomp P-101 in de gesloten kring
    const op = operatingPoint(pumpCfg, dEff);
    // [W16] Lagere doorzet: de operator zet de circulatie op een deel f van het vrije werkpunt
    // (lager toerental of smoren); E-101 ziet alleen de lagere volumestroom.
    const flow = op.flow * throughput;
    const hyd = exchangerPressureDrop(flow, cfg, dEff);

    // Warmteoverdracht
    const pr = (fl.viscosity * fl.heatCapacity) / fl.conductivity;
    const nu = nusseltInside(hyd.reynolds, pr);
    const hIn = (nu * fl.conductivity) / dEff;
    const hOut = inertCondensingCoefficient(st.condensingCoefficient, y, FC.inertHalvingFraction);   // [W13]
    const wallSide = {
      hIn, foulingInside: rf, foulingOutside: st.foulingResistance,
      dOut: ex.outerDiameter, dIn, wallConductivity: ex.wallConductivity,
    };
    const uo = overallCoefficient(Object.assign({ hOut }, wallSide));
    const uf = phi > 0 ? overallCoefficient(Object.assign({ hOut: FC.floodedCoefficient }, wallSide)) : null; // [W14]
    const area = outerArea(ex);
    const UAc = uo.U * area * (1 - phi);
    const UAf = uf ? uf.U * area * phi : 0;
    const UA = UAc + UAf;
    const massFlow = flow * fl.density;
    const mcp = massFlow * fl.heatCapacity;
    const heat = (Ts) => heatTransfer(Ts, Tin, UAc, UAf, mcp, FC.condensateHeatCapacity);
    // [W13] Dalton: de stoom condenseert bij de verzadigingstemperatuur van zijn partiële druk
    const TsOfP = (p) => saturationTemperature(steamPartialPressure(p, y));
    const pOfTs = (Ts) => saturationPressure(Ts) / (1 - y);
    const pLow = pOfTs(Tin);
    const condensation = (p) => heat(TsOfP(p)).steam;

    // Klepstand en manteldruk
    let opening, pShell, control;
    if (opts.valveOpening !== undefined) {
      control = 'MANUAL';
      opening = clamp(opts.valveOpening, 0, 1);
      pShell = solveShellPressureWith(opening, pHeader, pLow, condensation, cfg.valve);
    } else if (SP <= Tin) {
      control = 'NO_HEAT_DEMAND';
      opening = 0;
      pShell = pLow;
    } else {
      // Ideale regelaar: benodigde T_s volgt uit de uitlaatvergelijking
      // (exact zonder ondergelopen deel, anders met bisectie op T_s).
      const TsHeader = TsOfP(pHeader);
      let TsReq;
      if (phi <= 0) {
        const e = mcp > 0 ? Math.exp(-UA / mcp) : 0;
        TsReq = (SP - Tin * e) / (1 - e);
      } else {
        TsReq = heat(TsHeader).Tout > SP ? bisect((T) => heat(T).Tout - SP, Tin, TsHeader, 1e-7, 200) : Infinity;
      }
      let openReq = Infinity, pReq = NaN;
      if (TsReq < TsHeader) {
        pReq = pOfTs(TsReq);
        const steamReq = phi > 0 ? heat(TsReq).steam : (mcp * (SP - Tin)) / latentHeat(TsReq);
        const capacity = valveFlow(1, pHeader, pReq, cfg.valve).massFlow;
        openReq = capacity > 0 ? steamReq / capacity : Infinity;
      }
      if (openReq <= 1) {
        control = 'ON_SETPOINT';
        opening = openReq;
        pShell = pReq;
      } else {
        control = 'VALVE_SATURATED';
        opening = 1;
        pShell = solveShellPressureWith(1, pHeader, pLow, condensation, cfg.valve);
      }
    }

    const Ts = TsOfP(pShell);
    const ht = heat(Ts);
    const Tout = ht.Tout;
    const Q = ht.Q;
    const valve = valveFlow(opening, pHeader, pShell, cfg.valve);
    const r = ht.r;

    return {
      time,
      // vervuiling en geometrie
      foulingResistance: rf, depositThickness: delta, effectiveDiameter: dEff,
      // hydrauliek
      flow, massFlow, velocity: hyd.velocity, reynolds: hyd.reynolds,
      frictionFactor: hyd.frictionFactor,
      exchangerPressureDrop: hyd.total, exchangerFrictionDrop: hyd.friction,
      pumpPressure: pumpPressure(flow, pumpCfg),
      throttlePressureDrop: Math.max(0, pumpPressure(flow, pumpCfg) - systemPressure(flow, cfg, dEff)),   // 0 zonder smoren
      throughputFactor: throughput,
      // warmteoverdracht
      prandtl: pr, nusselt: nu, hInside: hIn, hOutside: hOut,
      U: phi > 0 ? UA / area : uo.U, resistances: uo.resistances,
      area, UA,
      // stoomzijde
      shellPressure: pShell, steamTemperature: Ts, latentHeat: r,
      steamPartialPressure: steamPartialPressure(pShell, y),
      shellSaturationTemperature: saturationTemperature(pShell),   // wat PT-102 doet verwachten
      condensateTemperature: ht.Tcond, floodedHeat: ht.Qflooded,
      steamFlow: valve.massFlow, valveOpening: opening,
      valveRegime: opening <= 0 ? 'CLOSED' : (valve.critical ? 'CRITICAL' : 'SUBCRITICAL'),
      valvePressureDropRatio: valve.pressureDropRatio,
      // proceszijde
      inletTemperature: Tin, setpoint: SP, outletTemperature: Tout, heatDuty: Q,
      lmtd: lmtd(Ts - Tin, Ts - Tout),
      // regeling en storingen
      control,
      faults: { inertFraction: y, floodedFraction: phi, impellerWear: wear },
    };
  }

  return {
    constants: { G, R_STEAM, T_CRIT, P_CRIT, KELVIN, DAY_SECONDS, NU_LAMINAR, RE_LAMINAR, RE_TURBULENT_HEAT },
    units,
    bisect,
    saturationTemperature, saturationPressure, latentHeat, latentHeatAtPressure, steamDensity,
    latentTable: { bar: LATENT_TABLE_BAR.slice(), kJPerKg: LATENT_TABLE_KJ.slice() },
    foulingResistance, effectiveDiameter, depositThickness,
    innerDiameter, outerArea, flowAreaPerPass,
    dittusBoelter, nusseltInside, overallCoefficient,
    lmtd, outletTemperature,
    frictionFactor, exchangerPressureDrop,
    pumpPressure, systemPressure, operatingPoint,
    valveFlow, condensationRate, solveShellPressure, solveShellPressureWith,
    inertCondensingCoefficient, steamPartialPressure, heatTransfer, signalDirections,
    solveSteadyState,
  };
});
