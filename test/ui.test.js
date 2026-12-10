'use strict';
// Taaltabel en offline bouw: alle schermtekst komt uit src/i18n.js.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../src/i18n.js');
const { buildHtml, OUT, OUT_PAGES } = require('../scripts/build.js');

const ROOT = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(ROOT, 'src/ui/app.js'), 'utf8').replace(/\r\n/g, '\n');   // ook bij een checkout met CRLF
const template = fs.readFileSync(path.join(ROOT, 'src/ui/index.html'), 'utf8').replace(/\r\n/g, '\n');   // ook bij een checkout met CRLF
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

test('elk klikbaar onderdeel heeft wat, wat je ziet, wat er misgaat en de wet bij naam', () => {
  const ids = [...app.matchAll(/(?:comp|instrument)\(mode, '([a-z0-9-]+)'/g)].map((m) => m[1]);
  const expected = ['e101-mantel', 'e101-pijpen', 'p101', 'tv101', 'condenspot', 'tt101', 'tic101', 'pt102', 'ft103', 'tt105', 'pdt104', 'tt106'];
  assert.deepEqual([...new Set(ids)].sort(), expected.sort());
  for (const id of expected) {
    const c = nl.components[id];
    assert.ok(c && c.name && c.what && c.see, id);
    assert.ok(c.wrong.length >= 1, id);
    assert.ok(c.law && c.law.name && c.law.text, `${id}: wet bij naam met een zin`);
    assert.ok(!('laws' in c), `${id}: geen formulekaarten meer`);
  }
});

test('zijpaneel schema (VaPro A): geen formules, korte zinnen, link naar het lesboek', () => {
  // Formules horen in het lesboek (Verdieping). Tekens die op een formule wijzen:
  const FORMULA = /[=·^√∝→⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃]|\b[A-Za-z]_[a-z]|\[W\d+\]/;
  for (const [id, c] of Object.entries(nl.components)) {
    const texts = [c.what, c.see, c.law.name, c.law.text, ...c.wrong];
    for (const txt of texts) {
      assert.ok(!FORMULA.test(txt), `${id}: formule in "${txt}"`);
      for (const zin of txt.split(/(?<=[.!?:])\s+/)) {
        assert.ok(zin.split(/\s+/).length <= 26, `${id}: zin te lang: "${zin}"`);
      }
    }
    assert.ok(c.what.split(/(?<=[.!?])\s+/).length <= 2, `${id}: "wat het doet" in 1–2 zinnen`);
  }
  assert.ok(/info\.more/.test(app) && /COMPONENT_LESSONS\[id\]/.test(app), 'link "Meer in het lesboek, hoofdstuk X"');
  assert.ok(!/class="formule"[^\n]*c\.law/.test(app), 'renderInfo toont geen formule');
});

test('vaste kop: titel en tabbladen in de kop, geen tekst of bediening tussen kop en panelen', () => {
  const head = template.slice(template.indexOf('<header'), template.indexOf('</header>'));
  assert.ok(/data-i18n="app\.title"/.test(head) && /role="tablist"/.test(head), 'titel en tabbladen samen in de kop');
  const between = template.slice(template.indexOf('</header>'), template.indexOf('<section id="paneel-schema"'));
  assert.ok(!/<(p|section|div)\b/.test(between.replace('<main>', '')), 'niets tussen kop en eerste paneel');
  const sim = template.slice(template.indexOf('<section id="paneel-simulator"'), template.indexOf('<section id="paneel-lesboek"'));
  assert.ok(/id="bediening"/.test(sim) && /id="dag"/.test(sim), 'tijdschuif hoort bij de simulator');
  assert.ok(sim.indexOf('id="storingen-vak"') > sim.indexOf('id="trends"'), 'storingen onder de trends');
  assert.ok(/<details class="kaart storingen" id="storingen-vak">/.test(sim), 'storingen inklapbaar en standaard dicht');
});

test('plaatshouders worden ingevuld; ontbrekende sleutel is zichtbaar', () => {
  assert.equal(I18N.t(nl, 'ctrl.dayValue', { day: 7 }), 'Dag 7');
  assert.equal(I18N.t(nl, 'bestaat.niet'), '[bestaat.niet]');
});

test('dist/index.html en index.html (hoofdmap) zijn actueel en volledig offline', () => {
  const html = buildHtml();
  assert.equal(fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), html, 'dist/index.html is verouderd: draai npm run build');
  assert.equal(fs.readFileSync(OUT_PAGES, 'utf8').replace(/\r\n/g, '\n'), html, 'index.html in de hoofdmap (GitHub Pages) is verouderd: draai npm run build');
  assert.ok(!/<script[^>]+src=/i.test(html), 'externe scripts');
  assert.ok(!/<link[^>]+href=/i.test(html), 'externe stylesheets');
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(html.replace(/\/\*[\s\S]*?\*\//g, '')), 'externe URL');
});
