'use strict';
// Storingen [W13]–[W15]: richting van PT-102, PDT-104, FT-103 en Q per oorzaak.
// De tabel VINGERAFDRUK hieronder is de bron voor de tabel in hoofdstuk 9 van het lesboek:
// de app vult die tabel met M.signalDirections (zelfde functie, zelfde demo-ernst), en de
// laatste test controleert dat de lestabel uit precies deze plaatshouders bestaat.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const LESSONS = require('../src/i18n-lessen.js');
const { approxRel, approxAbs, assertFinite } = require('./helpers.js');

const DAY = 86400;
const demo = cfg.faults.demo;
const base = M.solveSteadyState(cfg, {});

// Oorzaak → toestand met de demo-ernst uit de config
const SCENARIOS = {
  fouling: () => M.solveSteadyState(cfg, { time: demo.foulingDays * DAY }),
  air: () => M.solveSteadyState(cfg, { faults: { inertFraction: demo.inertFraction } }),
  flooded: () => M.solveSteadyState(cfg, { faults: { floodedFraction: demo.floodedFraction } }),
  wear: () => M.solveSteadyState(cfg, { faults: { impellerWear: demo.impellerWear } }),
};

const VINGERAFDRUK = {
  fouling: { pt102: 'UP', pdt104: 'UP', ft103: 'DOWN', q: 'DOWN' },
  air: { pt102: 'UP', pdt104: 'SAME', ft103: 'SAME', q: 'SAME' },
  flooded: { pt102: 'UP', pdt104: 'SAME', ft103: 'SAME', q: 'SAME' },
  wear: { pt102: 'DOWN', pdt104: 'DOWN', ft103: 'DOWN', q: 'DOWN' },
};

for (const [cause, expected] of Object.entries(VINGERAFDRUK)) {
  test(`vingerafdruk ${cause}: PT-102, PDT-104, FT-103 en Q gaan de verwachte kant op`, () => {
    const s = SCENARIOS[cause]();
    assertFinite(s);
    const d = M.signalDirections(base, s);
    for (const k of Object.keys(expected)) assert.equal(d[k], expected[k], `${cause} ${k}`);
    assert.equal(s.control, 'ON_SETPOINT', 'demo-ernst houdt TT-101 op setpoint');
  });
}

test('zonder storing (ernst 0) is de uitkomst identiek aan het basismodel', () => {
  for (const t of [0, 60 * DAY, 150 * DAY]) {
    const a = M.solveSteadyState(cfg, { time: t });
    const b = M.solveSteadyState(cfg, { time: t, faults: { inertFraction: 0, floodedFraction: 0, impellerWear: 0 } });
    for (const k of ['shellPressure', 'flow', 'exchangerPressureDrop', 'heatDuty', 'valveOpening', 'outletTemperature']) {
      assert.equal(b[k], a[k], `${k} op t = ${t / DAY} d`);
    }
    assert.equal(a.condensateTemperature, a.steamTemperature, 'zonder storing: condensaat op T_sat');
  }
});

test('[W13] lucht: h_buiten zakt, condensaat onder T_sat(PT-102) volgens Dalton', () => {
  const y = demo.inertFraction;
  const s = SCENARIOS.air();
  approxRel(s.hOutside, cfg.steamSide.condensingCoefficient / (1 + y / cfg.faults.inertHalvingFraction), 1e-12, 'h_eff');
  approxRel(s.steamPartialPressure, (1 - y) * s.shellPressure, 1e-12, 'Dalton');
  approxAbs(s.condensateTemperature, M.saturationTemperature(s.steamPartialPressure), 1e-9, 'T_cond = T_sat(p_stoom)');
  assert.ok(s.condensateTemperature < s.shellSaturationTemperature - 1, 'condensaat duidelijk onder T_sat(PT-102)');
  // Bij 1 % lucht halveert h_buiten (demo-instelling)
  const half = M.solveSteadyState(cfg, { faults: { inertFraction: cfg.faults.inertHalvingFraction } });
  approxRel(half.hOutside, cfg.steamSide.condensingCoefficient / 2, 1e-12);
});

