/*
 * Rekenmodel stoomverwarmde warmtewisselaar E-101 met vervuiling.
 *
 * - Puur rekenwerk: geen DOM, geen schermtekst. Uitkomsten bevatten alleen
 *   getallen en statuscodes (bijv. 'VALVE_SATURATED'); de vertaling naar
 *   tekst gebeurt later via de taaltabel.
 * - Intern uitsluitend SI-eenheden: Pa, K, W, kg/s, m, m³/s, s.
 * - Elke formule staat met eenheden, geldigheid en bron in docs/wetten.md;
 *   de nummers [W1]..[W12] verwijzen daarnaar.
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
  // [W3] Vervuiling — Kern-Seaton
  // ---------------------------------------------------------------------
  /** R_f(t) [m²·K/W]; t = tijd sinds laatste reiniging [s]. */
  function foulingResistance(t, rInf, tau) {
    if (t <= 0) return 0;
    return rInf * (1 - Math.exp(-t / tau));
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
    const pLow = saturationPressure(Tin);
    if (opening <= 0 || pHeader <= pLow) return pLow;
    return bisect(
      (p) => valveFlow(opening, pHeader, p, valveCfg).massFlow - condensationRate(p, Tin, UA, mcp),
      pLow, pHeader, 1e-7, 300
    );
  }

  // ---------------------------------------------------------------------
  // Volledige stationaire toestand
  // ---------------------------------------------------------------------
  /**
   * Rekent de stationaire toestand van E-101 uit.
   * @param cfg     configuratie (zie src/config.js)
   * @param options { time: s sinds reiniging (standaard 0),
   *                  valveOpening: 0..1 voor handbediening; weglaten = regelaar TIC-101 }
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

    // Vervuiling → laagdikte → effectieve diameter
    const dIn = innerDiameter(ex);
    const rf = foulingResistance(time, cfg.fouling.asymptoticResistance, cfg.fouling.timeConstant);
    const dEff = effectiveDiameter(rf, cfg.fouling.depositConductivity, dIn);
    const delta = (dIn - dEff) / 2;

    // Hydrauliek: werkpunt pomp P-101 in de gesloten kring
    const op = operatingPoint(cfg, dEff);
    const flow = op.flow;
    const hyd = exchangerPressureDrop(flow, cfg, dEff);

    // Warmteoverdracht
    const pr = (fl.viscosity * fl.heatCapacity) / fl.conductivity;
    const nu = nusseltInside(hyd.reynolds, pr);
    const hIn = (nu * fl.conductivity) / dEff;
    const uo = overallCoefficient({
      hIn, hOut: st.condensingCoefficient, foulingInside: rf, foulingOutside: st.foulingResistance,
      dOut: ex.outerDiameter, dIn, wallConductivity: ex.wallConductivity,
    });
    const area = outerArea(ex);
    const UA = uo.U * area;
    const massFlow = flow * fl.density;
    const mcp = massFlow * fl.heatCapacity;

    // Klepstand en manteldruk
    let opening, pShell, control;
    if (opts.valveOpening !== undefined) {
      control = 'MANUAL';
      opening = clamp(opts.valveOpening, 0, 1);
      pShell = solveShellPressure(opening, pHeader, Tin, UA, mcp, cfg.valve);
    } else if (SP <= Tin) {
      control = 'NO_HEAT_DEMAND';
      opening = 0;
      pShell = solveShellPressure(0, pHeader, Tin, UA, mcp, cfg.valve);
    } else {
      // Ideale regelaar: benodigde T_s volgt exact uit de uitlaatvergelijking.
      const e = mcp > 0 ? Math.exp(-UA / mcp) : 0;
      const TsReq = (SP - Tin * e) / (1 - e);
      const TsHeader = saturationTemperature(pHeader);
      let openReq = Infinity, pReq = NaN;
      if (TsReq < TsHeader) {
        pReq = saturationPressure(TsReq);
        const steamReq = (mcp * (SP - Tin)) / latentHeat(TsReq);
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
        pShell = solveShellPressure(1, pHeader, Tin, UA, mcp, cfg.valve);
      }
    }

    const Ts = saturationTemperature(pShell);
    const Tout = outletTemperature(Ts, Tin, UA, mcp);
    const Q = mcp * (Tout - Tin);
    const valve = valveFlow(opening, pHeader, pShell, cfg.valve);
    const r = latentHeat(Ts);

    return {
      time,
      // vervuiling en geometrie
      foulingResistance: rf, depositThickness: delta, effectiveDiameter: dEff,
      // hydrauliek
      flow, massFlow, velocity: hyd.velocity, reynolds: hyd.reynolds,
      frictionFactor: hyd.frictionFactor,
      exchangerPressureDrop: hyd.total, exchangerFrictionDrop: hyd.friction,
      pumpPressure: op.pumpPressure,
      // warmteoverdracht
      prandtl: pr, nusselt: nu, hInside: hIn, U: uo.U, resistances: uo.resistances,
      area, UA,
      // stoomzijde
      shellPressure: pShell, steamTemperature: Ts, latentHeat: r,
      steamFlow: valve.massFlow, valveOpening: opening,
      valveRegime: opening <= 0 ? 'CLOSED' : (valve.critical ? 'CRITICAL' : 'SUBCRITICAL'),
      valvePressureDropRatio: valve.pressureDropRatio,
      // proceszijde
      inletTemperature: Tin, setpoint: SP, outletTemperature: Tout, heatDuty: Q,
      lmtd: lmtd(Ts - Tin, Ts - Tout),
      // regeling
      control,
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
    valveFlow, condensationRate, solveShellPressure,
    solveSteadyState,
  };
});
