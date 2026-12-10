/*
 * Test in Edge headless via het Chrome DevTools-protocol:
 *  - laadt dist/index.html (file://), vangt consolefouten en uitzonderingen op;
 *  - bedient de pagina zoals een gebruiker (tab klikken, schuif zetten, onderdeel klikken,
 *    links naar het lesboek volgen, toetsvragen beantwoorden);
 *  - controleert alle hoofdstukken van het lesboek (plaatshouders, mini-interactie, vragen);
 *  - maakt schermafbeeldingen in docs/screenshots/.
 * Afsluitcode 1 als er consolefouten of uitzonderingen zijn.
 * Gebruik: npm run screenshots   (optioneel: EDGE=pad\naar\msedge.exe)
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'dist', 'index.html')).href;
const OUTDIR = path.join(ROOT, 'docs', 'screenshots');
const PORT = 9333;
const EDGE = process.env.EDGE || [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((x) => x.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { /* nog niet gestart */ }
    await sleep(100);
  }
  throw new Error('Edge DevTools niet bereikbaar');
}

function cdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else if (msg.method) listeners.forEach((fn) => fn(msg));
  });
  return {
    ready: new Promise((r) => ws.addEventListener('open', r)),
    send(method, params) {
      const mid = ++id;
      ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
      return new Promise((resolve, reject) => pending.set(mid, { resolve, reject }));
    },
    on(fn) { listeners.push(fn); },
    close() { ws.close(); },
  };
}

