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

    // Controles op de inhoud (gedrag, geen opmaak).
    async function check(label, expr) {
      const ok = await evaluate(expr);
      if (!ok) problems.push(`controle mislukt: ${label}`);
    }

    console.log('Laptop 1280 px:');
    await load(1280, 900, false);
    await ui.tab('schema'); await ui.day(0); await ui.pick('e101-pijpen');
    await check('dag 0 op setpoint', `!document.getElementById('status').classList.contains('status--alarm')`);
    await check('info toont formule', `!!document.querySelector('#info .formule')`);
    await shot('schema-dag000');
    await ui.day(150); await ui.pick('tv101');
    await check('dag 150 alarm', `document.getElementById('status').classList.contains('status--alarm')`);
    await shot('schema-dag150');
    await ui.tab('simulator'); await ui.day(0);
    await check('6 trends', `document.querySelectorAll('#trends .trend svg').length === 6`);
    await check('TV-101-tag geen alarm op dag 0', `!document.querySelector('#dcs-svg [data-tag="tv101"]').classList.contains('is-alarm')`);
    await shot('simulator-dag000');
    await ui.day(150);
    await check('TV-101-tag alarm op dag 150', `document.querySelector('#dcs-svg [data-tag="tv101"]').classList.contains('is-alarm')`);
    await check('band verzadiging zichtbaar', `document.querySelectorAll('#trends .band').length > 0`);
    await check('geen ontbrekende vertaling', `!/\\[[a-z]+\\.[a-zA-Z0-9.]+\\]/.test(document.body.innerText)`);
    await shot('simulator-dag150');
    await evaluate(`document.getElementById('reinigen').click()`);
    await check('reinigen: weer op setpoint', `!document.getElementById('status').classList.contains('status--alarm')`);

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
    // Links vanuit het schema en de simulator
    await ui.tab('schema'); await ui.pick('tv101');
    await evaluate(`document.querySelector('#info a[data-les]').click()`);
    await check('link uit schema (TV-101) opent hoofdstuk 5', `HXApp.state.tab === 'lesboek' && HXApp.state.lesson === 5`);
    await ui.tab('simulator'); await ui.day(120);
    await evaluate(`document.querySelector('#trends .trend[data-trend="pt102"] a[data-les]').click()`);
    await check('link uit trend PT-102 opent hoofdstuk 4', `HXApp.state.tab === 'lesboek' && HXApp.state.lesson === 4 && document.getElementById('bediening').hidden`);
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
