'use strict';
// [W5] verzadigingslijn, [W6] verdampingswarmte, [W10] stoomklep
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const IF97 = require('../scripts/if97-referentie.js');
const { approxRel, approxAbs } = require('./helpers.js');

const u = M.units;

// Referentiewaarden T_sat uit de openbare IAPWS-IF97 stoomtabellen.
const STEAM_TABLE = [
  { bar: 1, tSatC: 99.61 },
  { bar: 3, tSatC: 133.52 },
  { bar: 6, tSatC: 158.83 },
  { bar: 10, tSatC: 179.88 },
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

test('IF97-referentie reproduceert de verificatiewaarden van de norm', () => {
  for (const v of IF97.VERIFICATION) {
    const h = v.region === 1 ? IF97.enthalpyRegion1(v.p, v.T) : IF97.enthalpyRegion2(v.p, v.T);
    approxRel(h, v.h, 1e-8, `regio ${v.region}, T=${v.T} K, p=${v.p} MPa:`);
  }
});

test('verdampingswarmte: tabel 1..12 bar(a) in stappen van 1 bar', () => {
  assert.deepEqual(M.latentTable.bar, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('verdampingswarmte < 0,5 % van IF97 (h_g − h_f) op de tabelpunten', () => {
  for (const bar of M.latentTable.bar) {
    const p = u.barToPa(bar);
    approxRel(M.latentHeatAtPressure(p), IF97.latentHeatIF97(p), 0.005, `r bij ${bar} bar(a):`);
  }
});

test('verdampingswarmte < 0,5 % van IF97 tussen de tabelpunten (stap 0,1 bar)', () => {
  let worst = 0;
  for (let bar = 1; bar <= 12 + 1e-9; bar += 0.1) {
    const p = u.barToPa(bar);
    const err = Math.abs(M.latentHeatAtPressure(p) / IF97.latentHeatIF97(p) - 1);
    worst = Math.max(worst, err);
    assert.ok(err < 0.005, `r bij ${bar.toFixed(1)} bar(a): afwijking ${(err * 100).toFixed(3)} %`);
  }
  assert.ok(worst < 0.005);
});

test('verdampingswarmte via T en via p is hetzelfde; daalt met de druk', () => {
  let prev = Infinity;
  for (const bar of [1, 2.5, 4, 6.5, 8, 10, 12]) {
    const p = u.barToPa(bar);
    approxRel(M.latentHeat(M.saturationTemperature(p)), M.latentHeatAtPressure(p), 1e-9);
    const r = M.latentHeatAtPressure(p);
    assert.ok(r < prev);
    prev = r;
  }
});

test('verdampingswarmte buiten de tabel (klep dicht, < 1 bar): eindig en plausibel', () => {
  const p = M.saturationPressure(cfg.process.inletTemperature);   // ≈ 0,85 bar(a)
  const r = M.latentHeatAtPressure(p);
  assert.ok(Number.isFinite(r));
  approxRel(r, IF97.latentHeatIF97(p), 0.005);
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
