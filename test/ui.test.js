'use strict';
// Taaltabel en offline bouw: alle schermtekst komt uit src/i18n.js.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../src/i18n.js');
const { buildHtml, OUT } = require('../scripts/build.js');

const ROOT = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(ROOT, 'src/ui/app.js'), 'utf8');
const template = fs.readFileSync(path.join(ROOT, 'src/ui/index.html'), 'utf8');
const nl = I18N.get('nl');

test('elke t()-sleutel in de app bestaat in de taaltabel', () => {
  const keys = [...app.matchAll(/\bt\('([a-zA-Z0-9_.-]+)'\s*[,)]/g)].map((m) => m[1]);
  assert.ok(keys.length > 30);
  for (const k of keys) assert.ok(k in nl.text, `ontbrekende sleutel: ${k}`);
});

test('elke data-i18n-sleutel in het sjabloon bestaat in de taaltabel', () => {
  const keys = [...template.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 10);
  for (const k of keys) assert.ok(k in nl.text, `ontbrekende sleutel: ${k}`);
});

test('samengestelde sleutels (unit., val., regime., kind., trend.) bestaan', () => {
  for (const u of ['bar', 'barDiff', 'degC', 'pct', 'm3h', 'kW', 'kgh', 'mm', 'Wm2K', 'm2KW', 'ms']) assert.ok(`unit.${u}` in nl.text, u);
  for (const r of ['CRITICAL', 'SUBCRITICAL', 'CLOSED']) assert.ok(`regime.${r}` in nl.text, r);
  for (const k of ['law', 'correlation', 'assumption']) assert.ok(`kind.${k}` in nl.text, k);
  for (const c of Object.values(nl.components)) {
    for (const v of c.now) assert.ok(`val.${v}` in nl.text, `val.${v}`);
  }
});

test('storingen en oefenen: alle samengestelde sleutels bestaan', () => {
  for (const c of ['fouling', 'air', 'flooded', 'wear']) {
    for (const suf of ['', '.key', '.why', '.expect']) assert.ok(`cause.${c}${suf}` in nl.text, `cause.${c}${suf}`);
  }
  for (const k of ['best', 'ok', 'bad']) assert.ok(`oef.dec.${k}` in nl.text, k);
  for (const k of ['pt102', 'valve', 'ft103', 'pdt104', 'q', 'tt101', 'sub']) {
    assert.ok(`trend.${k}` in nl.text, `trend.${k}`);
    assert.ok(`val.${k}` in nl.text, `val.${k}`);
  }
  assert.ok(/id="paneel-oefenen"/.test(template) && /data-tab="oefenen"/.test(template));
  assert.ok(/id="storingen"/.test(template), 'storingsmenu in de simulator');
});

test('elk klikbaar onderdeel heeft wat, wet (met formule) en storingen', () => {
  const ids = [...app.matchAll(/(?:comp|instrument)\(mode, '([a-z0-9-]+)'/g)].map((m) => m[1]);
  const expected = ['e101-mantel', 'e101-pijpen', 'p101', 'tv101', 'condenspot', 'tt101', 'tic101', 'pt102', 'ft103', 'tt105', 'pdt104', 'tt106'];
  assert.deepEqual([...new Set(ids)].sort(), expected.sort());
  for (const id of expected) {
    const c = nl.components[id];
    assert.ok(c && c.name && c.what, id);
    assert.ok(c.laws.length >= 1 && c.laws.every((l) => l.formula && l.name && ['law', 'correlation', 'assumption'].includes(l.kind)), id);
    assert.ok(c.wrong.length >= 1, id);
  }
});

test('plaatshouders worden ingevuld; ontbrekende sleutel is zichtbaar', () => {
  assert.equal(I18N.t(nl, 'ctrl.dayValue', { day: 7 }), 'Dag 7');
  assert.equal(I18N.t(nl, 'bestaat.niet'), '[bestaat.niet]');
});

test('dist/index.html is actueel en volledig offline', () => {
  const html = buildHtml();
  assert.equal(fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), html, 'dist/index.html is verouderd: draai npm run build');
  assert.ok(!/<script[^>]+src=/i.test(html), 'externe scripts');
  assert.ok(!/<link[^>]+href=/i.test(html), 'externe stylesheets');
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(html.replace(/\/\*[\s\S]*?\*\//g, '')), 'externe URL');
});
