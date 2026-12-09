'use strict';
// [W8] Darcy-Weisbach, [W9] pomp- en systeemkromme
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const { approxRel, cloneConfig } = require('./helpers.js');

const dIn = M.innerDiameter(cfg.exchanger);
const DAY = M.constants.DAY_SECONDS;

test('wrijvingsfactor: 64/Re laminair, Swamee-Jain turbulent, continu daartussen', () => {
  const rr = cfg.exchanger.roughness / dIn;
  approxRel(M.frictionFactor(1000, rr), 0.064, 1e-12);
  const sj = 0.25 / Math.log10(rr / 3.7 + 5.74 / 1e5 ** 0.9) ** 2;
  approxRel(M.frictionFactor(1e5, rr), sj, 1e-12);
  approxRel(M.frictionFactor(2300 + 1e-6, rr), 64 / 2300, 1e-6);
  assert.throws(() => M.frictionFactor(0, rr), /REYNOLDS_NOT_POSITIVE/);
});

test('ΔP ∝ v² bij vaste wrijvingsfactor; turbulent bijna kwadratisch', () => {
  const q = 80 / 3600;
  const a = M.exchangerPressureDrop(q, cfg, dIn);
  const b = M.exchangerPressureDrop(2 * q, cfg, dIn);
  // met de wrijvingsfactor van a vastgehouden is de verhouding precies 4
  const ratioFixedF = (b.total / (b.frictionFactor * cfg.exchanger.length / dIn + cfg.exchanger.minorLossPerPass))
    / (a.total / (a.frictionFactor * cfg.exchanger.length / dIn + cfg.exchanger.minorLossPerPass));
  approxRel(ratioFixedF, 4, 1e-12);
  const ratio = b.total / a.total;
  assert.ok(ratio > 3.6 && ratio <= 4, `verhouding ${ratio}`);
});

test('bij gelijke flow stijgt ΔP sterk met de laagdikte δ (≈ ∝ 1/d⁵)', () => {
  const q = 80 / 3600;
  const clean = M.exchangerPressureDrop(q, cfg, dIn);
  for (const deltaMm of [0.5, 1.0, 1.5, 2.0]) {
    const d = dIn - 2 * deltaMm / 1000;
    const fouled = M.exchangerPressureDrop(q, cfg, d);
    const d5 = (dIn / d) ** 5;
    // alleen pijpwrijving: ∝ f/d⁵, f verandert weinig
    approxRel(fouled.friction / clean.friction, d5, 0.10, `wrijving bij δ = ${deltaMm} mm:`);
    // totaal (incl. in-/uitstroomverliezen ∝ 1/d⁴): tussen 1/d⁴ en 1/d⁵
    const ratio = fouled.total / clean.total;
    assert.ok(ratio >= (dIn / d) ** 4 * 0.97 && ratio <= d5 * 1.03, `totaal bij δ = ${deltaMm} mm: ${ratio}`);
  }
});

test('werkpunt ligt op pompkromme én systeemkromme', () => {
  const op = M.operatingPoint(cfg, dIn);
  approxRel(M.pumpPressure(op.flow, cfg), M.systemPressure(op.flow, cfg, dIn), 1e-8);
  assert.ok(op.flow > 0 && op.flow < cfg.pump.maxFlow);
});

test('gesloten kring: systeemkromme gaat door de oorsprong (geen statische hoogte)', () => {
  assert.equal(M.systemPressure(0, cfg, dIn), 0);
});

test('steilere systeemkromme → minder flow', () => {
  const steep = cloneConfig(cfg, (c) => { c.piping.resistance *= 2; });
  assert.ok(M.operatingPoint(steep, dIn).flow < M.operatingPoint(cfg, dIn).flow);
  // vervuiling maakt de systeemkromme ook steiler
  const d = dIn - 2e-3;
  assert.ok(M.operatingPoint(cfg, d).flow < M.operatingPoint(cfg, dIn).flow);
});

test('schoon levert E-101 60–70 % van de wrijvingsweerstand van de kring', () => {
  const op = M.operatingPoint(cfg, dIn);
  const dpE = M.exchangerPressureDrop(op.flow, cfg, dIn).total;
  const dpPipe = cfg.piping.resistance * op.flow ** 2;
  const share = dpE / (dpE + dpPipe);
  assert.ok(share >= 0.60 && share <= 0.70, `aandeel E-101 ${(share * 100).toFixed(1)} %`);
});

test('circulatie zakt 25–30 % tussen dag 0 en dag 150', () => {
  const a = M.solveSteadyState(cfg, { time: 0 });
  const b = M.solveSteadyState(cfg, { time: 150 * DAY });
  const drop = 1 - b.flow / a.flow;
  assert.ok(drop >= 0.25 && drop <= 0.30, `daling ${(drop * 100).toFixed(1)} %`);
  // het mechanisme: pompkromme = systeemkromme in beide toestanden
  for (const s of [a, b]) {
    approxRel(M.pumpPressure(s.flow, cfg), M.systemPressure(s.flow, cfg, s.effectiveDiameter), 1e-8);
  }
});

test('drukval E-101 stijgt en circulatie daalt met R_f', () => {
  let prevDp = 0, prevFlow = Infinity;
  for (let day = 0; day <= 180; day += 15) {
    const s = M.solveSteadyState(cfg, { time: day * DAY });
    assert.ok(s.exchangerPressureDrop > prevDp || day === 0);
    assert.ok(s.flow < prevFlow);
    prevDp = s.exchangerPressureDrop;
    prevFlow = s.flow;
  }
});