test('[W14] ondergelopen: condensaat onderkoeld, tussen T_in en T_s, energiebalans sluit', () => {
  const s = SCENARIOS.flooded();
  const cw = cfg.faults.condensateHeatCapacity;
  assert.ok(s.condensateTemperature < s.steamTemperature - 10, 'sterk onderkoeld');
  assert.ok(s.condensateTemperature > s.inletTemperature, 'niet kouder dan het proces');
  // Q = ṁ_stoom·(r + c_w·(T_s − T_cond))
  approxRel(s.heatDuty, s.steamFlow * (s.latentHeat + cw * (s.steamTemperature - s.condensateTemperature)), 1e-5, 'energiebalans mantel');
  approxRel(s.floodedHeat, s.steamFlow * cw * (s.steamTemperature - s.condensateTemperature), 1e-5, 'balans poel');
  approxAbs(s.outletTemperature, s.setpoint, 1e-5, 'TT-101 op setpoint');
});

test('[W14] lucht en ondergelopen: hoe ernstiger, hoe hoger PT-102 (en de proceskant merkt niets)', () => {
  for (const key of ['inertFraction', 'floodedFraction']) {
    let prev = base.shellPressure;
    for (const v of [0.02, 0.1, 0.3, 0.5].filter((x) => key === 'floodedFraction' || x <= 0.1)) {
      const s = M.solveSteadyState(cfg, { faults: { [key]: v } });
      assert.ok(s.shellPressure > prev, `${key} = ${v}`);
      assert.equal(s.flow, base.flow);
      assert.equal(s.exchangerPressureDrop, base.exchangerPressureDrop);
      prev = s.shellPressure;
    }
  }
});

test('zwaar ondergelopen: klep op 100 % en TT-101 onder setpoint', () => {
  const s = M.solveSteadyState(cfg, { faults: { floodedFraction: 0.8 } });
  assert.equal(s.control, 'VALVE_SATURATED');
  assert.ok(s.outletTemperature < s.setpoint - 1);
});

test('[W15] versleten waaier: lagere pompkromme, minder flow en drukval, klep iets dicht', () => {
  const s = SCENARIOS.wear();
  assert.ok(s.flow < base.flow && s.exchangerPressureDrop < base.exchangerPressureDrop);
  assert.ok(s.valveOpening < base.valveOpening, 'klep iets dicht');
  assert.ok(s.valveOpening > base.valveOpening - 0.1, 'maar niet veel');
  // Zelfde diameter: drukval en flow liggen op dezelfde E-101-kromme
  approxRel(s.exchangerPressureDrop, M.exchangerPressureDrop(s.flow, cfg, s.effectiveDiameter).total, 1e-12);
  // Werkpunt op de verlaagde pompkromme
  approxRel(s.pumpPressure, cfg.process.density * M.constants.G * cfg.pump.shutoffHead * (1 - demo.impellerWear)
    * (1 - (s.flow / cfg.pump.maxFlow) ** 2), 1e-9);
  // Q daalt evenredig met de massastroom (setpoint gehaald)
  approxRel(s.heatDuty / base.heatDuty, s.flow / base.flow, 1e-6);
});

test('vervuiling vs. versleten waaier: PDT-104 is het verschil', () => {
  const f = M.signalDirections(base, SCENARIOS.fouling());
  const w = M.signalDirections(base, SCENARIOS.wear());
  assert.equal(f.ft103, w.ft103);
  assert.notEqual(f.pdt104, w.pdt104);
});

