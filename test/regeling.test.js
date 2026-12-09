'use strict';
// [W1]/[W4] energiebalans, [W10] klep, [W12] regeling TIC-101
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const { approxRel, approxAbs, assertFinite, cloneConfig } = require('./helpers.js');

const DAY = M.constants.DAY_SECONDS;

/** Controleert Q_stoom = Q_proces = U·A·ΔT_lm. */
function assertEnergyBalance(s, label) {
  const qSteam = s.steamFlow * s.latentHeat;
  const qProcess = s.massFlow * cfg.process.heatCapacity * (s.outletTemperature - s.inletTemperature);
  const qTransfer = s.UA * M.lmtd(s.steamTemperature - s.inletTemperature, s.steamTemperature - s.outletTemperature);
  approxRel(qProcess, s.heatDuty, 1e-12, `${label} Q_proces:`);
  approxRel(qSteam, qProcess, 1e-6, `${label} Q_stoom vs Q_proces:`);
  approxRel(qTransfer, qProcess, 1e-6, `${label} U·A·ΔT_lm vs Q_proces:`);
}

test('energiebalans sluit: schoon, vervuild en klep verzadigd', () => {
  const cases = [
    ['schoon', M.solveSteadyState(cfg, { time: 0 })],
    ['vervuild', M.solveSteadyState(cfg, { time: 60 * DAY })],
    ['verzadigd', M.solveSteadyState(cfg, { time: 170 * DAY })],
    ['hand 30 %', M.solveSteadyState(cfg, { time: 30 * DAY, valveOpening: 0.3 })],
  ];
  assert.equal(cases[0][1].control, 'ON_SETPOINT');
  assert.equal(cases[2][1].control, 'VALVE_SATURATED');
  for (const [label, s] of cases) {
    assertFinite(s);
    assertEnergyBalance(s, label);
  }
});

test('manteldruk is het evenwicht klepdebiet = condensatie', () => {
  const s = M.solveSteadyState(cfg, { time: 170 * DAY });
  const cond = M.condensationRate(s.shellPressure, s.inletTemperature, s.UA, s.massFlow * cfg.process.heatCapacity);
  approxRel(s.steamFlow, cond, 1e-6);
});

test('klep dicht: Q = 0, T_uit = T_in, geen NaN', () => {
  const s = M.solveSteadyState(cfg, { time: 30 * DAY, valveOpening: 0 });
  assertFinite(s);
  assert.equal(s.heatDuty, 0);
  assert.equal(s.steamFlow, 0);
  assert.equal(s.outletTemperature, s.inletTemperature);
  assert.equal(s.valveRegime, 'CLOSED');
  approxRel(s.shellPressure, M.saturationPressure(s.inletTemperature), 1e-12);
});

test('geen warmtevraag (setpoint ≤ T_in): klep dicht', () => {
  const c = cloneConfig(cfg, (x) => { x.process.setpoint = x.process.inletTemperature - 5; });
  const s = M.solveSteadyState(c, {});
  assert.equal(s.control, 'NO_HEAT_DEMAND');
  assert.equal(s.valveOpening, 0);
  assert.equal(s.heatDuty, 0);
});

test('schoon: regelaar haalt setpoint met weinig stoomdruk en kritische klep', () => {
  const s = M.solveSteadyState(cfg, { time: 0 });
  approxAbs(s.outletTemperature, cfg.process.setpoint, 1e-6);
  assert.ok(s.valveOpening >= 0.45 && s.valveOpening <= 0.55, `klepstand schoon ${s.valveOpening}`);
  assert.ok(s.shellPressure < 3e5, `manteldruk ${s.shellPressure}`);
  assert.equal(s.valveRegime, 'CRITICAL');
});

test('eind vervuiling: klep 100 %, subkritisch, setpoint niet gehaald, mantel < 10 bar(a)', () => {
  const s = M.solveSteadyState(cfg, { time: 180 * DAY });
  assert.equal(s.control, 'VALVE_SATURATED');
  assert.equal(s.valveOpening, 1);
  assert.equal(s.valveRegime, 'SUBCRITICAL');
  assert.ok(s.outletTemperature < cfg.process.setpoint - 0.1);
  assert.ok(s.shellPressure < cfg.steamSide.headerPressure - 0.1e5, `manteldruk ${s.shellPressure}`);
  assert.ok(s.shellPressure > (1 - cfg.valve.criticalPressureDropRatio) * cfg.steamSide.headerPressure);
});

test('Q en flow los van T_uit: flow zakt, T_uit nog op setpoint, minder warmte', () => {
  const a = M.solveSteadyState(cfg, { time: 0 });
  const b = M.solveSteadyState(cfg, { time: 90 * DAY });
  assert.equal(a.control, 'ON_SETPOINT');
  assert.equal(b.control, 'ON_SETPOINT');
  for (const s of [a, b]) {
    assert.equal(typeof s.heatDuty, 'number');
    assert.equal(typeof s.flow, 'number');
    approxAbs(s.outletTemperature, cfg.process.setpoint, 1e-6);
  }
  assert.ok(b.flow < 0.95 * a.flow, 'flow moet duidelijk lager zijn');
  assert.ok(b.heatDuty < 0.95 * a.heatDuty, 'warmte naar proces moet duidelijk lager zijn');
  approxRel(b.heatDuty / a.heatDuty, b.flow / a.flow, 1e-9);  // Q = ṁ·c_p·(SP − T_in)
});

test('handbediening: meer klep → hogere manteldruk en T_uit', () => {
  let prevP = 0, prevT = 0;
  for (const x of [0.1, 0.3, 0.5, 0.7, 1.0]) {
    const s = M.solveSteadyState(cfg, { time: 60 * DAY, valveOpening: x });
    assert.ok(s.shellPressure > prevP && s.outletTemperature > prevT);
    prevP = s.shellPressure;
    prevT = s.outletTemperature;
  }
});
