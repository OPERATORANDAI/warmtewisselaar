/*
 * Referentie-implementatie IAPWS-IF97, regio 1 (vloeistof) en regio 2 (damp),
 * alleen de specifieke enthalpie. Gebruikt om de tabel met verdampingswarmte
 * r = h_g − h_f in src/model.js te genereren en in de tests na te rekenen.
 * Geen onderdeel van de leermodule zelf.
 *
 * Bron: IAPWS R7-97(2012), Revised Release on the IAPWS Industrial Formulation
 * 1997 for the Thermodynamic Properties of Water and Steam, tabellen 2 en 10/11;
 * verificatiewaarden tabellen 5 en 15.
 *
 * Gebruik: node scripts/if97-referentie.js   → zelfcontrole + tabel 1..12 bar(a)
 *
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
'use strict';
const M = require('../src/model.js');

const R = 0.461526; // kJ/(kg·K)

// Regio 1: [I, J, n]
const R1 = [
  [0, -2, 0.14632971213167], [0, -1, -0.84548187169114], [0, 0, -0.37563603672040e1],
  [0, 1, 0.33855169168385e1], [0, 2, -0.95791963387872], [0, 3, 0.15772038513228],
  [0, 4, -0.16616417199501e-1], [0, 5, 0.81214629983568e-3], [1, -9, 0.28319080123804e-3],
  [1, -7, -0.60706301565874e-3], [1, -1, -0.18990068218419e-1], [1, 0, -0.32529748770505e-1],
  [1, 1, -0.21841717175414e-1], [1, 3, -0.52838357969930e-4], [2, -3, -0.47184321073267e-3],
  [2, 0, -0.30001780793026e-3], [2, 1, 0.47661393906987e-4], [2, 3, -0.44141845330846e-5],
  [2, 17, -0.72694996297594e-15], [3, -4, -0.31679644845054e-4], [3, 0, -0.28270797985312e-5],
  [3, 6, -0.85205128120103e-9], [4, -5, -0.22425281908000e-5], [4, -2, -0.65171222895601e-6],
  [4, 10, -0.14341729937924e-12], [5, -8, -0.40516996860117e-6], [8, -11, -0.12734301741641e-8],
  [8, -6, -0.17424871230634e-9], [21, -29, -0.68762131295531e-18], [23, -31, 0.14478307828521e-19],
  [29, -38, 0.26335781662795e-22], [30, -39, -0.11947622640071e-22], [31, -40, 0.18228094581404e-23],
  [32, -41, -0.93537087292458e-25],
];

// Regio 2, ideaal-gasdeel: [J, n]
const R2_0 = [
  [0, -0.96927686500217e1], [1, 0.10086655968018e2], [-5, -0.56087911283020e-2],
  [-4, 0.71452738081455e-1], [-3, -0.40710498223928], [-2, 0.14240819171444e1],
  [-1, -0.43839511319450e1], [2, -0.28408632460772], [3, 0.21268463753307e-1],
];

// Regio 2, residueel deel: [I, J, n]
const R2_R = [
  [1, 0, -0.17731742473213e-2], [1, 1, -0.17834862292358e-1], [1, 2, -0.45996013696365e-1],
  [1, 3, -0.57581259083432e-1], [1, 6, -0.50325278727930e-1], [2, 1, -0.33032641670203e-4],
  [2, 2, -0.18948987516315e-3], [2, 4, -0.39392777243355e-2], [2, 7, -0.43797295650573e-1],
  [2, 36, -0.26674547914087e-4], [3, 0, 0.20481737692309e-7], [3, 1, 0.43870667284435e-6],
  [3, 3, -0.32277677238570e-4], [3, 6, -0.15033924542148e-2], [3, 35, -0.40668253562649e-1],
  [4, 1, -0.78847309559367e-9], [4, 2, 0.12790717852285e-7], [4, 3, 0.48225372718507e-6],
  [5, 7, 0.22922076337661e-5], [6, 3, -0.16714766451061e-10], [6, 16, -0.21171472321355e-2],
  [6, 35, -0.23895741934104e2], [7, 0, -0.59059564324270e-17], [7, 11, -0.12621808899101e-5],
  [7, 25, -0.38946842435739e-1], [8, 8, 0.11256211360459e-10], [8, 36, -0.82311340897998e1],
  [9, 13, 0.19809712802088e-7], [10, 4, 0.10406965210174e-18], [10, 10, -0.10234747095929e-12],
  [10, 14, -0.10018179379511e-8], [16, 29, -0.80882908646985e-10], [16, 50, 0.10693031879409],
  [18, 57, -0.33662250574171], [20, 20, 0.89185845355421e-24], [20, 35, 0.30629316876232e-12],
  [20, 48, -0.42002467698208e-5], [21, 21, -0.59056029685639e-25], [22, 53, 0.37826947613457e-5],
  [23, 39, -0.12768608934681e-14], [24, 26, 0.73087610595061e-28], [24, 40, 0.55414715350778e-16],
  [24, 58, -0.94369707241210e-6],
];

/** Specifieke enthalpie vloeistof [kJ/kg], regio 1. p in MPa, T in K. */
function enthalpyRegion1(pMPa, T) {
  const pi = pMPa / 16.53, tau = 1386 / T;
  let gt = 0;
  for (const [I, J, n] of R1) gt += n * Math.pow(7.1 - pi, I) * J * Math.pow(tau - 1.222, J - 1);
  return R * T * tau * gt;
}