test('de tabel in hoofdstuk 9 bestaat uit de plaatshouders van deze vingerafdruk', () => {
  const h9 = LESSONS.get('nl')[9];
  const table = h9.happens.find((b) => b.table).table;
  const rows = Object.keys(VINGERAFDRUK);
  const cols = ['pt102', 'pdt104', 'ft103', 'q'];
  assert.equal(table.rows.length, rows.length);
  table.rows.forEach((row, i) => {
    cols.forEach((c, j) => assert.equal(row[j + 1], `{sig_${rows[i]}_${c}}`, `rij ${rows[i]}, kolom ${c}`));
    assert.equal(row[cols.length + 1], `{sub_${rows[i]}}`, `rij ${rows[i]}, onderkoeling`);
  });
});

test('de acties in hoofdstuk 9 zijn dezelfde als in de diagnose-oefening', () => {
  const I18N = require('../src/i18n.js');
  const nl = I18N.get('nl');
  const h9 = LESSONS.get('nl')[9];
  const table = h9.do.find((b) => b.table).table;
  const rows = Object.keys(VINGERAFDRUK);
  assert.equal(table.rows.length, rows.length);
  table.rows.forEach((row, i) => {
    assert.equal(row[1], `{do_${rows[i]}}`, rows[i]);
    assert.ok(nl.text[`cause.${rows[i]}.do`], `cause.${rows[i]}.do`);
  });
});

test('docs/wetten.md beschrijft de storingen en de lagere doorzet [W13]–[W16]', () => {
  const wetten = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'docs', 'wetten.md'), 'utf8').replace(/\r\n/g, '\n');
  for (const w of ['W13', 'W14', 'W15', 'W16']) assert.ok(wetten.includes(`## [${w}]`), w);
});

test('[W16] lagere doorzet: minder flow en warmte, setpoint langer gehaald', () => {
  const f = cfg.demo.decision.reducedThroughput;
  for (const day of [0, 115]) {
    const a = M.solveSteadyState(cfg, { time: day * DAY });
    const b = M.solveSteadyState(cfg, { time: day * DAY, throughputFactor: f });
    approxRel(b.flow, f * a.flow, 1e-12, 'flow = f × vrij werkpunt');
    approxRel(b.heatDuty, f * a.heatDuty, 1e-6, 'Q ∝ massastroom bij gelijk setpoint');
    assert.ok(b.shellPressure < a.shellPressure && b.valveOpening < a.valveOpening, 'PT-102 en TV-101 omlaag');
    assert.ok(b.exchangerPressureDrop < a.exchangerPressureDrop, 'PDT-104 omlaag');
    assert.ok(b.throttlePressureDrop > 0, 'het overschot aan pompdruk wordt gesmoord');
    approxAbs(a.throttlePressureDrop, 0, 1e-3 * a.pumpPressure, 'zonder verlagen niets gesmoord');
  }
  // Op dag 150 staat TV-101 op 100 %; met lagere doorzet weer op setpoint
  assert.equal(M.solveSteadyState(cfg, { time: 150 * DAY }).control, 'VALVE_SATURATED');
  assert.equal(M.solveSteadyState(cfg, { time: 150 * DAY, throughputFactor: f }).control, 'ON_SETPOINT');
});

test('[W3]+[W16] lagere doorzet stelt het reinigen enkele weken uit, maar voorkomt het niet', () => {
  const f = cfg.demo.decision.reducedThroughput;
  const satDay = (opts) => {
    for (let d = 0; d <= cfg.demo.horizonDays; d++) {
      if (M.solveSteadyState(cfg, Object.assign({ time: d * DAY }, opts)).control === 'VALVE_SATURATED') return d;
    }
    return null;
  };
  const full = satDay({}), reduced = satDay({ throughputFactor: f });
  assert.ok(full >= 120 && full <= 150, `100 % doorzet: TV-101 op 100 % op dag ${full}`);
  assert.ok(reduced !== null, `${f * 100} % doorzet: TV-101 moet binnen ${cfg.demo.horizonDays} dagen alsnog op 100 % komen`);
  assert.ok(reduced - full >= 21 && reduced - full <= 70, `uitstel ${reduced - full} dagen`);
});
