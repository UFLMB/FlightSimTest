/**
 * Cessna 172S reference configuration.
 * Published aircraft facts are separated from provisional simulation defaults.
 * SI units are used internally.
 */
export const C172S = Object.freeze({
  identity: {
    model: "Cessna 172S Skyhawk SP",
    engine: "Lycoming IO-360-L2A",
    propeller: "McCauley 1A170E/JHA7660",
    propellerType: "fixed-pitch"
  },
  geometry: {
    wingAreaM2: 16.16, // 174 ft², POH
    meanAerodynamicChordM: 1.4935 // 58.8 in, FAA TCDS
  },
  landingGear: {
    type: "fixed",
    retractable: false
  },
  mass: {
    maxRampKg: 1160.30, // 2558 lb
    maxTakeoffKg: 1156.66, // 2550 lb
    maxLandingKg: 1156.66, // 2550 lb
    defaultScenarioKg: 1043 // Explicit prototype loading assumption, not a POH standard weight
  },
  engine: {
    ratedPowerW: 134226, // 180 hp
    ratedPowerHp: 180,
    maxRpm: 2700,
    idleRpmApprox: 700 // Simulator baseline assumption; not a published operating limit
  },
  propeller: {
    diameterM: 1.9304, // 76 in maximum published diameter
    staticRpmMin: 2300,
    staticRpmMax: 2400,
    // Explicit prototype assumptions, not published C172S performance data.
    prototypeStaticThrustAnchorN: 2350,
    provisionalPropulsivePowerFactor: 0.78,
    rpmRiseToMaxAirspeedMps: 65
  },
  limits: {
    maneuveringKiasAtMaxWeight: 105,
    maxStructuralCruiseKias: 129,
    neverExceedKias: 163,
    maxFlapExtendedKias: 85,
    flapTakeoffMaxDeg: 10,
    flapLandingMaxDeg: 30
  },
  referencePerformance: {
    maxSeaLevelKias: 126,
    cruise75PercentKiasAt8500Ft: 124,
    climbRateSeaLevelFpm: 730,
    serviceCeilingFt: 14000,
    takeoffGroundRollFt: 960,
    takeoffOver50FtObstacleFt: 1630,
    landingGroundRollFt: 575,
    landingOver50FtObstacleFt: 1335,
    stallCleanKcas: 53,
    stallFullFlapsKcas: 48
  }
});

export const C172S_SIMULATION_DEFAULTS = Object.freeze({
  airDensityKgM3: 1.225,
  gravityMps2: 9.80665,
  initialRpm: C172S.engine.idleRpmApprox
});
