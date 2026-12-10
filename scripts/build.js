/*
 * Bouwt de leermodule als één offline HTML-bestand: dist/index.html.
 * Schrijft dezelfde inhoud ook naar index.html in de hoofdmap, zodat GitHub Pages
 * de module direct vanaf main kan tonen. Beide worden bij elke release opnieuw gebouwd.
 * Neemt CSS en alle JavaScript (config, model, taaltabel + lesboek, app) letterlijk op.
 * Gebruik: npm run build
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

const SCRIPTS = ['src/config.js', 'src/model.js', 'src/i18n.js', 'src/i18n-lessen.js', 'src/ui/app.js'];

function inlineScript(file) {
  const code = read(file);
  if (/<\/script/i.test(code)) throw new Error(`${file} bevat '</script' en kan niet inline`);
  return `<script>\n/* ${file} */\n${code}</script>`;
}

/** Geeft de complete HTML terug (zonder te schrijven). */
function buildHtml() {
  const template = read('src/ui/index.html');
  const css = `<style>\n${read('src/ui/styles.css')}</style>`;
  const js = SCRIPTS.map(inlineScript).join('\n');
  if (!template.includes('<!-- @css -->') || !template.includes('<!-- @js -->')) {
    throw new Error('sjabloon mist <!-- @css --> of <!-- @js -->');
  }
  return template.replace('<!-- @css -->', () => css).replace('<!-- @js -->', () => js);
}

const OUT = path.join(ROOT, 'dist', 'index.html');
const OUT_PAGES = path.join(ROOT, 'index.html'); // kopie voor GitHub Pages (hoofdmap van main)

module.exports = { buildHtml, OUT, OUT_PAGES };

if (require.main === module) {
  const html = buildHtml();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  for (const out of [OUT, OUT_PAGES]) {
    fs.writeFileSync(out, html);
    console.log(`${path.relative(ROOT, out).split(path.sep).join('/')} geschreven (${(html.length / 1024).toFixed(1)} kB)`);
  }
}
