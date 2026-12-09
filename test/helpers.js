'use strict';
const assert = require('node:assert/strict');

/** Relatieve vergelijking. */
function approxRel(actual, expected, relTol, msg) {
  const err = Math.abs(actual - expected) / Math.max(Math.abs(expected), 1e-30);
  assert.ok(err <= relTol, `${msg || ''} verwacht ${expected}, kreeg ${actual} (rel. fout ${err.toExponential(2)} > ${relTol})`);
}

/** Absolute vergelijking. */
function approxAbs(actual, expected, absTol, msg) {
  assert.ok(Math.abs(actual - expected) <= absTol, `${msg || ''} verwacht ${expected} ± ${absTol}, kreeg ${actual}`);
}

/** Alle numerieke velden van een object eindig (geen NaN/Infinity). */
function assertFinite(obj, path) {
  for (const [k, v] of Object.entries(obj)) {
    const p = path ? `${path}.${k}` : k;
    if (typeof v === 'number') assert.ok(Number.isFinite(v), `${p} is niet eindig: ${v}`);
    else if (v && typeof v === 'object') assertFinite(v, p);
  }
}

/** Diepe kopie van de config, met optionele aanpassingen via een functie. */
function cloneConfig(cfg, mutate) {
  const c = JSON.parse(JSON.stringify(cfg));
  if (mutate) mutate(c);
  return c;
}

module.exports = { approxRel, approxAbs, assertFinite, cloneConfig };
