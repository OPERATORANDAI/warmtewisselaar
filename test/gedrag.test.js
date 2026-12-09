'use strict';
// Het gedrag dat de leermodule moet laten zien, over de hele vervuilingscyclus.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const { assertFinite } = require('./helpers.js');

const DAY = M.constants.DAY_SECONDS;
const days = [];
for (let d = 0; d <= cfg.demo.horizonDays; d += 1) days.push(d);
const run = days.map((d) => M.solveSteadyState(cfg, { time: d * DAY }));

test('alle toestanden over de horizon zijn eindig', () => {
  run.forEach((s) => assertFinite(s));
});

test('stoomdruk stijgt, drukval stijgt, circulatie zakt', () => {
  for (let i = 1; i < run.length; i++) {
    assert.ok(run[i].shellPressure >= run[i - 1].shellPressure, `PT-102 daalt op dag ${days[i]}`);
    assert.ok(run[i].exchangerPressureDrop > run[i - 1].exchangerPressureDrop, `PDT-104 daalt op dag ${days[i]}`);
    assert.ok(run[i].flow < run[i - 1].flow, `FT-103 stijgt op dag ${days[i]}`);
  }
});

test('klep komt pas tussen dag 120 en 150 op 100 % en blijft daar', () => {
  const first = run.findIndex((s) => s.control === 'VALVE_SATURATED');
  assert.ok(first >= 0, 'klep raakt nooit verzadigd');
  assert.ok(days[first] >= 120 && days[first] <= 150, `eerste verzadiging op dag ${days[first]}`);
  for (let i = first; i < run.length; i++) {
    assert.equal(run[i].control, 'VALVE_SATURATED');
    assert.ok(run[i].outletTemperature < cfg.process.setpoint);
  }
  for (let i = 0; i < first; i++) {
    assert.ok(Math.abs(run[i].outletTemperature - cfg.process.setpoint) < 1e-6);
  }
});

test('regime: kritisch na reinigen, subkritisch aan het eind', () => {
  assert.equal(run[0].valveRegime, 'CRITICAL');
  assert.equal(run[run.length - 1].valveRegime, 'SUBCRITICAL');
});

test('reinigen zet alles terug naar de begintoestand', () => {
  const after = M.solveSteadyState(cfg, { time: 0 });
  assert.deepEqual(after, run[0]);
  assert.ok(after.shellPressure < run[run.length - 1].shellPressure / 2);
});
