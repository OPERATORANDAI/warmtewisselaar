'use strict';
// Lesboek: opbouw per hoofdstuk, schrijfregels die je kunt controleren, en de koppeling met de app.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LESSONS = require('../src/i18n-lessen.js');

const ROOT = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(ROOT, 'src/ui/app.js'), 'utf8').replace(/\r\n/g, '\n');   // ook bij een checkout met CRLF
const wetten = fs.readFileSync(path.join(ROOT, 'docs/wetten.md'), 'utf8').replace(/\r\n/g, '\n');   // ook bij een checkout met CRLF
const nl = LESSONS.get('nl');
const BASIS = ['see', 'happens', 'lawText', 'do'];

// Alle tekst in een blokkenlijst (alinea's, lijsten, vergelijkingen, tabellen, formules)
function texts(blocks) {
  return blocks.flatMap((b) => {
    if (typeof b === 'string') return [b];
    if (b.ul) return b.ul;
    if (b.note) return [b.note];
    if (b.f) return [b.f];
    if (b.calc) return b.calc;
    if (b.table) return [...b.table.head, ...b.table.rows.flat()];
    throw new Error('onbekend blok: ' + JSON.stringify(b));
  });
}

test('10 hoofdstukken (0 t/m 9), elk met de volledige opbouw', () => {
  assert.equal(nl.length, 10);
  for (const [n, l] of nl.entries()) {
    assert.ok(l.title, `H${n} titel`);
    for (const k of [...BASIS, 'deep']) assert.ok(Array.isArray(l[k]) && l[k].length > 0, `H${n} ${k}`);
    assert.ok(typeof l.rule === 'string' && l.rule.length > 0, `H${n} rule`);
    assert.ok(l.lab && l.lab.kind && l.lab.title && l.lab.intro, `H${n} lab`);
    assert.equal(l.quiz.length, 2, `H${n}: twee toetsvragen VaPro A`);
    assert.ok(l.deepQuiz, `H${n}: extra toetsvraag in de verdieping`);
  }
});

test('elk hoofdstuk noemt een wet bij naam, met een bestaande verwijzing naar docs/wetten.md', () => {
  for (const [n, l] of nl.entries()) {
    assert.ok(l.law.name.length > 5, `H${n} wetnaam`);
    assert.match(l.law.ref, /^W([1-9]|1[0-2])$/, `H${n} ref`);
    assert.ok(wetten.includes(`## [${l.law.ref}]`), `H${n}: [${l.law.ref}] staat niet in wetten.md`);
    assert.ok(texts(l.lawText).some((s) => /\*\*.+\*\*/.test(s)), `H${n}: de wet staat vet in "De wet erachter"`);
  }
});

test('basistekst zonder formuleblokken; de verdieping heeft formules én een rekenvoorbeeld', () => {
  for (const [n, l] of nl.entries()) {
    for (const k of BASIS) {
      for (const b of l[k]) assert.ok(typeof b === 'string' || (!b.f && !b.calc), `H${n} ${k}: formule hoort in de verdieping`);
    }
    assert.ok(l.deep.some((b) => b.f), `H${n}: verdieping zonder formule`);
    assert.ok(l.deep.some((b) => b.calc), `H${n}: verdieping zonder rekenvoorbeeld`);
  }
});

test('toetsvragen: drie of meer keuzes, geldig antwoord, uitleg; juiste antwoord staat niet steeds op dezelfde plek', () => {
  const positions = new Set();
  for (const [n, l] of nl.entries()) {
    for (const q of [...l.quiz, l.deepQuiz]) {
      assert.ok(q.q && q.why, `H${n}: vraag en uitleg`);
      assert.ok(q.options.length >= 3, `H${n}: minstens drie keuzes`);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `H${n}: antwoordindex`);
      assert.equal(new Set(q.options).size, q.options.length, `H${n}: dubbele keuze`);
      positions.add(q.answer);
    }
  }
  assert.equal(positions.size, 3);
});

test('elke mini-interactie bestaat in de app en is uniek per hoofdstuk', () => {
  const kinds = nl.map((l) => l.lab.kind);
  assert.equal(new Set(kinds).size, 10);
  for (const k of kinds) assert.match(app, new RegExp(`\\n    ${k}\\(root`), `LABS.${k} ontbreekt in app.js`);
});

test('elke {plaatshouder} in de lestekst wordt door de app uit het model ingevuld', () => {
  const m = /VARS = \{([\s\S]*?)\n    \};\n    return VARS;/.exec(app);
  assert.ok(m, 'lessonVars() niet gevonden');
  const keys = new Set([...m[1].matchAll(/(\w+):/g)].map((x) => x[1]));
  for (const [n, l] of nl.entries()) {
    const all = [l.title, l.rule, l.lab.intro, ...[...BASIS, 'deep'].flatMap((k) => texts(l[k])),
      ...[...l.quiz, l.deepQuiz].flatMap((q) => [q.q, q.why, ...q.options])];
    for (const s of all) {
      for (const [, k] of s.matchAll(/\{(\w+)\}/g)) {
        // sig_<oorzaak>_<signaal>, sub_<oorzaak> en do_<oorzaak> maakt de app per oorzaak aan (zie storingen.test.js)
        const generated = /^(sig|sub|do)_/.test(k) && app.includes('`sig_${') && app.includes('`sub_${') && app.includes('`do_${');
        assert.ok(keys.has(k) || generated, `H${n}: onbekende plaatshouder {${k}}`);
      }
    }
  }
});

test('basistekst: korte zinnen (gemiddeld hoogstens 18 woorden per zin)', () => {
  for (const [n, l] of nl.entries()) {
    const body = BASIS.flatMap((k) => texts(l[k])).join(' ').replace(/\{\w+\}/g, 'X');
    const sentences = body.split(/[.!?:](?:\s|$)/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 2);
    const avg = sentences.reduce((a, s) => a + s.split(/\s+/).length, 0) / sentences.length;
    assert.ok(avg <= 18, `H${n}: gemiddeld ${avg.toFixed(1)} woorden per zin`);
  }
});
