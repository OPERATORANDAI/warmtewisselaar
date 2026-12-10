'use strict';
// [W1] ΔT_lm, [W2] U_o, [W3] Kern-Seaton, [W7] Nusselt
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const { approxRel, approxAbs } = require('./helpers.js');

const DAY = M.constants.DAY_SECONDS;
const ex = cfg.exchanger;
const dIn = M.innerDiameter(ex);

function uParams(overrides) {
  return Object.assign({
    hIn: 2000, hOut: cfg.steamSide.condensingCoefficient, foulingInside: 0,
    foulingOutside: cfg.steamSide.foulingResistance, dOut: ex.outerDiameter, dIn,
    wallConductivity: ex.wallConductivity,
  }, overrides);
}

test('ΔT_lm: bekende waarde en beide limieten', () => {
  approxRel(M.lmtd(40, 10), 30 / Math.log(4), 1e-12);
  approxRel(M.lmtd(20, 20), 20, 1e-12);            // gelijke einden → rekenkundig gemiddelde
  approxRel(M.lmtd(20, 20 * (1 + 1e-12)), 20, 1e-9);
  assert.equal(M.lmtd(30, 0), 0);                  // één eind zonder drijvende kracht
});

test('U_o op buitenoppervlak volgt de cilinderformule exact', () => {
  const p = uParams({ foulingInside: 1e-3 });
  const ratio = p.dOut / p.dIn;
  const expected = 1 / (ratio / p.hIn + p.foulingInside * ratio
    + p.dOut * Math.log(ratio) / (2 * p.wallConductivity) + p.foulingOutside + 1 / p.hOut);
  approxRel(M.overallCoefficient(p).U, expected, 1e-12);
});

test('U_o verschilt merkbaar van de dunne-wandbenadering (25×2 mm)', () => {
  const p = uParams({ foulingInside: 2e-3 });
  const thick = M.overallCoefficient(p).U;
  const s = ex.wallThickness;
  const thin = 1 / (1 / p.hIn + p.foulingInside + s / p.wallConductivity + p.foulingOutside + 1 / p.hOut);
  const diff = (thin - thick) / thick;
  assert.ok(diff > 0.10, `verschil dunne wand ${(diff * 100).toFixed(1)} % is te klein`);
});

test('R_f = 0: U_o is de schone waarde; R_f(0) = 0 en reinigen zet terug', () => {
  const clean = M.overallCoefficient(uParams({ foulingInside: 0 })).U;
  const fouled = M.overallCoefficient(uParams({ foulingInside: 1e-3 })).U;
  assert.ok(fouled < clean);
  const { asymptoticResistance: rInf, timeConstant: tau } = cfg.fouling;
  assert.equal(M.foulingResistance(0, rInf, tau), 0);
  const s0 = M.solveSteadyState(cfg, { time: 0 });
  assert.equal(s0.foulingResistance, 0);
  assert.equal(s0.depositThickness, 0);
  assert.equal(s0.effectiveDiameter, dIn);
});

test('laagdikte cilindrisch: R_f = d_i·ln(d_i/d_eff)/(2·λ_vuil) klopt terug', () => {
  const lam = cfg.fouling.depositConductivity;
  for (const rf of [1e-4, 1e-3, 2e-3, 3e-3]) {
    const dEff = M.effectiveDiameter(rf, lam, dIn);
    approxRel(dIn * Math.log(dIn / dEff) / (2 * lam), rf, 1e-12, `R_f = ${rf}:`);
    approxRel(M.depositThickness(rf, lam, dIn), (dIn - dEff) / 2, 1e-12);
    // cilindrische laag is dunner dan de vlakke benadering R_f·λ_vuil
    assert.ok(M.depositThickness(rf, lam, dIn) < rf * lam);
  }
  const s = M.solveSteadyState(cfg, { time: 90 * DAY });
  approxRel(s.effectiveDiameter, M.effectiveDiameter(s.foulingResistance, lam, dIn), 1e-12);
  approxRel(s.depositThickness, (dIn - s.effectiveDiameter) / 2, 1e-12);
});

test('Kern-Seaton (zonder k): monotoon stijgend naar R_f∞, 63 % na één τ', () => {
  const { asymptoticResistance: rInf, timeConstant: tau } = cfg.fouling;
  let prev = -1;
  for (let d = 0; d <= 600; d += 10) {
    const rf = M.foulingResistance(d * DAY, rInf, tau);
    assert.ok(rf >= prev && rf <= rInf);
    prev = rf;
  }
  approxRel(M.foulingResistance(tau, rInf, tau), rInf * (1 - Math.exp(-1)), 1e-12);
  approxRel(M.foulingResistance(50 * tau, rInf, tau), rInf, 1e-12);
  assert.equal(M.foulingResistance(tau, rInf, tau, 0), M.foulingResistance(tau, rInf, tau), 'k = 0 is zuiver Kern-Seaton');
});

