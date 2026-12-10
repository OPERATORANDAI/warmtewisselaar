/*
 * Demogetallen voor E-101. Eigen, plausibele waarden — niet afkomstig van
 * een bestaande installatie. Alles in SI; de praktische eenheid staat erachter.
 *
 * Tags: E-101 warmtewisselaar, P-101 circulatiepomp, TT-101/TIC-101/TV-101
 * uitlaattemperatuur + stoomklep, PT-102 manteldruk, FT-103 circulatieflow,
 * PDT-104 drukval E-101, TT-105 inlaattemperatuur.
 *
 * MIT-licentie, © 2026 Wouter de Weerd.
 */
(function (root, factory) {
  const cfg = factory();
  if (typeof module === 'object' && module.exports) module.exports = cfg;
  else root.HXConfig = cfg;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DAY = 86400;   // s
  const K = 273.15;

  return {
    // Procesmedium (eenfasig, constante stofeigenschappen)
    process: {
      density: 850,                 // kg/m³
      heatCapacity: 2200,           // J/(kg·K)
      viscosity: 0.8e-3,            // Pa·s (0,8 mPa·s)
      conductivity: 0.13,           // W/(m·K)
      inletTemperature: 95 + K,     // K  (TT-105: 95 °C)
      setpoint: 115 + K,            // K  (TIC-101: 115 °C)
    },

    // E-101: pijpenbundel, proces in de pijpen, stoom in de mantel
    exchanger: {
      tubeCount: 120,               // -
      passes: 4,                    // - (pijpzijde)
      outerDiameter: 0.025,         // m (25 mm)
      wallThickness: 0.002,         // m (2 mm) → d_i = 21 mm
      length: 4.0,                  // m
      wallConductivity: 50,         // W/(m·K), koolstofstaal
      roughness: 4.5e-5,            // m (0,045 mm), commercieel staal
      minorLossPerPass: 1.5,        // - (in- en uitstroom + keerkamer per pass)
    },

    // Mantelzijde (condenserende stoom)
    steamSide: {
      headerPressure: 10e5,         // Pa (10 bar(a)), verzadigd
      condensingCoefficient: 8000,  // W/(m²·K), filmcondensatie
      foulingResistance: 1.0e-4,    // m²·K/W, schone stoom
    },

    // Vervuiling binnenzijde [W3]: R_f(t) = R_f∞·(1 − e^(−t/τ)) + k·t
    // Afgestemd (v1.0.1) zodat TV-101 bij 100 % doorzet op dag 120 op 100 % komt, en bij 90 %
    // doorzet op dag 179: doorzet verlagen stelt het reinigen uit, maar voorkomt het niet.
    fouling: {
      asymptoticResistance: 0.6e-3, // m²·K/W  (R_f∞: deel dat in evenwicht komt met wegspoelen)
      timeConstant: 60 * DAY,       // s (τ = 60 dagen)
      linearRate: 1.7e-5 / DAY,     // m²·K/(W·s)  (k = 1,7·10⁻⁵ m²·K/W per dag: harde, kristallijne
                                    //  afzetting die niet wegspoelt en lineair doorgroeit)
      depositConductivity: 1.0,     // W/(m·K)  (λ_vuil, ordegrootte mineraal ketelsteen/cokes;
                                    //  bepaalt hoe dik de laag is per eenheid R_f)
    },

    // Circulatiepomp P-101
    pump: {
      shutoffHead: 25,              // m (H₀ bij nul debiet)
      maxFlow: 150 / 3600,          // m³/s (150 m³/h bij H = 0)
    },

    // Leidingen van de gesloten kring (buiten E-101): ΔP = k·V²
    // Gekozen zodat E-101 schoon ≈ 65 % van de kringwrijving levert.
    piping: {
      resistance: 5.6e7,            // Pa/(m³/s)²  (≈ 0,41 bar bij 98 m³/h)
    },

    // Stoomklep TV-101 (schoon ≈ 50 % open)
    valve: {
      kvMax: 34,                    // m³/h bij 100 % (lineaire karakteristiek)
      criticalPressureDropRatio: 0.45, // x_k = F_γ·x_T → kritisch als p_mantel < 0,55·p_leiding
    },

    // Storingen [W13]–[W15] (demo-instellingen, zelf gekozen)
    faults: {
      inertHalvingFraction: 0.01,   // - (aandeel inert gas waarbij h_buiten halveert; ordegrootte
                                    //  uit de literatuur: al ~1 % lucht halveert de condensatie)
      floodedCoefficient: 600,      // W/(m²·K), staand condensaat → pijp (vrije convectie water)
      condensateHeatCapacity: 4200, // J/(kg·K), condensaat
      // Ernst voor de vergelijkingstabel (H9) en de tests
      demo: { inertFraction: 0.05, floodedFraction: 0.4, impellerWear: 0.2, foulingDays: 60 },
    },

    // Demo-tijdas
    demo: {
      days: [0, 30, 60, 90, 120, 150],
      horizonDays: 180,
      cleaningDays: 3,              // dagen uit bedrijf voor reinigen (oefening Beslissen)
      // Oefening Beslissen [W16]: doorzet verlagen als overbrugging naar het geplande reinigen
      decision: {
        reducedThroughput: 0.9,     // - (aandeel van de normale circulatie bij verlaagde doorzet)
        marginDays: 30,             // d, doorgaan als TV-101 pas na zoveel dagen op 100 % komt
        cases: [                    // dag sinds reinigen, gepland reinigen over N dagen
          { day: 40, plannedIn: 60 },
          { day: 70, plannedIn: 40 },
          { day: 115, plannedIn: 25 },
          { day: 118, plannedIn: 45 },
          { day: 135, plannedIn: 14 },
          { day: 160, plannedIn: 25 },  // verlagen kost weinig, maar de overbrugging is te kort
        ],
      },
    },
  };
});
