'use strict';
// [W5] verzadigingslijn, [W6] verdampingswarmte, [W10] stoomklep
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const { approxRel, approxAbs } = require('./helpers.js');

const u = M.units;

// Referentiewaarden uit de openbare IAPWS-IF97 stoomtabellen.
const STEAM_TABLE = [
  { bar: 1, tSatC: 99.61, rKJ: 2257.4 },
  { bar: 3, tSatC: 133.52, rKJ: 2163.5 },
  { bar: 6, tSatC: 158.83, rKJ: 2085.7 },
  { bar: 10, tSatC: 179.88, rKJ: 2014.4 },
];

test('verzadigingstemperatuur binnen 1 °C van de stoomtabel bij 1, 3, 6, 10 bar(a)', () => {
  for (const row of STEAM_TABLE) {
    const tC = u.kToC(M.saturationTemperature(u.barToPa(row.bar)));
    approxAbs(tC, row.tSatC, 1.0, `T_sat bij ${row.bar} bar(a):`);
  }
});

test('verzadigingsdruk is de inverse van de verzadigingstemperatuur', () => {
  for (const bar of [0.5, 1, 2, 5, 10, 20]) {
    const p = u.barToPa(bar);
    approxRel(M.saturationPressure(M.saturationTemperature(p)), p, 1e-6, `${bar} bar:`);
  }
});

test('verdampingswarmte (Watson) binnen 2 % van de stoomtabel', () => {
  for (const row of STEAM_TABLE) {
    const r = M.latentHeat(M.saturationTemperature(u.barToPa(row.bar)));
    approxRel(r / 1000, row.rKJ, 0.02, `r bij ${row.bar} bar(a):`);
  }
});

test('verdampingswarmte daalt met de druk en is 0 op het kritieke punt', () => {
  let prev = Infinity;
  for (const bar of [1, 2, 4, 8, 16]) {
    const r = M.latentHeat(M.saturationTemperature(u.barToPa(bar)));
    assert.ok(r < prev);
    prev = r;
  }
  assert.equal(M.latentHeat(M.constants.T_CRIT), 0);
});

test('druk buiten het geldigheidsgebied geeft een foutcode, geen onzin', () => {
  assert.throws(() => M.saturationTemperature(100), /PRESSURE_OUT_OF_RANGE/);
  assert.throws(() => M.saturationTemperature(30e6), /PRESSURE_OUT_OF_RANGE/);
});

test('klep: kritisch onder 0,55·p_leiding, subkritisch daarboven', () => {
  const p1 = cfg.steamSide.headerPressure;
  const v = cfg.valve;
  const crit = M.valveFlow(1, p1, 0.30 * p1, v);
  const crit2 = M.valveFlow(1, p1, 0.54 * p1, v);
  const sub = M.valveFlow(1, p1, 0.70 * p1, v);
  assert.equal(crit.critical, true);
  assert.equal(crit2.critical, true);
  assert.equal(sub.critical, false);
  // gesmoord: debiet onafhankelijk van tegendruk
  approxRel(crit.massFlow, crit2.massFlow, 1e-12);
  // subkritisch: minder debiet
  assert.ok(sub.massFlow < crit.massFlow);
  // continu op de overgang
  const below = M.valveFlow(1, p1, 0.55 * p1 - 1, v).massFlow;
  const above = M.valveFlow(1, p1, 0.55 * p1 + 1, v).massFlow;
  approxRel(above, below, 1e-4);
});

test('klep: geen drukverschil of klep dicht → geen stoom; lineaire karakteristiek', () => {
  const p1 = cfg.steamSide.headerPressure;
  assert.equal(M.valveFlow(1, p1, p1, cfg.valve).massFlow, 0);
  assert.equal(M.valveFlow(0, p1, 0.3 * p1, cfg.valve).massFlow, 0);
  const half = M.valveFlow(0.5, p1, 0.3 * p1, cfg.valve).massFlow;
  const full = M.valveFlow(1, p1, 0.3 * p1, cfg.valve).massFlow;
  approxRel(half, full / 2, 1e-12);
});