/** Specifieke enthalpie damp [kJ/kg], regio 2. p in MPa, T in K. */
function enthalpyRegion2(pMPa, T) {
  const pi = pMPa, tau = 540 / T;
  let g0t = 0, grt = 0;
  for (const [J, n] of R2_0) g0t += n * J * Math.pow(tau, J - 1);
  for (const [I, J, n] of R2_R) grt += n * Math.pow(pi, I) * J * Math.pow(tau - 0.5, J - 1);
  return R * T * tau * (g0t + grt);
}

// Verificatiewaarden uit IAPWS R7-97 (tabel 5: regio 1, tabel 15: regio 2), h in kJ/kg.
const VERIFICATION = [
  { region: 1, T: 300, p: 3, h: 0.115331273e3 },
  { region: 1, T: 300, p: 80, h: 0.184142828e3 },
  { region: 1, T: 500, p: 3, h: 0.975542239e3 },
  { region: 2, T: 300, p: 0.0035, h: 0.254991145e4 },
  { region: 2, T: 700, p: 0.0035, h: 0.333568375e4 },
  { region: 2, T: 700, p: 30, h: 0.263149474e4 },
];

/** Verdampingswarmte r = h_g − h_f [J/kg] bij druk p [Pa], volgens IF97. */
function latentHeatIF97(p) {
  const T = M.saturationTemperature(p);
  const pMPa = p / 1e6;
  return (enthalpyRegion2(pMPa, T) - enthalpyRegion1(pMPa, T)) * 1000;
}

module.exports = { enthalpyRegion1, enthalpyRegion2, latentHeatIF97, VERIFICATION };

if (require.main === module) {
  console.log('Zelfcontrole tegen IAPWS-verificatiewaarden:');
  for (const v of VERIFICATION) {
    const h = v.region === 1 ? enthalpyRegion1(v.p, v.T) : enthalpyRegion2(v.p, v.T);
    console.log(`  regio ${v.region}  T=${v.T} K  p=${v.p} MPa  h=${h.toFixed(6)}  norm=${v.h}  rel=${((h - v.h) / v.h).toExponential(1)}`);
  }
  console.log('\np [bar(a)]  T_sat [°C]  h_f [kJ/kg]  h_g [kJ/kg]  r [kJ/kg]');
  for (let bar = 1; bar <= 12; bar++) {
    const p = bar * 1e5, T = M.saturationTemperature(p);
    const hf = enthalpyRegion1(p / 1e6, T), hg = enthalpyRegion2(p / 1e6, T);
    console.log(`${String(bar).padStart(6)}  ${(T - 273.15).toFixed(2).padStart(10)}  ${hf.toFixed(2).padStart(11)}  ${hg.toFixed(2).padStart(11)}  ${(hg - hf).toFixed(1).padStart(9)}`);
  }
}
