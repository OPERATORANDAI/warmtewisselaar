/*
 * Drukt het verloop van E-101 over de demo-tijdas af (alleen voor ontwikkeling).
 * Gebruik: npm run trend
 */
'use strict';
const M = require('../src/model.js');
const cfg = require('../src/config.js');
const u = M.units;

function row(day) {
  const s = M.solveSteadyState(cfg, { time: u.daysToSeconds(day) });
  return {
    dag: day,
    'R_f [m²K/W]': s.foulingResistance.toExponential(2),
    'δ [mm]': (s.depositThickness * 1000).toFixed(2),
    'U_o [W/m²K]': s.U.toFixed(0),
    'h_binnen [W/m²K]': s.hInside.toFixed(0),
    'p_mantel [bar(a)]': u.paToBar(s.shellPressure).toFixed(2),
    'klep [%]': (s.valveOpening * 100).toFixed(1),
    regime: s.valveRegime === 'CRITICAL' ? 'kritisch' : s.valveRegime === 'SUBCRITICAL' ? 'subkritisch' : 'dicht',
    'flow [m³/h]': u.m3sToM3h(s.flow).toFixed(1),
    'ΔP [bar]': u.paToBar(s.exchangerPressureDrop).toFixed(2),
    'Q [kW]': u.wToKw(s.heatDuty).toFixed(0),
    'T_uit [°C]': u.kToC(s.outletTemperature).toFixed(1),
  };
}

function saturationDay() {
  for (let d = 0; d <= cfg.demo.horizonDays; d += 1) {
    if (M.solveSteadyState(cfg, { time: u.daysToSeconds(d) }).control === 'VALVE_SATURATED') return d;
  }
  return null;
}

console.table(cfg.demo.days.map(row));
console.log('Klep voor het eerst op 100 % op dag:', saturationDay());
