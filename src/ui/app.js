/*
 * Leermodule warmtewisselaar E-101 — gebruikersinterface.
 * Alle zichtbare tekst komt uit de taaltabel: src/i18n.js via t(), en het
 * lesboek uit src/i18n-lessen.js.
 * Rekenwerk: uitsluitend via HXModel (src/model.js) met HXConfig (src/config.js).
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function () {
  'use strict';

  const M = window.HXModel;
  const CFG = window.HXConfig;
  const I18N = window.HXI18n;
  const L = I18N.get('nl');
  const LESSONS = window.HXLessons.get('nl');
  const t = (key, vars) => I18N.t(L, key, vars);

  const DAY = M.constants.DAY_SECONDS;
  const MAX_DAY = CFG.demo.horizonDays;
  const SVGNS = 'http://www.w3.org/2000/svg';

  const state = {
    day: 0,
    cleanings: [],
    tab: 'schema',
    lesson: 0,
    faults: { inertFraction: 0, floodedFraction: 0, impellerWear: 0 },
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
    tt106: ['degC', 1], sub: ['K', 1],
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

  /** Modelresultaat (SI) → weergavewaarden van één dag. */
  function toPoint(s, day, tsc) {
    return {
        day, tsc,
        control: s.control, regime: s.valveRegime,
        pt102: M.units.paToBar(s.shellPressure),
        ts: M.units.kToC(s.shellSaturationTemperature),
        tt106: M.units.kToC(s.condensateTemperature),
        sub: s.shellSaturationTemperature - s.condensateTemperature,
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
    };
  }

  function computeSeries() {
    const out = [];
    for (let day = 0; day <= MAX_DAY; day++) {
      const tsc = daysSinceCleaning(day);
      out.push(toPoint(M.solveSteadyState(CFG, { time: tsc * DAY, faults: state.faults }), day, tsc));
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
  ${instrument(mode, 'tt106', 700, 312, 'TT', '106', [700, 332, 700, 352])}

  ${mode !== 'schema' ? [
    tag('tt101', 130, 36, 76), tag('tic101', 330, -26, 190), tag('pt102', 334, 108, 82),
    tag('tv101', 556, 100, 88), tag('ft103', 126, 340, 82), tag('tt105', 396, 345, 78),
    tag('pdt104', 162, 210, 66), tag('q', 386, 312, 90), tag('trap', 636, 362, 84), tag('tt106', 728, 302, 82),
  ].join('') : ''}
</svg>`;
  }

  function updateDcsTags(root, p) {
    const set = (id, text, alarm) => {
      const g = root.querySelector(`[data-tag="${id}"]`);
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
    set('tt106', fmt('tt106', p));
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

  /** Zijpaneel schema, VaPro A: gewone taal, de wet bij naam, geen formules (die staan in het lesboek). */
  function renderInfo() {
    const id = state.selected;
    const c = L.components[id];
    const p = cur();
    const n = COMPONENT_LESSONS[id];
    const wrong = c.wrong.map((w) => `<li>${esc(w)}</li>`).join('');
    const now = c.now.map((k) => `<dt>${esc(t('val.' + k))}</dt><dd>${esc(fmt(k, p))}</dd>`).join('');
    $('#info').innerHTML = `
      <h2>${esc(c.name)}</h2>
      <h3>${esc(t('info.what'))}</h3><p>${esc(c.what)}</p>
      <h3>${esc(t('info.see'))}</h3><p>${esc(c.see)}</p>
      <dl class="nu" aria-label="${esc(t('info.now', { day: state.day }))}">${now}</dl>
      <p class="hint">${esc(t('info.now', { day: state.day }))}</p>
      <h3>${esc(t('info.wrong'))}</h3><ul>${wrong}</ul>
      <h3>${esc(t('info.law'))}</h3>
      <p class="wetzin"><strong>${esc(c.law.name)}.</strong> ${esc(c.law.text)}</p>
      <p class="info__meer">${lessonLink(n, t('info.more', { n }))}</p>`;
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
          <p class="pijp__les">${lessonLink(3)}</p>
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
    { key: 'pt102', les: 4, title: 'trend.pt102', range: () => [0, 10], refs: () => [{ v: CFG.steamSide.headerPressure / 1e5, label: 'trend.header' }] },
    { key: 'valve', les: 5, title: 'trend.valve', range: () => [0, 100], bandLabel: true },
    { key: 'ft103', les: 7, title: 'trend.ft103', range: (v) => [0, Math.max(...v) * 1.08] },
    { key: 'pdt104', les: 6, title: 'trend.pdt104', range: (v) => [0, Math.max(...v) * 1.12] },
    { key: 'q', les: 1, title: 'trend.q', range: (v) => [0, Math.max(...v) * 1.08] },
    {
      key: 'tt101', les: 8, title: 'trend.tt101', bandLabel: true,
      range: (v) => { const sp = state.series[0].sp; return [Math.min(sp - 3, Math.min(...v) - 0.5), sp + 1]; },
      refs: () => [{ v: state.series[0].sp, label: 'trend.setpoint' }],
    },
    { key: 'sub', les: 9, title: 'trend.sub', range: (v) => [0, Math.max(5, Math.max(...v) * 1.15)] },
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
        <div class="trend__voet">${lessonLink(def.les, t('les.linkShort', { n: def.les }))}</div>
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
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('a')) return;
        if (card.querySelector('svg')) setDay(dayAt(ev));
      });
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
  // Status en bediening
  // ------------------------------------------------------------------
  /** Korte statusregel in de simulator; de uitleg staat in het lesboek (H5, H8). */
  function renderStatus(p) {
    const alarm = isSaturated(p);
    $('#status').classList.toggle('status--alarm', alarm);
    $('#status-label').textContent = alarm
      ? t('status.label.alarm', { tt: fmt('tt101', p) })
      : t('status.label.ok', { open: fmt('valve', p) });
    $('#status-les').innerHTML = lessonLink(alarm ? 8 : 5, t('les.linkShort', { n: alarm ? 8 : 5 }));
    $('#status-storing').textContent = faultSummary();
    $('#dag-uit').textContent = String(state.day);
    $('#sinds').textContent = t('ctrl.sinceCleaning', { days: p.tsc });
  }

  function render() {
    const p = cur();
    renderStatus(p);
    if (state.tab === 'schema') renderInfo();
    else if (state.tab === 'simulator') {
      updateDcsTags($('#dcs-svg'), p);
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
    $('#paneel-lesboek').hidden = tab !== 'lesboek';
    $('#paneel-oefenen').hidden = tab !== 'oefenen';
    if (tab === 'lesboek') { stop(); renderLesson(); }
    if (tab === 'oefenen') { stop(); openExercises(); }
    else if (/^#les-/.test(location.hash)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// zonder history */ }
    }
    render();
  }

  /** Hoogte van de vaste kop als CSS-variabele, zodat de panelen precies onder de kop passen. */
  function measureHeader() {
    const h = $('#kop').getBoundingClientRect().height;
    document.documentElement.style.setProperty('--kop-h', `${Math.round(h)}px`);
  }

  function toggleTheme() {
    const root = document.documentElement;
    const current = root.dataset.thema
      || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'donker' : 'licht');
    root.dataset.thema = current === 'donker' ? 'licht' : 'donker';
  }

  // ------------------------------------------------------------------
  // Lesboek: hoofdstukken uit src/i18n-lessen.js, getallen uit het model
  // ------------------------------------------------------------------
  const TABS = ['schema', 'simulator', 'lesboek', 'oefenen'];

  // Onderdeel van het procesbeeld → hoofdstuk met meer uitleg (link in het zijpaneel)
  const COMPONENT_LESSONS = {
    'e101-pijpen': 3, 'e101-mantel': 4, p101: 7, tv101: 5, condenspot: 4,
    tt105: 1, tt101: 8, tic101: 8, pt102: 4, ft103: 7, pdt104: 6, tt106: 9,
  };

  function lessonLink(n, text) {
    const full = t('les.link', { n, title: LESSONS[n].title });
    return `<a class="leslink" href="#les-${n}" data-les="${n}" title="${esc(full)}">${esc(text || full)}</a>`;
  }

  // Verloop zonder reinigingen (dag 0..MAX): de vaste basis van alle lesvoorbeelden
  let BASE = null;
  function base() {
    if (!BASE) {
      BASE = [];
      for (let d = 0; d <= MAX_DAY; d++) {
        const s = M.solveSteadyState(CFG, { time: d * DAY });
        BASE.push({ s, p: toPoint(s, d, d) });
      }
    }
    return BASE;
  }

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function sci(v, d) {
    const e = Math.floor(Math.log10(Math.abs(v)));
    return `${num(v / Math.pow(10, e), d)}·10${String(e).split('').map((c) => SUP[c]).join('')}`;
  }
  const u = (k, v, d) => t('unit.' + k, { v: num(v, d) });
  const rfx = (v) => t('unit.m2KW', { v: num(v * 1000, 2) + '·10⁻³' });

  /**
   * Tabel in H9: richting van PT-102, PDT-104, FT-103 en Q per oorzaak, uit het model
   * (zelfde functie en demo-ernst als test/storingen.test.js), plus de onderkoeling.
   */
  function faultVars() {
    const fd = CFG.faults.demo;
    const ref = base()[0].s;
    const cases = {
      fouling: { time: fd.foulingDays * DAY },
      air: { faults: { inertFraction: fd.inertFraction } },
      flooded: { faults: { floodedFraction: fd.floodedFraction } },
      wear: { faults: { impellerWear: fd.impellerWear } },
    };
    const ARROW = { UP: '↑', DOWN: '↓', SAME: '=' };
    const out = {};
    for (const [cause, opts] of Object.entries(cases)) {
      const s = M.solveSteadyState(CFG, opts);
      const d = M.signalDirections(ref, s);
      for (const k of ['pt102', 'pdt104', 'ft103', 'q']) out[`sig_${cause}_${k}`] = ARROW[d[k]];
      out[`do_${cause}`] = t(`cause.${cause}.do`);   // zelfde actie als in de diagnose-oefening
      out[`sub_${cause}`] = u('K', s.shellSaturationTemperature - s.condensateTemperature, 1);
    }
    return out;
  }

  /** Alle {plaatshouders} van het lesboek, opgemaakt met eenheid. Eén keer berekend. */
  let VARS = null;
  function lessonVars() {
    if (VARS) return VARS;
    const B = base();
    const S = (d) => B[d].s, P = (d) => B[d].p;
    const s0 = S(0), s150 = S(150), p0 = P(0), p150 = P(150);
    const C = M.units.kToC;
    const ex = CFG.exchanger, fl = CFG.process;
    const header = CFG.steamSide.headerPressure;
    const xk = CFG.valve.criticalPressureDropRatio;
    const rfInf = CFG.fouling.asymptoticResistance;
    const tauS = CFG.fouling.timeConstant, tauD = tauS / DAY;
    const kLin = CFG.fouling.linearRate || 0;
    const lam = CFG.fouling.depositConductivity;
    const di = M.innerDiameter(ex);
    const pts = B.map((b) => b.p);
    const daySub = pts.findIndex((p) => p.regime === 'SUBCRITICAL');
    const day100 = pts.findIndex(isSaturated);
    const cap = (s) => M.valveFlow(1, header, s.shellPressure, CFG.valve).massFlow;
    const rtot0 = 1 / s0.U, rtot150 = 1 / s150.U;
    const rdep150 = s150.resistances.foulingInside;
    const dpSame = M.exchangerPressureDrop(s0.flow, CFG, s150.effectiveDiameter).total;
    const r1atm = M.latentHeat(373.15);
    const tsH = M.saturationTemperature(header);
    const ccT = 1 / (1 / 373.15 - (Math.log(header / 101325) * M.constants.R_STEAM) / r1atm);
    const mcp = (s) => s.massFlow * fl.heatCapacity;
    const ntu = (s) => s.UA / mcp(s);
    const tsReq = (s) => { const e = Math.exp(-ntu(s)); return (s.setpoint - s.inletTemperature * e) / (1 - e); };
    const rfTau = M.foulingResistance(tauS, rfInf, tauS, kLin);
    const sat = saturationDays();
    const deffTau = M.effectiveDiameter(rfTau, lam, di);
    const pumpMax = fl.density * M.constants.G * CFG.pump.shutoffHead;
    const pipe0 = CFG.piping.resistance * s0.flow * s0.flow;
    const share = s0.exchangerPressureDrop / s0.pumpPressure;
    const ratio = di / s150.effectiveDiameter;
    const sharePct = (s, r) => u('pct', r * s.U * 100, 0);
    const fd = CFG.faults.demo;
    VARS = {
      ...faultVars(),
      foulDays: num(fd.foulingDays, 0), airPct: u('pct', fd.inertFraction * 100, 0),
      floodPct: u('pct', fd.floodedFraction * 100, 0), wearPct: u('pct', fd.impellerWear * 100, 0),
      decMargin: num(CFG.demo.decision.marginDays, 0), decReduced: u('pct', CFG.demo.decision.reducedThroughput * 100, 0),
      decCleanDays: num(CFG.demo.cleaningDays, 0),
      tin: u('degC', C(fl.inletTemperature), 0), sp: u('degC', C(fl.setpoint), 0), cp: u('JkgK', fl.heatCapacity, 0),
      n: String(ex.tubeCount), area: u('m2', s0.area, 1), len: u('m', ex.length, 0), di: u('mm', di * 1000, 0), diM: u('m', di, 3),
      header: u('bar', header / 1e5, 0), headerNum: num(header / 1e5, 0),
      ptCrit: u('bar', ((1 - xk) * header) / 1e5, 2), tsHeader: u('degC', C(tsH), 1),
      pt0: fmt('pt102', p0), pt30: fmt('pt102', P(30)), pt60: fmt('pt102', P(60)), pt90: fmt('pt102', P(90)),
      pt150: fmt('pt102', p150), pt0num: num(p0.pt102, 2),
      ts0: fmt('ts', p0), ts150: fmt('ts', p150), tt150: fmt('tt101', p150),
      valve0: fmt('valve', p0), valve90: fmt('valve', P(90)), valve120: fmt('valve', P(120)), valve150: fmt('valve', p150),
      valveMin: u('pct', Math.min(...pts.slice(0, Math.max(1, daySub)).map((p) => p.valve)), 1),
      daySub: String(daySub), day100: String(day100),
      steam0: fmt('steam', p0), steam150: fmt('steam', p150),
      cap0: u('kgh', cap(s0) * 3600, 0), cap150: u('kgh', cap(s150) * 3600, 0),
      ft0: fmt('ft103', p0), ft150: fmt('ft103', p150), ftDrop: u('pct', (1 - p150.ft103 / p0.ft103) * 100, 0),
      pdt0: fmt('pdt104', p0), pdt150: fmt('pdt104', p150), pdtSame150: u('barDiff', dpSame / 1e5, 2),
      pdtFactorSame: u('x', dpSame / s0.exchangerPressureDrop, 1), pdtFactorSameNum: num(dpSame / s0.exchangerPressureDrop, 1),
      q0: fmt('q', p0), q150: fmt('q', p150), qDrop: u('pct', (1 - p150.q / p0.q) * 100, 0), q150x2: u('kW', 2 * p150.q, 0),
      u0: fmt('u', p0), u150: fmt('u', p150), u0num: num(s0.U, 0), u150num: num(s150.U, 0),
      uPlus1: u('Wm2K', 1 / (rtot0 + 1e-3), 0), uMinus: u('Wm2K', s0.U - 1000, 0), rtotPlus1: rfx(rtot0 + 1e-3),
      rtot0: rfx(rtot0), rtot150: rfx(rtot150), rdep150: rfx(rdep150), rf150: fmt('rf', p150),
      shareIn0: sharePct(s0, s0.resistances.inside), shareDep150: sharePct(s150, rdep150),
      hin0: fmt('hin', p0), hin150: fmt('hin', p150),
      rfInf: rfx(rfInf), tau: u('days', tauD, 0), rate0: t('unit.perDay', { v: sci(rfInf / tauD + kLin * DAY, 2) }),
      kLin: t('unit.perDay', { v: sci(kLin * DAY, 1) }),
      day100Reduced: String(sat.reduced), bridgeDays: String(sat.reduced - sat.normal),
      rfTau: rfx(rfTau), deffTau: u('mm', deffTau * 1000, 1), deltaTau: u('mm', ((di - deffTau) / 2) * 1000, 2),
      lambdaDep: t('unit.WmK', { v: num(lam, 1) }),
      delta150: fmt('delta', p150), deff150: fmt('deff', p150),
      dRatio: num(ratio, 3), dRatio5: num(Math.pow(ratio, 5), 2), narrowPct: u('pct', (1 - 1 / ratio) * 100, 0),
      m0: u('kgs', s0.massFlow, 1), m150: u('kgs', s150.massFlow, 1),
      lmtd0: u('K', s0.lmtd, 1), lmtd150: u('K', s150.lmtd, 1),
      dT1_0: u('K', s0.steamTemperature - s0.inletTemperature, 1), dT2_0: u('K', s0.steamTemperature - s0.outletTemperature, 1),
      ua0: u('kWK', s0.UA / 1000, 1), ua150: u('kWK', s150.UA / 1000, 1),
      mcp0: u('kWK', mcp(s0) / 1000, 1), mcp150: u('kWK', mcp(s150) / 1000, 1),
      ntu0: num(ntu(s0), 3), ntu150: num(ntu(s150), 3),
      tsReq0: u('degC', C(tsReq(s0)), 1), tsReq150: u('degC', C(tsReq(s150)), 1),
      r0: u('kJkg', s0.latentHeat / 1000, 0), r150: u('kJkg', s150.latentHeat / 1000, 0),
      r1atm: u('kJkg', r1atm / 1000, 0), r1atmJ: u('Jkg', r1atm, 0), r1atmNum: num(r1atm, 0),
      rHeader: u('kJkg', M.latentHeatAtPressure(header) / 1000, 0),
      ccT10: u('degC', C(ccT), 1), ccErr: u('K', Math.abs(ccT - tsH), 1),
      kvMax: u('m3h', CFG.valve.kvMax, 0), xk: num(xk, 2),
      x0: num(s0.valvePressureDropRatio, 2), x150: num(s150.valvePressureDropRatio, 3),
      pCrit8: u('bar', (1 - xk) * 8, 1), pCrit8wrong: u('bar', xk * 8, 1),
      h0: u('m', CFG.pump.shutoffHead, 0), h0num: num(CFG.pump.shutoffHead, 0), qmax: u('m3h', CFG.pump.maxFlow * 3600, 0),
      kpipe: t('unit.kpipe', { v: sci(CFG.piping.resistance, 1) }),
      pump0: fmt('pump', p0), pump150: fmt('pump', p150), pumpMax: u('barDiff', pumpMax / 1e5, 2),
      pipe0: u('barDiff', pipe0 / 1e5, 2), share65: u('pct', share * 100, 0), pipeShare: u('pct', (1 - share) * 100, 0),
      v0: fmt('velocity', p0), v150: fmt('velocity', p150), re0: num(s0.reynolds, 0),
      rfApp150: rfx(1 / s150.U - 1 / s0.U),
      uQuiz: u('Wm2K', 900e3 / (s0.area * 50), 0), uQuizNoA: u('Wm2K', 900e3 / 50, 0), uQuizNoT: u('Wm2K', 900e3 / s0.area, 0),
    };
    return VARS;
  }

  // ---- Tekstblokken ----
  function fill(text) {
    const v = lessonVars();
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
  }
  const inline = (text) => esc(fill(text)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  function blocks(list) {
    return (list || []).map((b) => {
      if (typeof b === 'string') return `<p>${inline(b)}</p>`;
      if (b.ul) return `<ul>${b.ul.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`;
      if (b.note) return `<aside class="vergelijk"><span class="vergelijk__kop">${esc(t('les.compare'))}</span><p>${inline(b.note)}</p></aside>`;
      if (b.f) return `<code class="formule">${esc(fill(b.f))}</code>`;
      if (b.calc) return `<pre class="reken">${b.calc.map((l) => esc(fill(l))).join('\n')}</pre>`;
      if (b.table) {
        const head = b.table.head.map((h) => `<th scope="col">${inline(h)}</th>`).join('');
        const rows = b.table.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`)).join('')}</tr>`).join('');
        return `<div class="tabelscroll"><table class="lestabel${b.table.wrap ? ' lestabel--tekst' : ''}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
      }
      return '';
    }).join('');
  }

  function quizHtml(q, name, label) {
    const opts = q.options.map((o, i) =>
      `<label class="optie"><input type="radio" name="${name}" value="${i}"><span>${inline(o)}</span></label>`).join('');
    return `<fieldset class="vraag" data-answer="${q.answer}">
      <legend><span class="vraag__nr">${esc(label)}</span> ${inline(q.q)}</legend>
      ${opts}
      <p class="terug" hidden><strong class="terug__oordeel"></strong> <span>${inline(q.why)}</span></p>
    </fieldset>`;
  }

  function answerQuiz(input) {
    const fs = input.closest('.vraag');
    const right = +fs.dataset.answer;
    const ok = +input.value === right;
    const fb = fs.querySelector('.terug');
    fb.hidden = false;
    fb.classList.toggle('is-goed', ok);
    fb.classList.toggle('is-fout', !ok);
    fb.querySelector('.terug__oordeel').textContent = t(ok ? 'les.correct' : 'les.wrong');
    fs.querySelectorAll('.optie').forEach((lbl) => {
      const v = +lbl.querySelector('input').value;
      lbl.classList.toggle('is-juist', v === right);
      lbl.classList.toggle('is-fout', v === +input.value && !ok);
    });
  }

  function renderLesson() {
    const n = state.lesson;
    const l = LESSONS[n];
    const prev = n > 0 ? `<a class="knop" href="#les-${n - 1}" data-les="${n - 1}" aria-label="${esc(t('les.prevLabel'))}">${esc(t('les.prev', { title: t('les.chapter', { n: n - 1 }) }))}</a>` : '<span></span>';
    const next = n < LESSONS.length - 1 ? `<a class="knop knop--primair" href="#les-${n + 1}" data-les="${n + 1}" aria-label="${esc(t('les.nextLabel'))}">${esc(t('les.next', { title: t('les.chapter', { n: n + 1 }) }))}</a>` : '<span></span>';
    $('#les').innerHTML = `
      <p class="les__kicker">${esc(t('les.chapter', { n }))}</p>
      <h2 class="les__titel">${esc(l.title)}</h2>
      <p class="les__wet"><span class="wetkaart__soort">${esc(t('kind.law'))}</span> <strong>${esc(l.law.name)}</strong>
        <span class="les__ref">${esc(t('les.ref', { ref: l.law.ref }))}</span></p>
      <section class="les__deel"><h3>${esc(t('les.see'))}</h3>${blocks(l.see)}</section>
      <section class="les__deel"><h3>${esc(t('les.happens'))}</h3>${blocks(l.happens)}</section>
      <section class="les__deel"><h3>${esc(t('les.lawTitle'))}</h3>${blocks(l.lawText)}
        <p class="regelkader"><span class="regelkader__kop">${esc(t('les.rule'))}</span>${inline(l.rule)}</p></section>
      <section class="les__deel"><h3>${esc(t('les.do'))}</h3>${blocks(l.do)}</section>
      <section class="les__deel lab"><h3>${esc(t('les.lab'))}: ${esc(l.lab.title)}</h3>
        <p class="lab__intro">${inline(l.lab.intro)}</p><div class="lab__inhoud"></div></section>
      <section class="les__deel"><h3>${esc(t('les.quiz'))}</h3>
        ${l.quiz.map((q, i) => quizHtml(q, `vraag-${n}-${i}`, t('les.question', { n: i + 1 }))).join('')}</section>
      <details class="verdieping">
        <summary>${esc(t('les.deep'))}</summary>
        <div class="verdieping__inhoud">
          <p class="hint">${esc(t('les.deepHint'))}</p>
          ${blocks(l.deep)}
          <h3>${esc(t('les.deepQuiz'))}</h3>
          ${quizHtml(l.deepQuiz, `vraag-${n}-b`, t('les.question', { n: l.quiz.length + 1 }))}
        </div>
      </details>
      <nav class="lesvolg">${prev}<button type="button" class="knop" data-naar="simulator">${esc(t('les.toSim'))}</button>${next}</nav>`;
    LABS[l.lab.kind]($('#les .lab__inhoud'), l.lab);
    document.querySelectorAll('#lesnav a').forEach((a) => {
      if (+a.dataset.les === n) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#lessel').value = String(n);
  }

  function openLesson(n, scroll) {
    if (!LESSONS[n]) return;
    state.lesson = n;
    setTab('lesboek');
    try { history.replaceState(null, '', `#les-${n}`); } catch (e) { /* file:// zonder history */ }
    if (scroll) document.querySelector('.tabs').scrollIntoView({ block: 'start' });
  }

  function initLessons() {
    $('#lesnav').innerHTML = LESSONS.map((l, n) =>
      `<li><a href="#les-${n}" data-les="${n}">${esc(t('les.navItem', { n, title: l.title }))}</a></li>`).join('');
    $('#lessel').innerHTML = LESSONS.map((l, n) =>
      `<option value="${n}">${esc(t('les.navItem', { n, title: l.title }))}</option>`).join('');
    $('#lessel').addEventListener('change', (ev) => openLesson(+ev.target.value, false));
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[data-les]');
      if (!a) return;
      ev.preventDefault();
      openLesson(+a.dataset.les, true);
    });
    $('#les').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-naar]');
      if (!b) return;
      setTab(b.dataset.naar);
      document.querySelector('.tabs').scrollIntoView({ block: 'start' });
    });
    $('#les').addEventListener('change', (ev) => {
      if (ev.target.type === 'radio' && ev.target.closest('.vraag')) answerQuiz(ev.target);
    });
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const i = state.tab === 'lesboek' && document.querySelector('#les .lab input[type=range]');
        if (i) i.dispatchEvent(new Event('input', { bubbles: true }));
      }, 150);
    });
    window.addEventListener('hashchange', () => {
      const m = /^#les-(\d+)$/.exec(location.hash);
      if (m && (+m[1] !== state.lesson || state.tab !== 'lesboek')) openLesson(+m[1]);
    });
    $('#dcs-les').innerHTML = lessonLink(9, t('sim.fingerprint'));
  }

  // ---- Bouwstenen voor de mini-interacties ----
  function slider(key, label, min, max, step, value) {
    const id = `lab-${key}`;
    return `<label class="labschuif" for="${id}"><span class="labschuif__kop"><span>${esc(label)}</span>` +
      `<output id="${id}-uit" for="${id}"></output></span>` +
      `<input type="range" id="${id}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  }

  function labFrame(root, controls) {
    root.innerHTML = `<div class="lab__bediening">${controls}</div>` +
      '<div class="lab__uit"><div class="lab__plots"></div><dl class="nu lab__waarden"></dl></div>';
  }

  function bindLab(root, update) {
    const run = () => {
      const v = {};
      root.querySelectorAll('input[type=range]').forEach((i) => { v[i.dataset.key] = +i.value; });
      update(v);
    };
    root.addEventListener('input', run);
    run();
  }

  const setOut = (root, key, text) => { root.querySelector(`#lab-${key}-uit`).textContent = text; };
  const readouts = (root, pairs) => {
    root.querySelector('.lab__waarden').innerHTML = pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  };
  /** Tekent grafieken op de werkelijke breedte (viewBox = pixels), zodat tekst overal even groot is. */
  const plots = (root, specs) => {
    const host = root.querySelector('.lab__plots');
    const cw = host.clientWidth || 360;
    const n = cw >= 640 ? specs.length : 1;
    host.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    const w = Math.max(280, Math.min(720, Math.floor((cw - (n - 1) * 10) / n) - 2));
    const h = Math.round(Math.min(300, Math.max(220, w * 0.5)));
    host.innerHTML = specs.map((o) => miniPlot(Object.assign({ w, h }, o))).join('');
  };
  const rangeOf = (arr, pred) => {
    const out = [];
    let start = null;
    arr.forEach((x, i) => {
      if (pred(x) && start === null) start = i;
      if (!pred(x) && start !== null) { out.push([start, i - 1]); start = null; }
    });
    if (start !== null) out.push([start, arr.length - 1]);
    return out;
  };

  let plotSeq = 0;
  /** Kleine lijngrafiek: één as per richting, lijnen, stippen, banden en hulplijnen. */
  function miniPlot(o) {
    const W = o.w || 360, H = o.h || 240, x0 = 48, x1 = W - 14, y0 = 24, y1 = H - 34;
    const [xa, xb] = o.x, [ya, yb] = o.y;
    const X = (v) => x0 + ((v - xa) / (xb - xa)) * (x1 - x0);
    const Y = (v) => y1 - ((v - ya) / (yb - ya)) * (y1 - y0);
    const f = (v) => v.toFixed(1);
    const id = `knip-${++plotSeq}`;
    const P = [`<defs><clipPath id="${id}"><rect x="${x0}" y="${y0 - 2}" width="${x1 - x0}" height="${y1 - y0 + 2}"/></clipPath></defs>`];
    for (const b of o.bands || []) {
      const a = X(Math.max(xa, b.x0)), c = X(Math.min(xb, b.x1));
      if (c <= a) continue;
      P.push(`<rect class="${b.cls}" x="${f(a)}" y="${y0}" width="${f(c - a)}" height="${y1 - y0}"/>`);
      if (b.label) P.push(`<text class="${b.cls}-tekst" x="${f(b.right ? c - 4 : a + 4)}" y="${y1 - 6}" text-anchor="${b.right ? 'end' : 'start'}">${esc(b.label)}</text>`);
    }
    const yt = niceTicks(ya, yb, o.yn || 4), xt = niceTicks(xa, xb, o.xn || 5);
    for (const v of yt.ticks) {
      if (v < ya - 1e-9 || v > yb + 1e-9) continue;
      P.push(`<line class="raster" x1="${x0}" x2="${x1}" y1="${f(Y(v))}" y2="${f(Y(v))}"/>`);
      P.push(`<text x="${x0 - 5}" y="${f(Y(v) + 3.5)}" text-anchor="end">${num(v, yt.dec)}</text>`);
    }
    for (const v of xt.ticks) {
      if (v < xa - 1e-9 || v > xb + 1e-9) continue;
      P.push(`<text x="${f(X(v))}" y="${y1 + 14}" text-anchor="middle">${num(v, xt.dec)}</text>`);
    }
    P.push(`<text class="as-label" x="${x1}" y="${H - 3}" text-anchor="end">${esc(o.xLabel)}</text>`);
    P.push(`<text class="as-label" x="4" y="12">${esc(o.yLabel)}</text>`);
    for (const h of o.hlines || []) {
      const y = Y(h.y);
      P.push(`<line class="ref" x1="${x0}" x2="${x1}" y1="${f(y)}" y2="${f(y)}"/>`);
      if (h.label) P.push(`<text class="ref-tekst" x="${h.left ? x0 + 4 : x1 - 4}" y="${f(h.below ? y + 12 : y - 4)}" text-anchor="${h.left ? 'start' : 'end'}">${esc(h.label)}</text>`);
    }
    for (const v of o.vlines || []) {
      const x = X(v.x);
      P.push(`<line class="${v.cls || 'ref'}" x1="${f(x)}" x2="${f(x)}" y1="${y0}" y2="${y1}"/>`);
      if (v.label) P.push(`<text class="ref-tekst" x="${f(v.left ? x - 4 : x + 4)}" y="${y0 + 10}" text-anchor="${v.left ? 'end' : 'start'}">${esc(v.label)}</text>`);
    }
    P.push(`<g clip-path="url(#${id})">`);
    for (const l of o.lines || []) {
      const d = l.pts.map(([a, b], i) => `${i ? 'L' : 'M'}${f(X(a))} ${f(Y(b))}`).join(' ');
      P.push(`<path class="lijn ${l.cls || ''}" d="${d}"/>`);
    }
    P.push('</g>');
    P.push(`<line class="as" x1="${x0}" x2="${x1}" y1="${y1}" y2="${y1}"/><line class="as" x1="${x0}" x2="${x0}" y1="${y0}" y2="${y1}"/>`);
    for (const l of o.lines || []) {
      if (!l.label) continue;
      const [lx, ly] = l.at || l.pts[l.pts.length - 1];
      P.push(`<text class="lijn-tekst" x="${f(X(lx) + (l.dx || 0))}" y="${f(Y(ly) + (l.dy === undefined ? -7 : l.dy))}" text-anchor="${l.anchor || 'end'}">${esc(l.label)}</text>`);
    }
    for (const d of o.dots || []) {
      P.push(`<circle class="punt ${d.cls || ''}" cx="${f(X(d.x))}" cy="${f(Y(d.y))}" r="5"/>`);
      if (d.label) P.push(`<text class="punt-tekst" x="${f(X(d.x) + (d.dx || 8))}" y="${f(Y(d.y) + (d.dy || 4))}" text-anchor="${d.anchor || 'start'}">${esc(d.label)}</text>`);
    }
    return `<svg class="mini" viewBox="0 0 ${W} ${H}" xmlns="${SVGNS}" role="img" aria-label="${esc(o.aria)}">${P.join('')}</svg>`;
  }

  const daySlider = () => slider('dag', t('lab.day'), 0, MAX_DAY, 1, state.day);
  const val = (k, p) => [t('val.' + k), fmt(k, p)];
  const sweep = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

  // ---- De tien mini-interacties (één per hoofdstuk) ----
  const LABS = {
    // H0: het DCS-beeld door de tijd
    overzicht(root) {
      root.innerHTML = `<div class="lab__bediening">${daySlider()}</div><div class="procesvak">${processSvg('les')}</div><dl class="nu lab__waarden"></dl>`;
      bindLab(root, (v) => {
        const p = base()[v.dag].p;
        setOut(root, 'dag', String(v.dag));
        updateDcsTags(root.querySelector('.procesvak'), p);
        readouts(root, ['tt105', 'tt101', 'ft103', 'q', 'steam', 'pt102', 'valve'].map((k) => val(k, p)));
      });
    },

    // H1: Q = U·A·ΔT_lm bij schone U en vaste flow
    warmte(root, lab) {
      const s0 = base()[0].s;
      const mcp = s0.massFlow * CFG.process.heatCapacity, Tin = s0.inletTemperature;
      const at = (pBar, frac) => {
        const Ts = M.saturationTemperature(pBar * 1e5);
        const To = M.outletTemperature(Ts, Tin, s0.U * s0.area * frac, mcp);
        return { Ts, To, Q: (mcp * (To - Tin)) / 1000, lm: M.lmtd(Ts - Tin, Ts - To) };
      };
      const need = (mcp * (s0.setpoint - Tin)) / 1000;
      const p0 = Math.round(base()[0].p.pt102 * 20) / 20;
      labFrame(root, slider('p', lab.pressure, 1.2, 10, 0.05, p0) + slider('opp', lab.area, 40, 100, 5, 100));
      const ps = sweep(1.2, 10, 88);
      const yMax = at(10, 1).Q * 1.08;
      bindLab(root, (v) => {
        const frac = v.opp / 100, r = at(v.p, frac);
        setOut(root, 'p', u('bar', v.p, 2));
        setOut(root, 'opp', u('pct', v.opp, 0));
        plots(root, [{
          x: [1.2, 10], y: [0, yMax], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          hlines: [{ y: need, label: lab.need, below: true }],
          lines: [
            { pts: ps.map((p) => [p, at(p, 1).Q]), cls: 'lijn--2', label: frac < 1 ? lab.full : '', at: [10, at(10, 1).Q], dy: -7 },
            { pts: ps.map((p) => [p, at(p, frac).Q]), label: lab.chosen, at: [9.8, at(9.8, frac).Q * 0.8], dy: 0 },
          ],
          dots: [{ x: v.p, y: r.Q }],
        }]);
        readouts(root, [
          [t('val.ts'), u('degC', M.units.kToC(r.Ts), 1)], [lab.lmtd, u('K', r.lm, 1)],
          [t('val.q'), u('kW', r.Q, 0)], [t('val.tt101'), u('degC', M.units.kToC(r.To), 1)],
        ]);
      });
    },

    // H2: weerstanden in serie als gestapelde balk
    weerstand(root, lab) {
      const keys = ['outside', 'foulingOutside', 'wall', 'foulingInside', 'inside'];
      const maxTot = 1 / base()[MAX_DAY].s.U;
      root.innerHTML = `<div class="lab__bediening">${daySlider()}</div><div class="balk"></div><ul class="legenda balk__legenda"></ul><dl class="nu lab__waarden"></dl>`;
      bindLab(root, (v) => {
        const s = base()[v.dag].s, tot = 1 / s.U;
        setOut(root, 'dag', String(v.dag));
        const W = 352;
        let x = 4;
        const segs = keys.map((k) => {
          const w = (s.resistances[k] / maxTot) * W;
          const r = `<rect class="r-${k}" x="${x.toFixed(1)}" y="8" width="${Math.max(0, w - 2).toFixed(1)}" height="34" rx="2"/>`;
          x += w;
          return r;
        }).join('');
        root.querySelector('.balk').innerHTML = `<svg class="mini mini--balk" viewBox="0 0 360 50" xmlns="${SVGNS}" role="img" aria-label="${esc(lab.aria)}">` +
          `<rect class="balk__max" x="4" y="8" width="${W - 2}" height="34" rx="2"/>${segs}</svg>`;
        root.querySelector('.balk__legenda').innerHTML = keys.map((k) =>
          `<li><span class="staal r-${k}"></span><span class="balk__naam">${esc(lab[k])}</span>` +
          `<span class="balk__waarde">${esc(rfx(s.resistances[k]))} · ${esc(u('pct', (s.resistances[k] / tot) * 100, 0))}</span></li>`).join('');
        readouts(root, [[lab.total, rfx(tot)], [t('val.u'), u('Wm2K', s.U, 0)], val('pt102', base()[v.dag].p)]);
      });
    },

    // H3: Kern-Seaton (zacht deel) plus lineaire groei (hard deel) [W3]
    vervuiling(root, lab) {
      const F = CFG.fouling, tauD = F.timeConstant / DAY, rInf = F.asymptoticResistance * 1000;
      const kD = (F.linearRate || 0) * DAY * 1000;   // 10⁻³ m²K/W per dag
      const soft = (d) => rInf * (1 - Math.exp(-d / tauD));
      const total = (d) => M.foulingResistance(d * DAY, F.asymptoticResistance, F.timeConstant, F.linearRate) * 1000;
      labFrame(root, daySlider());
      const days = sweep(0, MAX_DAY, 90);
      const yMax = Math.max(rInf, total(MAX_DAY)) * 1.1;
      bindLab(root, (v) => {
        const p = base()[v.dag].p;
        setOut(root, 'dag', String(v.dag));
        plots(root, [{
          x: [0, MAX_DAY], y: [0, yMax], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          hlines: [{ y: rInf, label: lab.end, left: true, below: true }],
          lines: [
            { pts: days.map((d) => [d, soft(d)]), cls: 'lijn--2', label: lab.linear, at: [MAX_DAY * 0.6, rInf * 0.45], dx: 6, dy: 10, anchor: 'start' },
            { pts: days.map((d) => [d, total(d)]) },
          ],
          dots: [{ x: v.dag, y: p.rf * 1000 }],
        }]);
        const rate = (d) => (rInf / tauD) * Math.exp(-d / tauD) + kD;
        readouts(root, [
          val('rf', p), [lab.pctEnd, u('pct', p.rf > 0 ? ((kD * v.dag) / (p.rf * 1000)) * 100 : 0, 0)],
          [lab.rateNow, u('pct', (rate(v.dag) / rate(0)) * 100, 0)], val('delta', p),
        ]);
      });
    },

    // H4: verzadigingslijn
    verzadiging(root, lab) {
      const B = base();
      const pStart = Math.min(12, Math.max(1, Math.round(state.series[state.day].pt102 * 20) / 20));
      labFrame(root, slider('p', lab.pressure, 1, 12, 0.05, pStart));
      const ps = sweep(1, 12, 110);
      const T = (pb) => M.units.kToC(M.saturationTemperature(pb * 1e5));
      const header = CFG.steamSide.headerPressure / 1e5;
      bindLab(root, (v) => {
        setOut(root, 'p', u('bar', v.p, 2));
        const p0 = B[0].p.pt102, p150 = B[150].p.pt102;
        plots(root, [{
          x: [1, 12], y: [90, 200], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          vlines: [{ x: header, label: lab.header, left: true }],
          lines: [{ pts: ps.map((p) => [p, T(p)]) }],
          dots: [
            { x: p0, y: T(p0), cls: 'punt--open', label: lab.d0, dx: 8, dy: 14 },
            { x: p150, y: T(p150), cls: 'punt--open', label: lab.d150, dx: -10, dy: -10, anchor: 'end' },
            { x: v.p, y: T(v.p) },
          ],
        }]);
        readouts(root, [
          [t('val.pt102'), u('bar', v.p, 2)], [t('val.ts'), u('degC', T(v.p), 1)],
          [lab.latent, u('kJkg', M.latentHeatAtPressure(v.p * 1e5) / 1000, 0)],
        ]);
      });
    },

    // H5: kritische en subkritische stroming door TV-101
    klep(root, lab) {
      const B = base();
      const header = CFG.steamSide.headerPressure;
      const pCrit = (1 - CFG.valve.criticalPressureDropRatio) * header / 1e5;
      const capAt = (pb) => M.valveFlow(1, header, pb * 1e5, CFG.valve).massFlow * 3600;
      const ps = sweep(1, 9.99, 120);
      const yMax = capAt(1) * 1.12;
      const daySub = B.findIndex((b) => b.p.regime === 'SUBCRITICAL');
      labFrame(root, daySlider());
      bindLab(root, (v) => {
        const p = B[v.dag].p;
        setOut(root, 'dag', String(v.dag));
        const left = {
          x: [1, 10], y: [0, yMax], xLabel: lab.x, yLabel: lab.y, aria: lab.aria,
          bands: [{ x0: 1, x1: pCrit, cls: 'zone1', label: lab.crit }, { x0: pCrit, x1: 10, cls: 'zone2', label: lab.sub, right: true }],
          vlines: [{ x: p.pt102, cls: 'cursor' }],
          lines: [{ pts: ps.map((x) => [x, capAt(x)]), label: lab.cap, at: [1.2, capAt(1.2)], anchor: 'start', dx: 0, dy: -8 }],
          dots: [
            { x: p.pt102, y: capAt(p.pt102), cls: 'punt--open' },
            { x: p.pt102, y: p.steam, label: lab.need, dx: p.pt102 > 7 ? -9 : 9, anchor: p.pt102 > 7 ? 'end' : 'start', dy: 14 },
          ],
        };
        const right = {
          x: [0, MAX_DAY], y: [0, 100], xLabel: lab.dayAxis, yLabel: lab.valveTitle, aria: lab.ariaValve,
          bands: [{ x0: 0, x1: daySub, cls: 'zone1', label: lab.crit }, { x0: daySub, x1: MAX_DAY, cls: 'zone2', label: lab.sub, right: true }],
          vlines: [{ x: v.dag, cls: 'cursor' }],
          lines: [{ pts: B.map((b) => [b.p.day, b.p.valve]) }],
          dots: [{ x: v.dag, y: p.valve }],
        };
        plots(root, [left, right]);
        readouts(root, [
          val('pt102', p), val('regime', p), [lab.needNow, fmt('steam', p)],
          [lab.capNow, u('kgh', capAt(p.pt102), 0)], val('valve', p),
        ]);
      });
    },

    // H6: Darcy-Weisbach bij gelijke flow
    drukval(root, lab) {
      const s0 = base()[0].s, di = M.innerDiameter(CFG.exchanger);
      const dpAt = (dmm) => M.exchangerPressureDrop(s0.flow, CFG, di - (2 * dmm) / 1000).total / 1e5;
      const dp0 = dpAt(0);
      const ds = sweep(0, 3, 60);
      const d150 = base()[150].p.delta;
      labFrame(root, slider('delta', lab.delta, 0, 3, 0.05, 0));
      bindLab(root, (v) => {
        const dp = dpAt(v.delta), d = di * 1000 - 2 * v.delta;
        setOut(root, 'delta', u('mm', v.delta, 2));
        plots(root, [{
          x: [0, 3], y: [0, dpAt(3) * 1.08], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          vlines: [{ x: d150, label: lab.ref150, left: true }],
          lines: [{ pts: ds.map((x) => [x, dpAt(x)]) }],
          dots: [{ x: v.delta, y: dp }],
        }]);
        readouts(root, [
          [t('val.delta'), u('mm', v.delta, 2)], [t('val.deff'), u('mm', d, 1)],
          [lab.dp, u('barDiff', dp, 2)], [lab.factor, u('x', dp / dp0, 2)], [lab.rule, u('x', Math.pow((di * 1000) / d, 5), 2)],
        ]);
      });
    },

    // H7: pompkromme tegen systeemkromme
    pomp(root, lab) {
      const B = base(), s0 = B[0].s, di = M.innerDiameter(CFG.exchanger);
      const qMax = CFG.pump.maxFlow * 3600;
      const qs = sweep(0, qMax, 75);
      const pump = (q) => M.pumpPressure(q / 3600, CFG) / 1e5;
      const sys = (q, d) => M.systemPressure(q / 3600, CFG, d) / 1e5;
      const yMax = pump(0) * 1.18;
      const labelAt = (d) => { // punt waar de systeemkromme 90 % van de hoogte haalt
        const q = qs.find((x) => sys(x, d) >= yMax * 0.9) || qMax;
        return [q, sys(q, d)];
      };
      labFrame(root, daySlider());
      bindLab(root, (v) => {
        const s = B[v.dag].s, p = B[v.dag].p;
        setOut(root, 'dag', String(v.dag));
        plots(root, [{
          x: [0, qMax], y: [0, yMax], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          lines: [
            { pts: qs.map((q) => [q, pump(q)]), label: lab.pump, at: [4, pump(4)], anchor: 'start', dy: -8 },
            { pts: qs.map((q) => [q, sys(q, di)]), cls: 'lijn--2', label: lab.sys0, at: labelAt(di), anchor: 'end', dx: -8, dy: 4 },
            { pts: qs.map((q) => [q, sys(q, s.effectiveDiameter)]), cls: 'lijn--3', label: v.dag > 0 ? lab.sysNow : '', at: labelAt(s.effectiveDiameter), anchor: 'end', dx: -8, dy: 4 },
          ],
          dots: [
            { x: s0.flow * 3600, y: s0.pumpPressure / 1e5, cls: 'punt--open' },
            { x: s.flow * 3600, y: s.pumpPressure / 1e5 },
          ],
        }]);
        readouts(root, [val('ft103', p), val('pump', p), val('pdt104', p), [lab.share, u('pct', (s.exchangerPressureDrop / s.pumpPressure) * 100, 0)]]);
      });
    },

    // H8: setpoint haalbaar of niet (model met ander setpoint)
    regelen(root, lab) {
      const cache = {};
      const seriesFor = (spC) => {
        const key = spC.toFixed(1);
        if (!cache[key]) {
          const cfg = Object.assign({}, CFG, { process: Object.assign({}, CFG.process, { setpoint: M.units.cToK(spC) }) });
          cache[key] = [];
          for (let d = 0; d <= MAX_DAY; d++) cache[key].push(toPoint(M.solveSteadyState(cfg, { time: d * DAY }), d, d));
        }
        return cache[key];
      };
      const sp0 = M.units.kToC(CFG.process.setpoint);
      labFrame(root, daySlider() + slider('sp', lab.sp, 100, 125, 0.5, sp0));
      bindLab(root, (v) => {
        const ser = seriesFor(v.sp), p = ser[v.dag];
        setOut(root, 'dag', String(v.dag));
        setOut(root, 'sp', u('degC', v.sp, 1));
        const first = ser.findIndex(isSaturated);
        const reach = first < 0 ? lab.reachAll : first === 0 ? lab.reachNone : fill(lab.reachUntil.replace('{day}', String(first - 1)));
        const lo = Math.min(v.sp - 3, Math.min(...ser.map((q) => q.tt101)) - 0.5);
        plots(root, [{
          x: [0, MAX_DAY], y: [lo, v.sp + 1], xLabel: lab.x, yLabel: lab.y, aria: t('lab.svg', { title: lab.title }),
          bands: rangeOf(ser, isSaturated).map(([a, b]) => ({ x0: Math.max(0, a - 0.5), x1: Math.min(MAX_DAY, b + 0.5), cls: 'band', label: lab.band })),
          hlines: [{ y: v.sp, label: lab.spLine, left: true, below: true }],
          vlines: [{ x: v.dag, cls: 'cursor' }],
          lines: [{ pts: ser.map((q) => [q.day, q.tt101]) }],
          dots: [{ x: v.dag, y: p.tt101 }],
        }]);
        readouts(root, [
          [t('lab.status'), isSaturated(p) ? t('status.label.alarm', { tt: fmt('tt101', p) }) : t('status.label.ok', { open: fmt('valve', p) })],
          val('valve', p), val('tt101', p), val('pt102', p), [lab.reach, reach],
        ]);
        root.querySelector('.lab__waarden').classList.toggle('is-alarm', isSaturated(p));
      });
    },

    // H9: de vingerafdruk van vervuiling
    vingerafdruk(root, lab) {
      const B = base();
      const day100 = B.findIndex((b) => isSaturated(b.p));
      const rows = [['pt102', 1], ['pdt104', 1], ['ft103', -1], ['q', -1], ['valve', 0], ['tt101', 0]];
      root.innerHTML = `<div class="lab__bediening">${daySlider()}</div><div class="tabelscroll vinger"></div><p class="vinger__oordeel"></p><p class="hint vinger__marge"></p>`;
      bindLab(root, (v) => {
        const p0 = B[0].p, p = B[v.dag].p;
        setOut(root, 'dag', String(v.dag));
        let hits = 0;
        const body = rows.map(([k, dir]) => {
          const ch = (p[k] / p0[k] - 1) * 100;
          const arrow = Math.abs(ch) < 0.5 ? '=' : ch > 0 ? '↑' : '↓';
          const fits = dir !== 0 && dir * ch > 5;
          if (fits) hits++;
          const mark = dir === 0 ? lab.info : fits ? `✓ ${lab.yes}` : `– ${lab.no}`;
          const sign = ch >= 0.05 ? '+' : ch <= -0.05 ? '−' : '';
          return `<tr class="${fits ? 'is-raak' : ''}"><th scope="row">${esc(t('val.' + k))}</th><td>${esc(fmt(k, p0))}</td><td>${esc(fmt(k, p))}</td>` +
            `<td>${arrow} ${esc(sign + u('pct', Math.abs(ch), Math.abs(ch) < 10 ? 1 : 0))}</td><td>${esc(mark)}</td></tr>`;
        }).join('');
        root.querySelector('.vinger').innerHTML = `<table class="lestabel"><caption>${esc(lab.caption)}</caption><thead><tr>` +
          [lab.signal, lab.day0, lab.now, lab.change, lab.fits].map((h) => `<th scope="col">${esc(h)}</th>`).join('') +
          `</tr></thead><tbody>${body}</tbody></table>`;
        root.querySelector('.vinger__oordeel').textContent = lab.verdict.replace('{n}', String(hits));
        root.querySelector('.vinger__marge').textContent = day100 < 0 ? lab.marginNone
          : v.dag >= day100 ? lab.marginPast.replace('{day}', String(day100)) : lab.margin.replace('{days}', String(day100 - v.dag));
      });
    },
  };

  // ------------------------------------------------------------------
  // Storingsmenu in de simulator [W13]–[W15]
  // ------------------------------------------------------------------
  // id → modelparameter, schuifbereik in %, stap
  const FAULTS = [
    { id: 'air', key: 'inertFraction', label: 'fault.air', max: 10, step: 0.5, dec: 1 },
    { id: 'flooded', key: 'floodedFraction', label: 'fault.flooded', max: 80, step: 5, dec: 0 },
    { id: 'wear', key: 'impellerWear', label: 'fault.wear', max: 40, step: 5, dec: 0 },
  ];
  const faultValue = (f, frac) => (frac > 0 ? u('pct', frac * 100, f.dec) : t('fault.offValue'));

  function faultSummary() {
    const on = FAULTS.filter((f) => state.faults[f.key] > 0);
    if (!on.length) return '';
    return t('fault.active', { list: on.map((f) => t('fault.item', { name: t('cause.' + f.id), value: faultValue(f, state.faults[f.key]) })).join(', ') });
  }

  function setFaults(faults) {
    Object.assign(state.faults, faults || {});
    FAULTS.forEach((f) => {
      const i = document.getElementById(`storing-${f.id}`);
      if (i) i.value = String(Math.round(state.faults[f.key] * 1000) / 10);
      const o = document.getElementById(`storing-${f.id}-uit`);
      if (o) o.textContent = faultValue(f, state.faults[f.key]);
    });
    recompute();
    render();
  }

  function initFaultMenu() {
    $('#storingen').innerHTML = FAULTS.map((f) =>
      `<label class="labschuif" for="storing-${f.id}"><span class="labschuif__kop"><span>${esc(t(f.label))}</span>` +
      `<output id="storing-${f.id}-uit" for="storing-${f.id}"></output></span>` +
      `<input type="range" id="storing-${f.id}" data-fault="${f.key}" min="0" max="${f.max}" step="${f.step}" value="0"></label>`).join('') +
      `<button type="button" class="knop" id="storingen-uit">${esc(t('fault.off'))}</button>`;
    $('#storingen').addEventListener('input', (ev) => {
      const k = ev.target.dataset.fault;
      if (k) setFaults({ [k]: +ev.target.value / 100 });
    });
    $('#storingen-uit').addEventListener('click', () => setFaults({ inertFraction: 0, floodedFraction: 0, impellerWear: 0 }));
    setFaults({});
  }

  // ------------------------------------------------------------------
  // Oefenen: diagnose en beslissen
  // ------------------------------------------------------------------
  const CAUSES = ['fouling', 'air', 'flooded', 'wear'];
  const CAUSE_FAULT = { air: 'inertFraction', flooded: 'floodedFraction', wear: 'impellerWear' };
  const CAUSE_LESSON = { fouling: 6, air: 4, flooded: 1, wear: 7 };
  const WINDOW = 30;            // dagen trend in de diagnose
  const ROUND = 8;              // situaties per ronde
  // Kleinste schaalbereik per trend: kleine rekenverschillen zien er dan vlak uit, zoals op een DCS
  const DIAG_TRENDS = [
    { key: 'pt102', span: 2 }, { key: 'valve', span: 20 }, { key: 'ft103', span: 20 }, { key: 'pdt104', span: 0.3 },
    { key: 'q', span: 200 }, { key: 'tt101', span: 4 }, { key: 'sub', span: 10, zero: true },
  ];

  // Herhaalbaar toeval (mulberry32), zodat een ronde met een vaste seed te testen is
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let x = a;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const diag = { rand: rng(Date.now()), deck: [], index: 0, score: 0, answered: false, current: null };

  function shuffle(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** Eén situatie: een oorzaak met willekeurige ernst, achtergrondvervuiling en begindag. */
  function makeSituation(cause, rand) {
    const between = (a, b) => a + (b - a) * rand();
    const sit = { cause };
    if (cause === 'fouling') sit.start = Math.round(between(0, 40));
    else {
      sit.background = Math.round(between(10, 70));
      sit.onset = Math.round(between(8, 20));
      sit.severity = cause === 'air' ? between(0.03, 0.08) : cause === 'flooded' ? between(0.3, 0.6) : between(0.15, 0.35);
    }
    sit.points = [];
    for (let i = 0; i <= WINDOW; i++) {
      const opts = cause === 'fouling'
        ? { time: (sit.start + i) * DAY }
        : { time: sit.background * DAY, faults: i >= sit.onset ? { [CAUSE_FAULT[cause]]: sit.severity } : {} };
      sit.points.push(toPoint(M.solveSteadyState(CFG, opts), i - WINDOW, i));
    }
    return sit;
  }

  function newRound(seed) {
    if (seed !== undefined) diag.rand = rng(seed);
    diag.deck = shuffle([...CAUSES, ...CAUSES], diag.rand);
    diag.index = 0;
    diag.score = 0;
    nextSituation();
  }

  function nextSituation() {
    diag.answered = false;
    diag.current = makeSituation(diag.deck[diag.index], diag.rand);
    renderDiag();
  }

  /** Teken grafieken op de echte breedte; cols = maximaal aantal kolommen. */
  function plotGrid(host, cards, minW) {
    const cw = host.clientWidth || 360;
    const n = Math.max(1, Math.min(cards.length, Math.floor((cw + 10) / (minW + 10))));
    host.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    const w = Math.min(720, Math.floor((cw - (n - 1) * 10) / n) - 2);   // .mini is hoogstens 720 px breed
    const h = Math.round(Math.min(220, Math.max(150, w * 0.52)));
    host.innerHTML = cards.map((c) => c(w, h)).join('');
  }

  function renderDiagTrends(host, pts) {
    plotGrid(host, DIAG_TRENDS.map((d) => (w, h) => {
      const vals = pts.map((p) => p[d.key]);
      const lo0 = Math.min(...vals), hi0 = Math.max(...vals);
      const mid = (lo0 + hi0) / 2, half = Math.max((hi0 - lo0) * 0.6, d.span / 2);
      let lo = mid - half, hi = mid + half;
      if (d.zero || lo < 0) { lo = Math.max(0, lo); hi = Math.max(hi, lo + d.span); }
      const svg = miniPlot({
        w, h, x: [-WINDOW, 0], y: [lo, hi], xLabel: t('oef.diag.axis'), yLabel: '', aria: t(`trend.${d.key}`),
        lines: [{ pts: pts.map((p) => [p.day, p[d.key]]) }],
        dots: [{ x: 0, y: vals[vals.length - 1] }],
      });
      return `<figure class="oef-trend"><figcaption><span>${esc(t(`trend.${d.key}`))}</span><strong>${esc(fmt(d.key, pts[pts.length - 1]))}</strong></figcaption>${svg}</figure>`;
    }), 260);
  }

  function arrowOf(key, a, b) {
    if (key === 'sub') return b - a > 1 ? '↑' : a - b > 1 ? '↓' : '=';
    const d = (b - a) / Math.abs(a);
    return d > 0.005 ? '↑' : d < -0.005 ? '↓' : '=';
  }

  function renderDiag() {
    const sit = diag.current;
    const host = $('#diag-inhoud');
    if (!sit) { host.innerHTML = ''; return; }
    const now = sit.points[sit.points.length - 1];
    const done = diag.index + (diag.answered ? 1 : 0);
    // Links: DCS-beeld en trends (het beeld blijft staan); rechts: het paneel met de oefening
    if (!$('#diag-dcs svg')) $('#diag-dcs').innerHTML = processSvg('oefd');
    updateDcsTags($('#diag-dcs'), now);
    renderDiagTrends($('#diag-trends'), sit.points);
    $('#diag-paneel').scrollTop = 0;
    host.innerHTML = `
      <div class="oef-kop"><span>${esc(t('oef.diag.progress', { n: diag.index + 1, total: ROUND }))}</span>
        <strong id="diag-score">${esc(t('oef.diag.score', { score: diag.score, done }))}</strong></div>
      <p>${esc(t('oef.diag.intro'))}</p>
      <fieldset class="oef-keuze"><legend>${esc(t('oef.diag.question'))}</legend>
        ${CAUSES.map((c) => `<button type="button" class="knop oef-optie" data-oorzaak="${c}">${esc(t('cause.' + c))}</button>`).join('')}
      </fieldset>
      <div class="oef-terug" id="diag-terug" hidden></div>`;
  }

  function answerDiag(choice) {
    if (diag.answered || !diag.current) return;
    const sit = diag.current;
    diag.answered = true;
    const ok = choice === sit.cause;
    if (ok) diag.score++;
    const first = sit.points[0];
    const now = sit.points[sit.points.length - 1];
    const rows = ['pt102', 'pdt104', 'ft103', 'q', 'valve', 'sub'].map((k) =>
      `<tr><th scope="row">${esc(t('val.' + k))}</th><td>${esc(fmt(k, first))}</td><td>${esc(fmt(k, now))}</td><td>${arrowOf(k, first[k], now[k])}</td></tr>`).join('');
    const last = diag.index === ROUND - 1;
    document.querySelectorAll('#diag-inhoud .oef-optie').forEach((b) => {
      b.disabled = true;
      b.classList.toggle('is-juist', b.dataset.oorzaak === sit.cause);
      b.classList.toggle('is-fout', b.dataset.oorzaak === choice && !ok);
      b.setAttribute('aria-pressed', b.dataset.oorzaak === choice ? 'true' : 'false');
    });
    const fb = $('#diag-terug');
    fb.hidden = false;
    fb.classList.toggle('is-goed', ok);
    fb.classList.toggle('is-fout', !ok);
    fb.innerHTML = `
      <p class="oef-oordeel">${esc(ok ? t('oef.diag.right') : t('oef.diag.wrong', { cause: t('cause.' + sit.cause) }))}</p>
      <p><strong>${esc(t(`cause.${sit.cause}.key`))}</strong></p>
      <h4 class="oef-doe">${esc(t('oef.diag.do'))}</h4>
      <p class="oef-actie">${esc(t(`cause.${sit.cause}.do`))}</p>
      <p>${esc(t(`cause.${sit.cause}.why`))}</p>
      ${ok ? '' : `<p>${esc(t('oef.diag.yourPick', { cause: t('cause.' + choice), expect: t(`cause.${choice}.expect`) }))}</p>`}
      <div class="tabelscroll"><table class="lestabel"><caption>${esc(t('oef.diag.seen'))}</caption>
        <thead><tr><th scope="col"></th><th scope="col">${esc(t('oef.diag.then'))}</th><th scope="col">${esc(t('oef.diag.now'))}</th><th scope="col">${esc(t('oef.diag.change'))}</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <p class="oef-links">${esc(t('oef.diag.more'))}: ${lessonLink(9)} · ${lessonLink(CAUSE_LESSON[sit.cause])}</p>
      <button type="button" class="knop knop--primair" id="diag-verder">${esc(t(last ? 'oef.diag.finish' : 'oef.diag.next'))}</button>`;
    $('#diag-score').textContent = t('oef.diag.score', { score: diag.score, done: diag.index + 1 });
    showInPanel($('#diag-paneel'), fb);
  }

  /** Scrol het rechterpaneel (niet de pagina) naar de terugkoppeling; het beeld blijft staan. */
  function showInPanel(pane, el) {
    if (pane.scrollHeight > pane.clientHeight + 1) pane.scrollTop = Math.max(0, el.offsetTop - pane.offsetTop - 8);
  }

  function advanceDiag() {
    if (diag.index < ROUND - 1) { diag.index++; nextSituation(); if (window.scrollY > 0) window.scrollTo(0, 0); return; }
    diag.current = null;
    $('#diag-inhoud').innerHTML = `<p class="oef-eind">${esc(t('oef.diag.done', { score: diag.score, total: ROUND }))}</p>
      <button type="button" class="knop knop--primair" id="diag-opnieuw">${esc(t('oef.diag.again'))}</button>`;
  }

  // ---- Beslissen ----
  // Situaties (dag sinds reinigen, gepland reinigen over N dagen), doorzet en marge: src/config.js
  const DEC = CFG.demo.decision;
  const DEC_H = 45;             // dagen vooruit, of tot het geplande reinigen als dat eerder is
  const DEC_KEYS = ['continue', 'reduce', 'clean'];
  const dec = { i: 0, choice: null };
  const decCase = () => DEC.cases[dec.i];

  // Dag waarop TV-101 op 100 % komt zonder reinigen, bij volle en verlaagde doorzet (Infinity = niet binnen MAX_DAY)
  let SAT_DAYS = null;
  function saturationDays() {
    if (!SAT_DAYS) {
      let reduced = Infinity;
      for (let d = 0; d <= MAX_DAY && reduced === Infinity; d++) {
        if (M.solveSteadyState(CFG, { time: d * DAY, throughputFactor: DEC.reducedThroughput }).control === 'VALVE_SATURATED') reduced = d;
      }
      const normal = base().findIndex((b) => isSaturated(b.p));
      SAT_DAYS = { normal: normal < 0 ? Infinity : normal, reduced };
    }
    return SAT_DAYS;
  }

  /**
   * Adviesregel:
   * - doorgaan als TV-101 pas over ≥ marge dagen op 100 % komt (of pas na het geplande reinigen);
   * - doorzet verlagen als eindige overbrugging: ook bij verlaagde doorzet groeit de vervuiling door
   *   [W3] en komt TV-101 op dag sd.reduced alsnog op 100 %. Verlagen kan dus alleen als het geplande
   *   reinigen vóór die dag valt, en het productieverlies (1 − f)·dagen niet groter is dan een extra stop;
   * - anders reinigen (reason 'bridge': de overbrugging is te kort; 'loss': verlagen kost meer dan een stop).
   */
  function decisionAdvice(c) {
    const sd = saturationDays();
    const margin = sd.normal - c.day;
    const loss = (1 - DEC.reducedThroughput) * c.plannedIn;
    const bridgeEnd = sd.reduced - c.day;       // dagen vanaf nu tot TV-101 ook bij verlaagde doorzet op 100 % staat
    const bridgeOk = c.plannedIn <= bridgeEnd;
    let best, reason = null;
    if (margin >= DEC.marginDays || margin >= c.plannedIn) best = 'continue';
    else if (bridgeOk && loss <= CFG.demo.cleaningDays) best = 'reduce';
    else { best = 'clean'; reason = bridgeOk ? 'loss' : 'bridge'; }
    const verdict = best === 'continue' ? { continue: 'best', clean: 'ok', reduce: 'bad' }
      : best === 'reduce' ? { reduce: 'best', clean: 'ok', continue: 'bad' }
      : { clean: 'best', reduce: 'ok', continue: 'bad' };
    return { best, verdict, margin, loss, reason, bridgeEnd, reducedDay: sd.reduced };
  }

  function decisionOutcomes(c) {
    const H = Math.min(DEC_H, c.plannedIn);
    const cd = CFG.demo.cleaningDays;
    const f = DEC.reducedThroughput;
    const run = (fn) => Array.from({ length: H + 1 }, (_, i) => fn(i));
    const solve = (tsc, opts) => toPoint(M.solveSteadyState(CFG, Object.assign({ time: tsc * DAY }, opts)), 0, tsc);
    const series = {
      continue: run((i) => solve(c.day + i)),
      reduce: run((i) => solve(c.day + i, { throughputFactor: f })),
      clean: run((i) => (i < cd ? null : solve(i - cd))),
    };
    const loss = { continue: 0, reduce: (1 - f) * H, clean: Math.min(cd, H + 1) };
    const out = { H };
    for (const [k, pts] of Object.entries(series)) {
      const on = pts.filter(Boolean);
      out[k] = { pts, sat: pts.findIndex((p) => p && isSaturated(p)), below: on.filter(isBelowSp).length, minTt: Math.min(...on.map((p) => p.tt101)), loss: loss[k] };
    }
    return out;
  }

  function choiceLabel(k) {
    if (k === 'reduce') return t('oef.dec.reduce', { f: u('pct', DEC.reducedThroughput * 100, 0) });
    if (k === 'clean') return t('oef.dec.clean', { d: CFG.demo.cleaningDays });
    return t('oef.dec.continue');
  }

  function renderDecision() {
    const c = decCase();
    const p = base()[c.day].p;
    if (!$('#besluit-dcs svg')) $('#besluit-dcs').innerHTML = processSvg('oefb');
    updateDcsTags($('#besluit-dcs'), p);
    let result = '';
    if (dec.choice) {
      const o = decisionOutcomes(c);
      const a = decisionAdvice(c);
      const v = a.verdict;
      const days = (n) => u('days', n, n % 1 ? 1 : 0);
      const when = (x) => (x.sat < 0 ? t('oef.dec.never') : x.sat === 0 ? t('oef.dec.now') : t('oef.dec.inDays', { d: x.sat }));
      const rows = DEC_KEYS.map((k) => `<tr class="${k === dec.choice ? 'is-gekozen' : ''}">
        <th scope="row">${esc(choiceLabel(k))}</th><td>${esc(when(o[k]))}</td><td>${esc(days(o[k].below))}</td><td>${esc(u('degC', o[k].minTt, 1))}</td>
        <td>${esc(days(o[k].loss))}</td><td class="oordeel--${v[k]}">${esc(t('oef.dec.' + v[k]))}</td></tr>`).join('');
      const vars = {
        margin: a.margin, plan: c.plannedIn, loss: num(a.loss, 1), cd: CFG.demo.cleaningDays,
        f: u('pct', DEC.reducedThroughput * 100, 0), marginRule: DEC.marginDays,
        bridge: a.bridgeEnd, redDay: a.reducedDay,
      };
      const sat = a.margin <= 0 ? t('oef.dec.adviceSatPrefix') + ' ' : '';
      const key = a.best === 'clean' ? `clean.${a.reason}` : a.best;
      const advice = sat + t(`oef.dec.advice.${key}`, vars);
      const red = toPoint(M.solveSteadyState(CFG, { time: c.day * DAY, throughputFactor: DEC.reducedThroughput }), 0, c.day);
      const sp = p.sp;
      const ttMin = Math.min(...DEC_KEYS.map((k) => o[k].minTt));
      dec.plot = {
        H: o.H, sp, lo: Math.floor((Math.min(ttMin, sp) - 0.3) * 2) / 2, hi: sp + 0.5,
        lines: [
          { pts: o.continue.pts.map((q, i) => [i, q.tt101]) },
          { pts: o.reduce.pts.map((q, i) => [i, q.tt101]), cls: 'lijn--2' },
          { pts: o.clean.pts.map((q, i) => (q ? [i, q.tt101] : null)).filter(Boolean), cls: 'lijn--3' },
        ],
      };
      result = `
        <div class="oef-terug ${v[dec.choice] === 'best' ? 'is-goed' : v[dec.choice] === 'bad' ? 'is-fout' : ''}">
          <p class="oef-oordeel">${esc(t('oef.dec.yourChoice', { choice: choiceLabel(dec.choice), verdict: t('oef.dec.' + v[dec.choice]) }))}</p>
          <p>${esc(advice)}</p>
          <p>${esc(t('oef.dec.reduceNote', { f: vars.f, ft: fmt('ft103', red), ft0: fmt('ft103', p), q: fmt('q', red), q0: fmt('q', p), valve: fmt('valve', red), valve0: fmt('valve', p), redDay: vars.redDay }))}</p>
          ${dec.choice === 'reduce' || a.best === 'reduce' ? `<p class="oef-praktijk">${esc(t('oef.dec.reducePractice'))}</p>` : ''}
          <p><strong>${esc(t('oef.dec.steamTitle'))}</strong> ${esc(t('oef.dec.steamNote'))}</p>
        </div>
        <div class="tabelscroll"><table class="lestabel dec-tabel"><caption>${esc(t('oef.dec.caption', { h: o.H }))}</caption><thead><tr>
          <th scope="col">${esc(t('oef.dec.colChoice'))}</th><th scope="col">${esc(t('oef.dec.col100'))}</th><th scope="col">${esc(t('oef.dec.colBelow'))}</th>
          <th scope="col">${esc(t('oef.dec.colTT'))}</th><th scope="col">${esc(t('oef.dec.colLoss'))}</th>
          <th scope="col">${esc(t('oef.dec.colVerdict'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="hint">${esc(t('oef.dec.lossHint', { f: vars.f, cd: vars.cd }))}</p>
        <p class="oef-links">${esc(t('oef.diag.more'))}: ${lessonLink(8)} · ${lessonLink(9)}</p>`;
    }
    $('#besluit-inhoud').innerHTML = `
      <p>${esc(t('oef.dec.intro'))}</p>
      <p class="oef-situatie"><strong>${esc(t('oef.dec.situation', { day: c.day }))}</strong> ${esc(t('oef.dec.planned', { plan: c.plannedIn }))}</p>
      <fieldset class="oef-keuze"><legend>${esc(t('oef.dec.question'))}</legend>
        ${DEC_KEYS.map((k) => `<button type="button" class="knop oef-optie" data-keuze="${k}" aria-pressed="${dec.choice === k}">${esc(choiceLabel(k))}</button>`).join('')}
      </fieldset>
      ${result}
      <button type="button" class="knop" id="besluit-ander">${esc(t('oef.dec.other'))}</button>`;
    // Onder het beeld: de gevolgen voor TT-101 (pas na een keuze)
    const g = $('#besluit-grafiek');
    if (dec.choice) {
      const P = dec.plot;
      g.innerHTML = `<div class="dec-plot"></div><ul class="legenda">${DEC_KEYS.map((k, i) => `<li><span class="legenda__lijn legenda__lijn--${i + 1}"></span>${esc(choiceLabel(k))}</li>`).join('')}</ul>`;
      plotGrid(g.querySelector('.dec-plot'), [(w, h) => miniPlot({
        w, h: Math.max(h, 230), x: [0, P.H], y: [P.lo, P.hi], xLabel: t('oef.dec.plotX'), yLabel: t('oef.dec.plotY'),
        aria: t('oef.dec.plotAria'), lines: P.lines, hlines: [{ y: P.sp, label: t('trend.setpoint'), left: true }],
      })], 300);
      const fb = document.querySelector('#besluit-inhoud .oef-terug');
      if (fb) showInPanel($('#besluit-paneel'), fb);
    } else {
      g.innerHTML = `<p class="hint">${esc(t('oef.dec.plotEmpty'))}</p>`;
      $('#besluit-paneel').scrollTop = 0;
    }
  }

  function newDecision(index) {
    dec.i = index !== undefined ? index : (dec.i + 1) % DEC.cases.length;
    dec.choice = null;
    renderDecision();
  }

  // Diagnose of Beslissen: elk met het beeld links en het eigen paneel rechts
  let oefMode = 'diag';
  function setExerciseMode(mode) {
    oefMode = mode === 'dec' ? 'dec' : 'diag';
    $('#diag').hidden = oefMode !== 'diag';
    $('#besluit').hidden = oefMode !== 'dec';
    document.querySelectorAll('[data-oefmode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.oefmode === oefMode)));
    // Diagnose blijft staan zoals hij was (ook de terugkoppeling); Beslissen opnieuw tekenen voor de juiste breedte
    if (exercisesReady && oefMode === 'dec') renderDecision();
  }

  let exercisesReady = false;
  function openExercises() {
    if (exercisesReady) { setExerciseMode(oefMode); return; }
    exercisesReady = true;
    $('#paneel-oefenen').addEventListener('click', (ev) => {
      const m = ev.target.closest('[data-oefmode]');
      if (m) setExerciseMode(m.dataset.oefmode);
    });
    $('#diag-inhoud').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-oorzaak]');
      if (b) answerDiag(b.dataset.oorzaak);
      if (ev.target.closest('#diag-verder')) advanceDiag();
      if (ev.target.closest('#diag-opnieuw')) newRound();
    });
    $('#besluit-inhoud').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-keuze]');
      if (b) { dec.choice = b.dataset.keuze; renderDecision(); }
      if (ev.target.closest('#besluit-ander')) newDecision();
    });
    newRound();
    newDecision(0);
    setExerciseMode(oefMode);
  }

  // Voor tests en screenshots
  const DIAG_API = {
    newRound: (seed) => { setTab('oefenen'); setExerciseMode('diag'); newRound(seed); },
    answer: (c) => answerDiag(c),
    next: () => advanceDiag(),
    current: () => (diag.current ? diag.current.cause : null),
    state: () => ({ index: diag.index, score: diag.score, deck: diag.deck.slice(), answered: diag.answered }),
  };
  const DEC_API = {
    open: (index) => { setTab('oefenen'); setExerciseMode('dec'); newDecision(index); },
    choose: (k) => { dec.choice = k; renderDecision(); },
    best: (index) => decisionAdvice(DEC.cases[index]).best,
    count: () => DEC.cases.length,
  };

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
        const i = TABS.indexOf(b.dataset.tab) + (ev.key === 'ArrowRight' ? 1 : -1);
        const next = TABS[(i + TABS.length) % TABS.length];
        setTab(next);
        document.querySelector(`.tab[data-tab="${next}"]`).focus();
      });
    });

    initLessons();
    initFaultMenu();
    measureHeader();
    window.addEventListener('resize', measureHeader);
    select(state.selected);
    setTab('schema');
    setDay(0);
    const m = /^#les-(\d+)$/.exec(location.hash);
    if (m) openLesson(+m[1]);
  }

  window.HXApp = { setDay, setTab, select, clean, reset, openLesson, setFaults, diagnosis: DIAG_API, decision: DEC_API, state };
  init();
})();
