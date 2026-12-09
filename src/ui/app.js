/*
 * Leermodule warmtewisselaar E-101 — gebruikersinterface.
 * Alle zichtbare tekst komt uit de taaltabel (src/i18n.js) via t().
 * Rekenwerk: uitsluitend via HXModel (src/model.js) met HXConfig (src/config.js).
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function () {
  'use strict';

  const M = window.HXModel;
  const CFG = window.HXConfig;
  const I18N = window.HXI18n;
  const L = I18N.get('nl');
  const t = (key, vars) => I18N.t(L, key, vars);

  const DAY = M.constants.DAY_SECONDS;
  const MAX_DAY = CFG.demo.horizonDays;
  const SVGNS = 'http://www.w3.org/2000/svg';

  const state = {
    day: 0,
    cleanings: [],
    tab: 'schema',
    selected: 'e101-pijpen',
    series: [],
    timer: null,
  };

  // ------------------------------------------------------------------
  // Opmaak van getallen (taalafhankelijk via de locale uit de taaltabel)
  // ------------------------------------------------------------------
  const formatters = {};
  function num(v, d) {
    if (!formatters[d]) {
      formatters[d] = new Intl.NumberFormat(L.meta.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    return formatters[d].format(v);
  }

  // grootheid → [eenheidsleutel, decimalen]
  const FORMATS = {
    pt102: ['bar', 2], ts: ['degC', 1], valve: ['pct', 1], steam: ['kgh', 0], ft103: ['m3h', 1],
    pdt104: ['barDiff', 2], q: ['kW', 0], tt101: ['degC', 1], tt105: ['degC', 1], sp: ['degC', 1],
    delta: ['mm', 2], deff: ['mm', 1], u: ['Wm2K', 0], hin: ['Wm2K', 0], velocity: ['ms', 2], pump: ['barDiff', 2],
  };

  function fmt(key, p) {
    if (key === 'regime') return t('regime.' + p.regime);
    if (key === 'rf') return t('unit.m2KW', { v: num(p.rf * 1000, 2) + '·10⁻³' });
    const f = FORMATS[key];
    return t('unit.' + f[0], { v: num(p[key], f[1]) });
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel) => document.querySelector(sel);

  // ------------------------------------------------------------------
  // Rekenen: hele tijdas in één keer (dag 0..MAX), rekening houdend met reinigingen
  // ------------------------------------------------------------------
  function daysSinceCleaning(day) {
    let last = 0;
    for (const c of state.cleanings) if (c <= day && c > last) last = c;
    return day - last;
  }

  function computeSeries() {
    const out = [];
    for (let day = 0; day <= MAX_DAY; day++) {
      const tsc = daysSinceCleaning(day);
      const s = M.solveSteadyState(CFG, { time: tsc * DAY });
      out.push({
        day, tsc,
        control: s.control, regime: s.valveRegime,
        pt102: M.units.paToBar(s.shellPressure),
        ts: M.units.kToC(s.steamTemperature),
        valve: s.valveOpening * 100,
        steam: M.units.kgsToKgh(s.steamFlow),
        ft103: M.units.m3sToM3h(s.flow),
        pdt104: M.units.paToBar(s.exchangerPressureDrop),
        q: M.units.wToKw(s.heatDuty),
        tt101: M.units.kToC(s.outletTemperature),
        tt105: M.units.kToC(s.inletTemperature),
        sp: M.units.kToC(s.setpoint),
        rf: s.foulingResistance,
        delta: s.depositThickness * 1000,
        deff: s.effectiveDiameter * 1000,
        u: s.U, hin: s.hInside, velocity: s.velocity,
        pump: M.units.paToBar(s.pumpPressure),
      });
    }
    state.series = out;
  }

  const cur = () => state.series[state.day];
  const isSaturated = (p) => p.control === 'VALVE_SATURATED';
  const isBelowSp = (p) => p.tt101 < p.sp - 0.05;

  // ------------------------------------------------------------------
  // Procesbeeld (gedeeld door Schema en Simulator)
  // ------------------------------------------------------------------
  function comp(mode, id, inner) {
    if (mode !== 'schema') return `<g>${inner}</g>`;
    const c = L.components[id];
    return `<g class="comp" data-comp="${id}" role="button" tabindex="0" aria-label="${esc(c.name)}">${inner}</g>`;
  }

  function instrument(mode, id, x, y, letters, number, stem, box) {
    const parts = [];
    if (stem) parts.push(`<line class="stam" x1="${stem[0]}" y1="${stem[1]}" x2="${stem[2]}" y2="${stem[3]}"/>`);
    parts.push(`<rect class="raak" x="${x - 24}" y="${y - 24}" width="48" height="48" rx="6"/>`);
    if (box) parts.push(`<rect class="vak omtrek" x="${x - 22}" y="${y - 22}" width="44" height="44"/>`);
    parts.push(`<circle class="omtrek" cx="${x}" cy="${y}" r="20"/>`);
    parts.push(`<text x="${x}" y="${y - 2}">${letters}</text><text x="${x}" y="${y + 11}">${number}</text>`);
    return comp(mode, id, `<g class="instr">${parts.join('')}</g>`);
  }

  function tag(id, x, y, w) {
    return `<g class="tag" data-tag="${id}"><rect x="${x}" y="${y}" width="${w}" height="20" rx="3"/>` +
      `<text x="${x + w / 2}" y="${y + 14.5}"></text></g>`;
  }

  function processSvg(mode) {
    const pv = `${mode}-pv`, st = `${mode}-st`;
    const tubes = [];
    for (let y = 180; y <= 260; y += 13.3) tubes.push(`M344 ${y.toFixed(1)} H634`);
    const label = mode === 'schema' ? t('schema.svgLabel') : t('sim.svgLabel');

    return `
<svg class="proces" viewBox="0 -30 820 470" xmlns="${SVGNS}" role="group" aria-label="${esc(label)}">
  <defs>
    <marker id="${pv}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="pijl--proces" d="M0 0 L10 5 L0 10 z"/></marker>
    <marker id="${st}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="pijl--stoom" d="M0 0 L10 5 L0 10 z"/></marker>
  </defs>

  <!-- leidingen -->
  <path class="lijn lijn--proces" d="M320 150 V90 H114" marker-end="url(#${pv})"/>
  <path class="lijn lijn--proces" d="M70 340 V390 H134" marker-end="url(#${pv})"/>
  <path class="lijn lijn--proces" d="M184 390 H320 V294" marker-end="url(#${pv})"/>
  <path class="lijn lijn--stoom" d="M810 60 H624"/>
  <path class="lijn lijn--stoom" d="M576 60 H520 V156" marker-end="url(#${st})"/>
  <path class="lijn lijn--condensaat" d="M600 280 V339"/>
  <path class="lijn lijn--condensaat" d="M613 352 H806" marker-end="url(#${pv})"/>
  <path class="lijn lijn--signaal" d="M250 46 L398 40"/>
  <path class="lijn lijn--signaal" d="M442 40 L586 31"/>
  <path class="lijn lijn--impuls" d="M269 210 L320 120"/>
  <path class="lijn lijn--impuls" d="M269 230 L320 312"/>
  <path class="pijpje" d="M226 382 V398 M234 382 V398"/>

  <!-- proces (kolom) -->
  <rect class="vat" x="30" y="70" width="80" height="270" rx="36"/>
  <text x="70" y="200" text-anchor="middle">${esc(t('svg.process'))}</text>
  <text class="label-zacht" x="70" y="218" text-anchor="middle">${esc(t('svg.processSub'))}</text>

  <text class="label-zacht" x="806" y="46" text-anchor="end">${esc(t('svg.steam'))}</text>
  <text class="label-zacht" x="806" y="374" text-anchor="end">${esc(t('svg.condensate'))}</text>

  <!-- E-101 -->
  ${comp(mode, 'e101-mantel', `<path class="mantel omtrek" d="M344 160 H620 A60 60 0 0 1 620 280 H344 Z"/>`)}
  ${comp(mode, 'e101-pijpen', `
    <rect class="raak" x="344" y="174" width="304" height="92"/>
    <rect class="kop-e omtrek" x="296" y="150" width="48" height="140" rx="6"/>
    <path class="pijpje" d="M296 197 H344 M296 243 H344"/>
    <path class="pijpje" d="${tubes.join(' ')}"/>
    <rect class="kop-e" x="634" y="172" width="12" height="96" rx="3"/>`)}
  <text x="430" y="302" text-anchor="middle" font-weight="700">E-101</text>

  <!-- P-101 -->
  ${comp(mode, 'p101', `
    <rect class="raak" x="132" y="362" width="56" height="56" rx="8"/>
    <circle class="pomp omtrek" cx="160" cy="390" r="24"/>
    <path class="pijpje" d="M148 374 L180 390 L148 406 Z"/>`)}
  <text x="160" y="434" text-anchor="middle" font-weight="700">P-101</text>

  <!-- TV-101 -->
  ${comp(mode, 'tv101', `
    <rect class="raak" x="568" y="16" width="64" height="62" rx="6"/>
    <path class="klep omtrek" d="M576 48 L600 60 L576 72 Z M624 48 L600 60 L624 72 Z"/>
    <path class="pijpje" d="M600 60 V36"/>
    <path class="klep omtrek" d="M586 36 A14 14 0 0 1 614 36 Z"/>`)}
  <text x="600" y="92" text-anchor="middle" font-weight="700">TV-101</text>

  <!-- condenspot -->
  ${comp(mode, 'condenspot', `
    <rect class="raak" x="580" y="334" width="40" height="36" rx="6"/>
    <circle class="pot omtrek" cx="600" cy="352" r="13"/>
    <text x="600" y="356.5" text-anchor="middle" font-size="12" font-weight="700">T</text>`)}
  <text class="label-zacht" x="600" y="386" text-anchor="middle">${esc(t('svg.trap'))}</text>

  <!-- instrumenten -->
  ${instrument(mode, 'tt101', 230, 46, 'TT', '101', [230, 66, 230, 90])}
  ${instrument(mode, 'tic101', 420, 40, 'TIC', '101', null, true)}
  ${instrument(mode, 'pt102', 440, 118, 'PT', '102', [440, 138, 440, 160])}
  ${instrument(mode, 'ft103', 230, 350, 'FT', '103', [230, 370, 230, 390])}
  ${instrument(mode, 'tt105', 372, 355, 'TT', '105', [352, 355, 320, 355])}
  ${instrument(mode, 'pdt104', 250, 220, 'PDT', '104', null)}

  ${mode === 'dcs' ? [
    tag('tt101', 130, 36, 76), tag('tic101', 330, -26, 190), tag('pt102', 334, 108, 82),
    tag('tv101', 556, 100, 88), tag('ft103', 126, 340, 82), tag('tt105', 396, 345, 78),
    tag('pdt104', 162, 210, 66), tag('q', 386, 312, 90), tag('trap', 636, 362, 84),
  ].join('') : ''}
</svg>`;
  }

  function updateDcsTags(p) {
    const set = (id, text, alarm) => {
      const g = document.querySelector(`#dcs-svg [data-tag="${id}"]`);
      if (!g) return;
      g.querySelector('text').textContent = text;
      g.classList.toggle('is-alarm', !!alarm);
    };
    set('tt101', fmt('tt101', p), isBelowSp(p));
    set('tic101', `${t('svg.sp', { sp: fmt('sp', p) })} · ${t('svg.out', { out: fmt('valve', p) })}`, isSaturated(p));
    set('pt102', fmt('pt102', p));
    set('tv101', fmt('valve', p), isSaturated(p));
    set('ft103', fmt('ft103', p));
    set('tt105', fmt('tt105', p));
    set('pdt104', fmt('pdt104', p));
    set('q', t('svg.q', { q: fmt('q', p) }));
    set('trap', fmt('steam', p));
  }

  // ------------------------------------------------------------------
  // Schema: selectie en uitleg
  // ------------------------------------------------------------------
  function select(id) {
    if (!L.components[id]) return;
    state.selected = id;
    document.querySelectorAll('#schema-svg .comp').forEach((g) => {
      g.classList.toggle('is-gekozen', g.dataset.comp === id);
      g.setAttribute('aria-pressed', g.dataset.comp === id ? 'true' : 'false');
    });
    document.querySelectorAll('#chips .chip').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.comp === id ? 'true' : 'false');
    });
    renderInfo();
  }

  function renderInfo() {
    const c = L.components[state.selected];
    const p = cur();
    const laws = c.laws.map((l) => `
      <div class="wetkaart wetkaart--${l.kind}">
        <span class="wetkaart__soort">${esc(t('kind.' + l.kind))}</span>
        <span class="wetkaart__naam">${esc(l.name)}</span>
        <code class="formule">${esc(l.formula)}</code>
      </div>`).join('');
    const wrong = c.wrong.map((w) => `<li>${esc(w)}</li>`).join('');
    const now = c.now.map((k) => `<dt>${esc(t('val.' + k))}</dt><dd>${esc(fmt(k, p))}</dd>`).join('');
    $('#info').innerHTML = `
      <h2>${esc(c.name)}</h2>
      <h3>${esc(t('info.what'))}</h3><p>${esc(c.what)}</p>
      <h3>${esc(t('info.law'))}</h3>${laws}
      <h3>${esc(t('info.wrong'))}</h3><ul>${wrong}</ul>
      <h3>${esc(t('info.now', { day: state.day }))}</h3><dl class="nu">${now}</dl>`;
  }

  // ------------------------------------------------------------------
  // Pijpdoorsnede
  // ------------------------------------------------------------------
  function renderPipe(p) {
    const ex = CFG.exchanger;
    const dO = ex.outerDiameter * 1000;
    const s = ex.wallThickness * 1000;
    const dI = dO - 2 * s;
    const k = 100 / (dO / 2);          // px per mm
    const rO = 100, rI = (dI / 2) * k, rE = (p.deff / 2) * k;
    $('#pijp').innerHTML = `
      <div class="pijp">
        <svg viewBox="0 0 220 220" xmlns="${SVGNS}" role="img" aria-label="${esc(t('pipe.svgLabel'))}">
          <circle class="wand" cx="110" cy="110" r="${rO}"/>
          <circle class="laag" cx="110" cy="110" r="${rI.toFixed(2)}"/>
          <circle cx="110" cy="110" r="${rE.toFixed(2)}" style="fill: var(--vlak)"/>
          <circle class="stroom" cx="110" cy="110" r="${rE.toFixed(2)}"/>
          <circle class="schoon" cx="110" cy="110" r="${rI.toFixed(2)}"/>
        </svg>
        <div>
          <ul class="legenda">
            <li><span class="staal staal--wand"></span>${esc(t('pipe.wall', { s: t('unit.mm', { v: num(s, 1) }) }))}</li>
            <li><span class="staal staal--laag"></span>${esc(t('pipe.deposit', { delta: fmt('delta', p) }))}</li>
            <li><span class="staal staal--stroom"></span>${esc(t('pipe.flow', { deff: fmt('deff', p) }))}</li>
            <li><span class="staal staal--schoon"></span>${esc(t('pipe.clean', { di: t('unit.mm', { v: num(dI, 1) }) }))}</li>
          </ul>
          <p class="pijp__wet">${esc(t('pipe.law', { rf: fmt('rf', p) }))}</p>
        </div>
      </div>`;
  }

  // ------------------------------------------------------------------
  // Trends (kleine veelvouden, één reeks per paneel, gedeelde dag-as)
  // ------------------------------------------------------------------
  const TW = 320, TH = 150, X0 = 38, X1 = 312, Y0 = 10, Y1 = 126;
  const X = (d) => X0 + (d / MAX_DAY) * (X1 - X0);

  function niceTicks(lo, hi, n) {
    const span = hi - lo || 1;
    const raw = span / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    const start = Math.floor(lo / step + 1e-9) * step;
    const ticks = [];
    for (let v = start; v <= hi + step * 0.999; v += step) ticks.push(+v.toFixed(10));
    const frac = String(+step.toFixed(10)).split('.')[1];
    return { ticks, step, dec: frac ? frac.length : 0 };
  }

  const TRENDS = [
    { key: 'pt102', title: 'trend.pt102', range: () => [0, 10], refs: () => [{ v: CFG.steamSide.headerPressure / 1e5, label: 'trend.header' }] },
    { key: 'valve', title: 'trend.valve', range: () => [0, 100], bandLabel: true },
    { key: 'ft103', title: 'trend.ft103', range: (v) => [0, Math.max(...v) * 1.08] },
    { key: 'pdt104', title: 'trend.pdt104', range: (v) => [0, Math.max(...v) * 1.12] },
    { key: 'q', title: 'trend.q', range: (v) => [0, Math.max(...v) * 1.08] },
    {
      key: 'tt101', title: 'trend.tt101', bandLabel: true,
      range: (v) => { const sp = state.series[0].sp; return [Math.min(sp - 3, Math.min(...v) - 0.5), sp + 1]; },
      refs: () => [{ v: state.series[0].sp, label: 'trend.setpoint' }],
    },
  ];

  function saturatedRanges() {
    const out = [];
    let start = null;
    state.series.forEach((p, i) => {
      if (isSaturated(p) && start === null) start = i;
      if (!isSaturated(p) && start !== null) { out.push([start, i - 1]); start = null; }
    });
    if (start !== null) out.push([start, state.series.length - 1]);
    return out;
  }

  function trendSvg(def, scale) {
    const { lo, hi, ticks } = scale;
    const Y = (v) => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
    const parts = [];
    for (const [a, b] of saturatedRanges()) {
      const xa = X(Math.max(0, a - 0.5)), xb = X(Math.min(MAX_DAY, b + 0.5));
      parts.push(`<rect class="band" x="${xa.toFixed(1)}" y="${Y0}" width="${(xb - xa).toFixed(1)}" height="${Y1 - Y0}"/>`);
      if (def.bandLabel) parts.push(`<text class="band-tekst" x="${(xa + 3).toFixed(1)}" y="${Y1 - 5}">${esc(t('trend.saturated'))}</text>`);
    }
    for (const v of ticks) {
      const y = Y(v).toFixed(1);
      parts.push(`<line class="raster" x1="${X0}" x2="${X1}" y1="${y}" y2="${y}"/>`);
      parts.push(`<text x="${X0 - 4}" y="${(+y + 3).toFixed(1)}" text-anchor="end">${num(v, scale.dec)}</text>`);
    }
    for (let d = 0; d <= MAX_DAY; d += 30) {
      parts.push(`<text x="${X(d).toFixed(1)}" y="${Y1 + 14}" text-anchor="middle">${d}</text>`);
    }
    parts.push(`<text x="${X1}" y="${TH - 1}" text-anchor="end">${esc(t('trend.axisDay'))}</text>`);
    for (const r of (def.refs ? def.refs() : [])) {
      const y = Y(r.v).toFixed(1);
      parts.push(`<line class="ref" x1="${X0}" x2="${X1}" y1="${y}" y2="${y}"/>`);
      const ly = +y < Y0 + 12 ? +y + 11 : +y - 3;
      parts.push(`<text x="${X0 + 4}" y="${ly.toFixed(1)}">${esc(t(r.label))}</text>`);
    }
    for (const c of state.cleanings) {
      const x = X(c).toFixed(1);
      parts.push(`<line class="gereinigd" x1="${x}" x2="${x}" y1="${Y0}" y2="${Y1}"><title>${esc(t('trend.cleaned'))}</title></line>`);
    }
    const d = state.series.map((p, i) => `${i ? 'L' : 'M'}${X(p.day).toFixed(1)} ${Y(p[def.key]).toFixed(1)}`).join(' ');
    parts.push(`<path class="reeks" d="${d}"/>`);
    parts.push(`<line class="as" x1="${X0}" x2="${X1}" y1="${Y1}" y2="${Y1}"/>`);
    const p = cur();
    const cx = X(state.day).toFixed(1);
    parts.push(`<line class="cursor" x1="${cx}" x2="${cx}" y1="${Y0}" y2="${Y1}"/>`);
    parts.push(`<circle class="punt" cx="${cx}" cy="${Y(p[def.key]).toFixed(1)}" r="4"/>`);
    parts.push(`<line class="zweef" x1="0" x2="0" y1="${Y0}" y2="${Y1}" visibility="hidden"/>`);
    parts.push(`<rect x="${X0}" y="0" width="${X1 - X0}" height="${TH}" fill="transparent"/>`);
    return `<svg viewBox="0 0 ${TW} ${TH}" xmlns="${SVGNS}" role="img" aria-label="${esc(t(def.title))}">${parts.join('')}</svg>`;
  }

  function trendScale(def) {
    const vals = state.series.map((p) => p[def.key]);
    const [a, b] = def.range(vals);
    const { ticks, dec } = niceTicks(a, b, 5);
    return { lo: ticks[0], hi: ticks[ticks.length - 1], ticks, dec };
  }

  function buildTrendCards() {
    const host = $('#trends');
    host.innerHTML = TRENDS.map((def) => `
      <figure class="trend" data-trend="${def.key}" style="margin:0">
        <figcaption class="trend__kop"><span class="trend__titel">${esc(t(def.title))}</span><span class="trend__waarde"></span></figcaption>
        <div class="trend__plot"></div>
        <div class="tip" hidden></div>
      </figure>`).join('');
    host.querySelectorAll('.trend').forEach((card) => {
      const def = TRENDS.find((d) => d.key === card.dataset.trend);
      const dayAt = (ev) => {
        const svg = card.querySelector('svg');
        const r = svg.getBoundingClientRect();
        const vx = ((ev.clientX - r.left) / r.width) * TW;
        return Math.max(0, Math.min(MAX_DAY, Math.round(((vx - X0) / (X1 - X0)) * MAX_DAY)));
      };
      card.addEventListener('pointermove', (ev) => {
        const svg = card.querySelector('svg');
        if (!svg) return;
        const day = dayAt(ev);
        const p = state.series[day];
        const scale = card._scale;
        const Y = (v) => Y1 - ((v - scale.lo) / (scale.hi - scale.lo)) * (Y1 - Y0);
        const line = svg.querySelector('.zweef');
        line.setAttribute('x1', X(day)); line.setAttribute('x2', X(day)); line.setAttribute('visibility', 'visible');
        const tip = card.querySelector('.tip');
        tip.textContent = t('trend.tooltip', { day, value: fmt(def.key, p) });
        const r = svg.getBoundingClientRect(), cr = card.getBoundingClientRect();
        const left = r.left - cr.left + (X(day) / TW) * r.width;
        tip.style.left = `${Math.max(60, Math.min(cr.width - 60, left))}px`;
        tip.style.top = `${r.top - cr.top + (Y(p[def.key]) / TH) * r.height - 8}px`;
        tip.hidden = false;
      });
      card.addEventListener('pointerleave', () => {
        card.querySelector('.tip').hidden = true;
        const line = card.querySelector('.zweef');
        if (line) line.setAttribute('visibility', 'hidden');
      });
      card.addEventListener('click', (ev) => { if (card.querySelector('svg')) setDay(dayAt(ev)); });
    });
  }

  function renderTrends() {
    const p = cur();
    document.querySelectorAll('#trends .trend').forEach((card) => {
      const def = TRENDS.find((d) => d.key === card.dataset.trend);
      if (!card._scale || card._seriesVersion !== state.seriesVersion) {
        card._scale = trendScale(def);
        card._seriesVersion = state.seriesVersion;
      }
      card.querySelector('.trend__plot').innerHTML = trendSvg(def, card._scale);
      card.querySelector('.trend__waarde').textContent = fmt(def.key, p);
      const alarm = (def.key === 'valve' && isSaturated(p)) || (def.key === 'tt101' && isBelowSp(p));
      card.classList.toggle('is-alarm', alarm);
    });
  }

  function renderTable() {
    const keys = TRENDS.map((d) => d.key);
    const head = `<tr><th>${esc(t('table.day'))}</th>${TRENDS.map((d) => `<th>${esc(t(d.title))}</th>`).join('')}</tr>`;
    const rows = [];
    for (let day = 0; day <= MAX_DAY; day += 10) {
      const p = state.series[day];
      rows.push(`<tr class="${isSaturated(p) ? 'is-alarm' : ''}"><td>${day}</td>${keys.map((k) => `<td>${esc(fmt(k, p))}</td>`).join('')}</tr>`);
    }
    $('#tabel').innerHTML = `<table><caption>${esc(t('table.caption'))}</caption><thead>${head}</thead><tbody>${rows.join('')}</tbody></table>`;
  }

  // ------------------------------------------------------------------
  // Status, KPI-tegels, bediening
  // ------------------------------------------------------------------
  function renderStatus(p) {
    const alarm = isSaturated(p);
    $('#status').classList.toggle('status--alarm', alarm);
    $('#status-label').textContent = t(alarm ? 'status.label.alarm' : 'status.label.ok');
    $('#status-tekst').textContent = alarm
      ? t('status.saturated', { tt: fmt('tt101', p), sp: fmt('sp', p) })
      : t('status.ok', { sp: fmt('sp', p), open: fmt('valve', p) });
    $('#status-regime').textContent = p.regime === 'CRITICAL' ? t('status.critical')
      : p.regime === 'SUBCRITICAL' ? t('status.subcritical') : '';
    $('#dag-uit').textContent = String(state.day);
    $('#sinds').textContent = t('ctrl.sinceCleaning', { days: p.tsc });
  }

  function renderKpi(p) {
    const items = [
      ['pt102', false], ['valve', isSaturated(p)], ['ft103', false],
      ['pdt104', false], ['q', false], ['tt101', isBelowSp(p)],
    ];
    $('#kpi').innerHTML = items.map(([k, alarm]) =>
      `<div class="kpi__tegel${alarm ? ' is-alarm' : ''}"><span class="kpi__naam">${esc(t('val.' + k))}</span><span class="kpi__waarde">${esc(fmt(k, p))}</span></div>`).join('');
  }

  function render() {
    const p = cur();
    renderStatus(p);
    if (state.tab === 'schema') renderInfo();
    else {
      renderKpi(p);
      updateDcsTags(p);
      renderPipe(p);
      renderTrends();
    }
  }

  function setDay(day) {
    state.day = Math.max(0, Math.min(MAX_DAY, Math.round(day)));
    $('#dag').value = String(state.day);
    render();
  }

  function recompute() {
    computeSeries();
    state.seriesVersion = (state.seriesVersion || 0) + 1;
    renderTable();
  }

  function clean() {
    if (!state.cleanings.includes(state.day) && state.day > 0) state.cleanings.push(state.day);
    state.cleanings.sort((a, b) => a - b);
    recompute();
    render();
  }

  function reset() {
    stop();
    state.cleanings = [];
    recompute();
    setDay(0);
  }

  function stop() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
    $('#afspelen').textContent = t('ctrl.play');
  }

  function togglePlay() {
    if (state.timer) { stop(); return; }
    if (state.day >= MAX_DAY) setDay(0);
    $('#afspelen').textContent = t('ctrl.pause');
    state.timer = setInterval(() => {
      if (state.day >= MAX_DAY) { stop(); return; }
      setDay(state.day + 1);
    }, 70);
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.tab').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $('#paneel-schema').hidden = tab !== 'schema';
    $('#paneel-simulator').hidden = tab !== 'simulator';
    render();
  }

  function toggleTheme() {
    const root = document.documentElement;
    const current = root.dataset.thema
      || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'donker' : 'licht');
    root.dataset.thema = current === 'donker' ? 'licht' : 'donker';
  }

  // ------------------------------------------------------------------
  // Opstarten
  // ------------------------------------------------------------------
  function applyStaticText() {
    document.documentElement.lang = L.meta.htmlLang;
    document.title = t('app.title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', t(el.dataset.i18nTitle)); });
  }

  function init() {
    applyStaticText();
    $('#dag').max = String(MAX_DAY);
    $('#schema-svg').innerHTML = processSvg('schema');
    $('#dcs-svg').innerHTML = processSvg('dcs');
    $('#chips').innerHTML = Object.keys(L.components).map((id) =>
      `<button type="button" class="chip" data-comp="${id}" aria-pressed="false">${esc(L.components[id].name)}</button>`).join('');
    $('#chips').addEventListener('click', (ev) => {
      const b = ev.target.closest('.chip');
      if (!b) return;
      select(b.dataset.comp);
      $('#info').scrollIntoView({ block: 'start' });
    });
    buildTrendCards();
    recompute();

    $('#schema-svg').addEventListener('click', (ev) => {
      const g = ev.target.closest('.comp');
      if (g) select(g.dataset.comp);
    });
    $('#schema-svg').addEventListener('keydown', (ev) => {
      const g = ev.target.closest('.comp');
      if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); select(g.dataset.comp); }
    });
    $('#dag').addEventListener('input', (ev) => { stop(); setDay(+ev.target.value); });
    $('#reinigen').addEventListener('click', clean);
    $('#opnieuw').addEventListener('click', reset);
    $('#afspelen').addEventListener('click', togglePlay);
    $('#thema').addEventListener('click', toggleTheme);
    document.querySelectorAll('.tab').forEach((b) => {
      b.addEventListener('click', () => setTab(b.dataset.tab));
      b.addEventListener('keydown', (ev) => {
        if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
        const next = b.dataset.tab === 'schema' ? 'simulator' : 'schema';
        setTab(next);
        document.querySelector(`.tab[data-tab="${next}"]`).focus();
      });
    });

    select(state.selected);
    setTab('schema');
    setDay(0);
  }

  window.HXApp = { setDay, setTab, select, clean, reset, state };
  init();
})();