async function main() {
  if (!EDGE) throw new Error('msedge.exe niet gevonden; zet EDGE=...');
  fs.mkdirSync(OUTDIR, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hx-edge-'));
  const edge = spawn(EDGE, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
    '--force-color-profile=srgb', 'about:blank',
  ], { stdio: 'ignore' });

  const problems = [];
  try {
    const cdp = cdpClient(await waitForTarget());
    await cdp.ready;
    cdp.on((msg) => {
      if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'assert', 'warning'].includes(msg.params.type)) {
        problems.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        problems.push(`exception: ${(d.exception && d.exception.description) || d.text}`);
      }
      if (msg.method === 'Log.entryAdded' && ['error', 'warning'].includes(msg.params.entry.level)) {
        problems.push(`log.${msg.params.entry.level}: ${msg.params.entry.text}`);
      }
    });
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

    const evaluate = async (expr) => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`evaluate: ${r.exceptionDetails.text} — ${expr}`);
      return r.result.value;
    };

    async function load(width, height, mobile) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
      await cdp.send('Page.navigate', { url: PAGE });
      for (let i = 0; i < 100; i++) {
        if (await evaluate('document.readyState === "complete" && !!window.HXApp')) break;
        await sleep(50);
      }
    }

    // Bedien de pagina via de DOM, zoals een gebruiker.
    const ui = {
      tab: (name) => evaluate(`document.querySelector('.tab[data-tab="${name}"]').click()`),
      day: (d) => evaluate(`(() => { const s = document.getElementById('dag'); s.value = '${d}'; s.dispatchEvent(new Event('input', { bubbles: true })); })()`),
      pick: (id) => evaluate(`document.querySelector('#schema-svg .comp[data-comp="${id}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`),
    };

    async function shot(name) {
      await sleep(150);
      await evaluate('window.scrollTo(0, 0)');
      const m = await cdp.send('Page.getLayoutMetrics');
      const size = m.cssContentSize || m.contentSize;
      const r = await cdp.send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
      });
      fs.writeFileSync(path.join(OUTDIR, `${name}.png`), Buffer.from(r.data, 'base64'));
      console.log(`  ${name}.png  (${Math.round(size.width)}×${Math.round(size.height)})`);
    }

    async function shotView(name) {
      await sleep(150);
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUTDIR, `${name}.png`), Buffer.from(r.data, 'base64'));
      console.log(`  ${name}.png  (beeldvullend)`);
    }

    // Controles op de inhoud (gedrag, geen opmaak).
    async function check(label, expr) {
      const ok = await evaluate(expr);
      if (!ok) problems.push(`controle mislukt: ${label}`);
    }

    // Vaste kop en passend beeld, per schermmaat
    const TABS = ['schema', 'simulator', 'lesboek', 'oefenen'];
    const rectOf = (sel) => `(() => { const e = document.querySelector('${sel}'); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), bottom: Math.round(r.bottom), right: Math.round(r.right), h: Math.round(r.height) }; })()`;
    const headerPos = `JSON.stringify([...document.querySelectorAll('#kop h1, #kop .tab, #kop #thema')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }))`;
    for (const [w, h, mobile] of [[1920, 1080, false], [1366, 768, false], [390, 844, true]]) {
      const tag = `${w}×${h}`;
      console.log(`Kop en indeling ${tag}:`);
      await load(w, h, mobile);
      let ref = null;
      for (const name of TABS) {
        await ui.tab(name);
        await evaluate('window.scrollTo(0, 0)');
        await sleep(80);
        const pos = await evaluate(headerPos);
        if (ref === null) ref = pos;
        else if (pos !== ref) problems.push(`${tag}: kop/tabbladen verspringen op tabblad ${name}: ${pos} ≠ ${ref}`);
        // Sticky: na scrollen staat de kop op dezelfde plek
        await evaluate('window.scrollTo(0, 600)');
        await sleep(80);
        const posScrolled = await evaluate(headerPos);
        const scrolled = await evaluate('window.scrollY');
        if (scrolled > 0 && posScrolled !== ref) problems.push(`${tag}: kop verschuift bij scrollen op tabblad ${name}`);
        await evaluate('window.scrollTo(0, 0)');
        await sleep(50);
        const kop = await evaluate(rectOf('#kop'));
        const vh = await evaluate('window.innerHeight');
        const inView = async (label, sel) => {
          const r = await evaluate(rectOf(sel));
          if (!r) { problems.push(`${tag}: ${label} niet gevonden`); return; }
          if (r.top < kop.bottom - 1 || r.bottom > vh + 1 || r.h < 40 && !/dag/.test(sel)) problems.push(`${tag}: ${label} niet volledig in beeld zonder scrollen (${r.top}–${r.bottom}, scherm ${kop.bottom}–${vh})`);
        };
        if (name === 'schema') {
          await inView('procesbeeld schema', '#schema-svg svg');
          if (w >= 1000) {
            const r = await evaluate(rectOf('#schema-svg svg'));
            if (r.h < (vh - kop.bottom) * 0.6) problems.push(`${tag}: procesbeeld vult de schermhoogte niet (${r.h} px van ${vh - kop.bottom})`);
          }
          await check(`${tag}: geen inleidende tekst boven het procesbeeld`, `document.querySelector('#schema-svg').getBoundingClientRect().top - document.querySelector('.kaart--schema').getBoundingClientRect().top < 30`);
        }
        if (name === 'simulator') {
          await inView('DCS-beeld', '#dcs-svg svg');
          await inView('tijdschuif', '#dag');
          await inView('pijpdoorsnede', '#pijp svg');
          await check(`${tag}: storingen standaard ingeklapt, onder de trends`, `!document.getElementById('storingen-vak').open && document.getElementById('storingen-vak').getBoundingClientRect().top > document.getElementById('trends').getBoundingClientRect().bottom`);
          await check(`${tag}: statusregel kort (één regel op laptop)`, `document.getElementById('status').textContent.length < 160 && (window.innerWidth < 1000 || document.getElementById('status').getBoundingClientRect().height < 40)`);
        }
        await check(`${tag} ${name}: geen horizontale overloop`, `document.documentElement.scrollWidth <= window.innerWidth + 1`);
        if (name === 'oefenen') {
          // Het hele DCS-beeld (P-101, E-101, alle instrumenten en hun waarden) zonder scrollen in beeld
          const wholeImage = async (label, root) => {
            await inView(`${label}: DCS-beeld`, `${root} svg`);
            const out = await evaluate(`(() => { const kop = document.getElementById('kop').getBoundingClientRect().bottom; const bad = [];
              document.querySelectorAll('${root} svg .instr, ${root} svg .tag, ${root} svg .pomp, ${root} svg .mantel, ${root} svg .kop-e, ${root} svg text').forEach((e) => {
                const r = e.getBoundingClientRect(); if (r.width === 0) return;
                if (r.top < kop - 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) bad.push((e.textContent || e.getAttribute('class')).trim().slice(0, 20));
              }); return bad; })()`);
            if (out.length) problems.push(`${tag} ${label}: niet in beeld zonder scrollen: ${out.slice(0, 6).join(', ')}`);
            const labels = await evaluate(`[...document.querySelectorAll('${root} svg text')].map((e) => e.textContent).join(' ')`);
            for (const want of ['P-101', 'E-101', 'TV-101', 'PT', 'PDT', 'FT', 'TT']) if (!labels.includes(want)) problems.push(`${tag} ${label}: ${want} ontbreekt`);
          };
          if (w >= 1000) {
            await evaluate(`HXApp.diagnosis.newRound(7)`);
            await evaluate('window.scrollTo(0, 0)');
            await wholeImage('Diagnose', '#diag-dcs');
            await inView('Diagnose: paneel', '#diag-paneel');
            // Beantwoorden: het beeld blijft staan, het paneel scrolt zelf
            const before = await evaluate(rectOf('#diag-dcs svg'));
            await evaluate(`(() => { const c = HXApp.diagnosis.current(); const w = ['fouling','air','flooded','wear'].find((x) => x !== c); document.querySelector('#diag-inhoud [data-oorzaak="' + w + '"]').click(); })()`);
            await sleep(80);
            const after = await evaluate(rectOf('#diag-dcs svg'));
            if (JSON.stringify(before) !== JSON.stringify(after) || (await evaluate('window.scrollY')) !== 0) problems.push(`${tag}: het DCS-beeld verschuift bij het beantwoorden`);
            await inView('Diagnose: paneel na antwoord', '#diag-paneel');
            await check(`${tag}: "Wat doe je?" zichtbaar in het paneel`, `(() => { const p = document.getElementById('diag-paneel').getBoundingClientRect(); const r = document.querySelector('#diag-terug .oef-doe').getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1; })()`);
            if (w === 1366) await shotView('oefenen-diagnose-1366');
            await evaluate(`document.querySelector('#diag-paneel [data-oefmode="dec"]').click()`);
            await evaluate(`HXApp.decision.open(2)`);
            await evaluate(`document.querySelector('#besluit-inhoud [data-keuze="reduce"]').click()`);
            await evaluate('window.scrollTo(0, 0)');
            await sleep(80);
            await wholeImage('Beslissen', '#besluit-dcs');
            await inView('Beslissen: paneel', '#besluit-paneel');
            if (w === 1366) await shotView('oefenen-beslissen-1366');
            await evaluate(`document.querySelector('#besluit-paneel [data-oefmode="diag"]').click()`);
            await check(`${tag}: terug naar Diagnose: terugkoppeling staat er nog`, `!document.getElementById('diag-terug').hidden && !!document.querySelector('#diag-inhoud .oef-optie.is-juist')`);
          } else {
            await inView('Diagnose (telefoon): DCS-beeld', '#diag-dcs svg');
            await check(`${tag}: telefoon eerst het beeld, dan het paneel`, `document.getElementById('diag-paneel').getBoundingClientRect().top > document.getElementById('diag-dcs').getBoundingClientRect().bottom`);
          }
          const pos = await evaluate(headerPos);
          if (pos !== ref) problems.push(`${tag}: kop verspringt in Oefenen na wisselen`);
        }
        if (w === 1366) await shotView(`tab-${name}-1366`);
      }
    }

    console.log('Laptop 1280 px:');
    await load(1280, 900, false);
    await ui.tab('schema'); await ui.day(0); await ui.pick('e101-pijpen');
    await check('dag 0 op setpoint', `!document.getElementById('status').classList.contains('status--alarm')`);
    await check('zijpaneel: geen formule, wel de wet bij naam en een link naar het lesboek', `!document.querySelector('#info .formule, #info code') && !!document.querySelector('#info .wetzin') && /Meer in het lesboek, hoofdstuk/.test(document.getElementById('info').textContent)`);
    await shot('schema-dag000');
    await ui.pick('tt106');
    await check('schema: TT-106 met uitleg en wet', `/TT-106/.test(document.getElementById('info').textContent) && /onderkoeling/.test(document.getElementById('info').textContent) && !document.querySelector('#info .formule')`);
    await shot('schema-tt106');
    await ui.day(150); await ui.pick('tv101');
    await check('dag 150 alarm', `document.getElementById('status').classList.contains('status--alarm')`);
    await shot('schema-dag150');
    await ui.tab('simulator'); await ui.day(0);
    await check('7 trends', `document.querySelectorAll('#trends .trend svg').length === 7`);
    await check('TV-101-tag geen alarm op dag 0', `!document.querySelector('#dcs-svg [data-tag="tv101"]').classList.contains('is-alarm')`);
    await shot('simulator-dag000');
    await ui.day(150);
    await check('TV-101-tag alarm op dag 150', `document.querySelector('#dcs-svg [data-tag="tv101"]').classList.contains('is-alarm')`);
    await check('band verzadiging zichtbaar', `document.querySelectorAll('#trends .band').length > 0`);
    await check('geen ontbrekende vertaling', `!/\\[[a-z]+\\.[a-zA-Z0-9.]+\\]/.test(document.body.innerText)`);
    await shot('simulator-dag150');
    await evaluate(`document.getElementById('reinigen').click()`);
    await check('reinigen: weer op setpoint', `!document.getElementById('status').classList.contains('status--alarm')`);

    console.log('Simulator met storingen 1280 px:');
    // Storing via het schuifje (zoals een gebruiker), dag 20 zonder reiniging
    const fault = (id, v) => evaluate(`(() => { const i = document.getElementById('storing-${id}'); i.value = '${v}'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const tagNum = (id) => `parseFloat(document.querySelector('#dcs-svg [data-tag="${id}"] text').textContent.replace(',', '.'))`;
    await evaluate(`HXApp.reset()`); await ui.day(20);
    await evaluate(`document.getElementById('storingen-vak').open = true`);
    const ref = await evaluate(`({ pt: ${tagNum('pt102')}, ft: ${tagNum('ft103')}, pdt: ${tagNum('pdt104')}, tt106: ${tagNum('tt106')} })`);
    const now = () => evaluate(`({ pt: ${tagNum('pt102')}, ft: ${tagNum('ft103')}, pdt: ${tagNum('pdt104')}, tt106: ${tagNum('tt106')} })`);
    await fault('air', 5);
    let v = await now();
    if (!(v.pt > ref.pt && v.ft === ref.ft && v.pdt === ref.pdt)) problems.push(`lucht: PT-102 omhoog, FT-103/PDT-104 gelijk verwacht, kreeg ${JSON.stringify(v)} t.o.v. ${JSON.stringify(ref)}`);
    await check('lucht: storing in de statusbalk', `/Lucht in de mantel/.test(document.getElementById('status-storing').textContent)`);
    await shot('simulator-storing-lucht');
    await fault('air', 0); await fault('flooded', 40);
    v = await now();
    if (!(v.pt > ref.pt && v.ft === ref.ft && v.pdt === ref.pdt && v.tt106 < ref.tt106 - 20)) problems.push(`ondergelopen: verwachting niet gehaald, kreeg ${JSON.stringify(v)}`);
    await shot('simulator-storing-condensaat');
    await fault('flooded', 0); await fault('wear', 20);
    v = await now();
    if (!(v.pt < ref.pt && v.ft < ref.ft && v.pdt < ref.pdt)) problems.push(`versleten waaier: PT-102, FT-103 en PDT-104 omlaag verwacht, kreeg ${JSON.stringify(v)}`);
    await shot('simulator-storing-waaier');
    await evaluate(`document.getElementById('storingen-uit').click()`);
    await check('alle storingen uit', `document.getElementById('status-storing').textContent === '' && Object.values(HXApp.state.faults).every((x) => x === 0)`);

    console.log('Oefenen 1280 px:');
    await evaluate(`HXApp.diagnosis.newRound(7)`);
    await check('diagnose: 8 situaties, elke oorzaak twee keer', `(() => { const d = HXApp.diagnosis.state().deck; return d.length === 8 && ['fouling','air','flooded','wear'].every((c) => d.filter((x) => x === c).length === 2); })()`);
    await check('diagnose: DCS-beeld en 7 trends', `!!document.querySelector('#diag-dcs [data-tag="pt102"]') && document.querySelectorAll('#diag-trends .oef-trend svg').length === 7`);
    await check('diagnose: geen oorzaak verklapt', `!/Vervuiling in de pijpen|Lucht in de mantel|blijft in de mantel staan|Versleten pompwaaier/.test(document.querySelector('#diag-inhoud').textContent.replace(document.querySelector('#diag-inhoud .oef-keuze').textContent, ''))`);
    await shot('oefenen-diagnose-vraag');
    // Eerste situatie fout beantwoorden: terugkoppeling met doorslaggevend instrument en verwachting
    await evaluate(`(() => { const c = HXApp.diagnosis.current(); const w = ['fouling','air','flooded','wear'].find((x) => x !== c); document.querySelector('#diag-inhoud [data-oorzaak="' + w + '"]').click(); })()`);
    await check('diagnose fout: juiste en foute keuze gemarkeerd', `!!document.querySelector('#diag-inhoud .oef-optie.is-juist') && !!document.querySelector('#diag-inhoud .oef-optie.is-fout') && /Doorslaggevend/.test(document.getElementById('diag-terug').textContent)`);
    await check('diagnose: "Wat doe je?" met de actie bij de oorzaak', `(() => { const fb = document.getElementById('diag-terug'); return /Wat doe je\\?/.test(fb.textContent) && fb.querySelector('.oef-actie').textContent.length > 20; })()`);
    await shot('oefenen-diagnose-terugkoppeling');
    // Rest goed beantwoorden: score 7 van 8
    for (let i = 1; i < 8; i++) {
      await evaluate(`document.getElementById('diag-verder').click()`);
      await evaluate(`document.querySelector('#diag-inhoud [data-oorzaak="' + HXApp.diagnosis.current() + '"]').click()`);
      await check(`diagnose situatie ${i + 1}: geen NaN of ontbrekende tekst`, `!/NaN|undefined|Infinity|\\[[a-z]+\\.[a-zA-Z0-9.]+\\]/.test(document.getElementById('diag').textContent)`);
    }
    await evaluate(`document.getElementById('diag-verder').click()`);
    await check('diagnose: eindscore 7 van 8', `/7 van de 8/.test(document.getElementById('diag-inhoud').textContent)`);
    // Beslissen: elke situatie heeft de verwachte beste keuze, en de knop met die keuze krijgt "Beste keuze"
    const expectedBest = ['continue', 'continue', 'reduce', 'clean', 'reduce', 'clean'];
    await check(`beslissen: ${expectedBest.length} situaties`, `HXApp.decision.count() === ${expectedBest.length}`);
    for (let i = 0; i < expectedBest.length; i++) {
      await check(`beslissen situatie ${i + 1}: beste keuze ${expectedBest[i]}`, `HXApp.decision.best(${i}) === '${expectedBest[i]}'`);
      await evaluate(`HXApp.decision.open(${i})`);
      await evaluate(`document.querySelector('#besluit-inhoud [data-keuze="${expectedBest[i]}"]').click()`);
      await check(`beslissen situatie ${i + 1}: oordeel en grafiek`, `/Beste keuze/.test(document.querySelector('#besluit-inhoud .oef-oordeel').textContent) && !!document.querySelector('#besluit-grafiek .dec-plot svg')`);
      await check(`beslissen situatie ${i + 1}: geen NaN of ontbrekende tekst`, `!/NaN|undefined|Infinity|\\[[a-z]+\\.[a-zA-Z0-9.]+\\]/.test(document.getElementById('besluit').textContent)`);
    }
    await check('beslissen: geen keuze "stoomdruk verhogen" meer, wel de uitleg', `!document.querySelector('[data-keuze="raise"]') && /veiligheidsklep/.test(document.getElementById('besluit').textContent)`);
    await evaluate(`HXApp.decision.open(0)`);
    await evaluate(`document.querySelector('#besluit-inhoud [data-keuze="reduce"]').click()`);
    await check('beslissen: bij keuze doorzet verlagen de waarschuwing uit de praktijk', `/korte overbrugging, nooit een oplossing/.test((document.querySelector('#besluit .oef-praktijk') || {}).textContent || '')`);
    await evaluate(`document.querySelector('#besluit-inhoud [data-keuze="continue"]').click()`);
    await check('beslissen: zonder verlagen (keuze of advies) geen waarschuwing', `!document.querySelector('#besluit .oef-praktijk')`);
    await evaluate(`HXApp.decision.open(2)`);
    await evaluate(`document.querySelector('#besluit-inhoud [data-keuze="reduce"]').click()`);
    await shot('oefenen-beslissen');

    console.log('Lesboek 1280 px:');
    // Alle hoofdstukken: tekst volledig ingevuld, mini-interactie aanwezig, 2 + 1 toetsvragen.
    for (let n = 0; n <= 9; n++) {
      await evaluate(`window.HXApp.openLesson(${n})`);
      await check(`H${n}: geen open plaatshouder`, `!/\\{[a-zA-Z0-9_]+\\}/.test(document.getElementById('les').textContent)`);
      await check(`H${n}: geen ontbrekende vertaling, NaN of undefined`, `!/\\[[a-z]+\\.[a-zA-Z0-9.]+\\]|NaN|undefined|Infinity/.test(document.getElementById('les').textContent)`);
      await check(`H${n}: mini-interactie met schuif`, `document.querySelectorAll('#les .lab input[type=range]').length >= 1`);
      await check(`H${n}: 3 toetsvragen`, `document.querySelectorAll('#les .vraag').length === 3`);
      await check(`H${n}: verdieping met formule`, `!!document.querySelector('#les details.verdieping .formule')`);
      await check(`H${n}: schuif bewegen werkt`, `(() => { const i = document.querySelector('#les .lab input[type=range]'); i.value = i.max; i.dispatchEvent(new Event('input', { bubbles: true })); return !/NaN|undefined/.test(document.querySelector('#les .lab').textContent); })()`);
    }
    await evaluate(`window.HXApp.openLesson(9)`);
    await check('H9: acties per oorzaak en de drie beslissingen', `(() => { const x = document.getElementById('les').textContent; return /Ontlucht de mantel/.test(x) && /Doorzet verlagen/.test(x) && /veiligheidsklep/.test(x) && /nooit een oplossing/.test(x); })()`);
    await shot('lesboek-h9');
    // H3: vervuiling met lineaire groei [W3]; schuif op dag 150, verdieping open
    await evaluate(`window.HXApp.openLesson(3)`);
    await check('H3: zacht deel en hard deel, met de formule met k·t', `(() => { const x = document.getElementById('les').textContent; return /groeit door/.test(x) && /k · t/.test(x); })()`);
    await evaluate(`(() => { const i = document.querySelector('#les .lab input[type=range]'); i.value = 150; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#les details.verdieping').open = true; window.scrollTo(0, 0); })()`);
    await shot('lesboek-h3');
    // Links vanuit het schema en de simulator
    await ui.tab('schema'); await ui.pick('tv101');
    await evaluate(`document.querySelector('#info a[data-les]').click()`);
    await check('link uit schema (TV-101) opent hoofdstuk 5', `HXApp.state.tab === 'lesboek' && HXApp.state.lesson === 5`);
    await ui.tab('simulator'); await ui.day(120);
    await evaluate(`document.querySelector('#trends .trend[data-trend="pt102"] a[data-les]').click()`);
    await check('link uit trend PT-102 opent hoofdstuk 4', `HXApp.state.tab === 'lesboek' && HXApp.state.lesson === 4 && document.getElementById('paneel-simulator').hidden`);
    await evaluate(`window.scrollTo(0, 0)`);
    // Toetsvraag 1 goed beantwoorden
    await evaluate(`(() => { const f = document.querySelector('#les .vraag'); f.querySelector('input[value="' + f.dataset.answer + '"]').click(); })()`);
    await check('goed antwoord geeft terugkoppeling', `document.querySelector('#les .vraag .terug.is-goed') !== null`);
    await shot('lesboek-h4');
    await evaluate(`document.querySelector('#les details.verdieping').open = true`);
    await shot('lesboek-h4-verdieping');
    await ui.tab('simulator');
    await evaluate(`document.querySelector('#trends .trend[data-trend="valve"] a[data-les]').click()`);
    await check('link uit trend klepstand opent hoofdstuk 5', `HXApp.state.lesson === 5`);
    await evaluate(`window.scrollTo(0, 0)`);
    // Toetsvraag 1 fout beantwoorden: juiste antwoord wordt gemarkeerd
    await evaluate(`(() => { const f = document.querySelector('#les .vraag'); const wrong = (+f.dataset.answer + 1) % 3; f.querySelector('input[value="' + wrong + '"]').click(); })()`);
    await check('fout antwoord markeert het juiste', `!!document.querySelector('#les .vraag .terug.is-fout') && !!document.querySelector('#les .vraag .optie.is-juist')`);
    await shot('lesboek-h5');
    await evaluate(`document.querySelector('#les details.verdieping').open = true`);
    await shot('lesboek-h5-verdieping');

    console.log('Telefoon 390 px:');
    await load(390, 844, true);
    await ui.tab('schema'); await ui.day(150); await ui.pick('pt102');
    await check('390 px: geen horizontale overloop van de pagina', `document.documentElement.scrollWidth <= 391 && window.innerWidth <= 391`);
    await shot('telefoon-schema-dag150');
    await ui.tab('simulator'); await ui.day(150);
    await check('390 px simulator: geen horizontale overloop', `document.documentElement.scrollWidth <= 391 && window.innerWidth <= 391`);
    await shot('telefoon-simulator-dag150');
    await evaluate(`window.HXApp.openLesson(5)`);
    await check('390 px lesboek: geen horizontale overloop', `document.documentElement.scrollWidth <= 391 && window.innerWidth <= 391`);
    await check('390 px lesboek: hoofdstukkeuze zichtbaar', `getComputedStyle(document.getElementById('lessel').parentElement).display !== 'none'`);
    await shot('telefoon-lesboek-h5');
    await evaluate(`HXApp.diagnosis.newRound(7)`);
    await check('390 px oefenen: geen horizontale overloop', `document.documentElement.scrollWidth <= 391 && window.innerWidth <= 391`);
    await shot('telefoon-oefenen-diagnose');

    cdp.close();
  } finally {
    edge.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* Edge houdt soms nog een slot vast */ }
  }

  if (problems.length) {
    console.error('\nProblemen:');
    problems.forEach((p) => console.error('  - ' + p));
    process.exit(1);
  }
  console.log('\nGeen consolefouten, uitzonderingen of mislukte controles.');
}

main().catch((e) => { console.error(e); process.exit(1); });