test('[W3] R_f = R_f∞·(1 − e^(−t/τ)) + k·t: de laag groeit door, met snelheid k op lange termijn', () => {
  const { asymptoticResistance: rInf, timeConstant: tau, linearRate: k } = cfg.fouling;
  assert.ok(k > 0, 'config heeft een lineaire term');
  for (const d of [1, 30, 60, 120, 180]) {
    const t = d * DAY;
    approxRel(M.foulingResistance(t, rInf, tau, k), rInf * (1 - Math.exp(-t / tau)) + k * t, 1e-12, `dag ${d}:`);
  }
  // geen eindwaarde: na 10·τ groeit R_f nog steeds met k per seconde
  const t1 = 10 * tau, t2 = 11 * tau;
  approxRel((M.foulingResistance(t2, rInf, tau, k) - M.foulingResistance(t1, rInf, tau, k)) / (t2 - t1), k, 1e-3);
  assert.ok(M.foulingResistance(10 * tau, rInf, tau, k) > rInf);
  // het model gebruikt beide termen
  approxRel(M.solveSteadyState(cfg, { time: 90 * DAY }).foulingResistance, M.foulingResistance(90 * DAY, rInf, tau, k), 1e-12);
});

test('Nusselt: 3,66 laminair, Dittus-Boelter turbulent, continu daartussen', () => {
  const pr = 13.5;
  assert.equal(M.nusseltInside(0, pr), 3.66);
  assert.equal(M.nusseltInside(1000, pr), 3.66);
  assert.equal(M.nusseltInside(2300, pr), 3.66);
  approxRel(M.nusseltInside(50000, pr), 0.023 * 50000 ** 0.8 * pr ** 0.4, 1e-12);
  approxRel(M.nusseltInside(10000, pr), M.dittusBoelter(10000, pr), 1e-12);
  approxRel(M.nusseltInside(10000 - 1e-6, pr), M.dittusBoelter(10000, pr), 1e-9);
  approxRel(M.nusseltInside(2300 + 1e-6, pr), 3.66, 1e-6);
  // halverwege lineair
  const mid = (2300 + 10000) / 2;
  approxRel(M.nusseltInside(mid, pr), (3.66 + M.dittusBoelter(10000, pr)) / 2, 1e-12);
  // monotoon
  let prev = 0;
  for (let re = 0; re <= 60000; re += 250) {
    const nu = M.nusseltInside(re, pr);
    assert.ok(nu >= prev);
    prev = nu;
  }
});

test('flow → 0: laminair, T_uit → T_s, Q → 0, geen NaN', () => {
  const Ts = 400, Tin = 368.15, UA = 50000;
  const cp = cfg.process.heatCapacity;
  const flows = [20, 5, 1, 1e-2, 1e-4, 1e-6, 0];   // kg/s
  let prevGap = Infinity, prevQ = Infinity;
  for (const m of flows) {
    const Tout = M.outletTemperature(Ts, Tin, UA, m * cp);
    const Q = m * cp * (Tout - Tin);
    assert.ok(Number.isFinite(Tout) && Number.isFinite(Q));
    assert.ok(Ts - Tout <= prevGap && Q <= prevQ);
    prevGap = Ts - Tout;
    prevQ = Q;
    // Q = U·A·ΔT_lm: alleen toetsbaar waar T_s − T_uit niet in afrondruis verdwijnt (NTU ≤ 20)
    if (m > 0 && UA / (m * cp) <= 20) approxRel(Q, UA * M.lmtd(Ts - Tin, Ts - Tout), 1e-6, `m = ${m}:`);
  }
  approxAbs(M.outletTemperature(Ts, Tin, UA, 0), Ts, 0);
  assert.equal(prevQ, 0);
  // in de pijp: bij een kleine flow is de stroming laminair en geldt Nu = 3,66
  const d = dIn;
  const hyd = M.exchangerPressureDrop(1e-6, cfg, d);
  assert.ok(hyd.reynolds < 2300);
  const pr = cfg.process.viscosity * cfg.process.heatCapacity / cfg.process.conductivity;
  assert.equal(M.nusseltInside(hyd.reynolds, pr), 3.66);
  const h0 = M.exchangerPressureDrop(0, cfg, d);
  assert.equal(h0.total, 0);
});

test('stoom niet warmer dan proces → geen warmteoverdracht', () => {
  assert.equal(M.outletTemperature(360, 368.15, 50000, 40000), 368.15);
});
