import { C172S } from "../aircraft/c172s-config.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Simplified fixed-pitch engine/propeller model.
 * Published limits are sourced from the C172S POH/TCDS. Static thrust,
 * propulsive efficiency and RPM/airspeed interpolation are provisional.
 */
export function stepPropulsion(previousRpm, throttle, airspeed, density, dt) {
  const { engine, propeller } = C172S;
  const command = clamp(throttle, 0, 1);
  const rho = Math.max(0.1, density);
  const speed = Math.max(0, airspeed);
  const staticRpm = (propeller.staticRpmMin + propeller.staticRpmMax) * 0.5;
  const rpmAtFullThrottle = staticRpm +
    (engine.maxRpm - staticRpm) *
    clamp(speed / propeller.rpmRiseToMaxAirspeedMps, 0, 1);
  const targetRpm = engine.idleRpmApprox +
    command * (rpmAtFullThrottle - engine.idleRpmApprox);
  const rpm = previousRpm + (targetRpm - previousRpm) *
    (1 - Math.exp(-dt / 1.2));

  // Rated shaft power is available only at rated RPM and sea-level density.
  const densityRatio = clamp(rho / 1.225, 0, 1.2);
  const enginePowerW = engine.ratedPowerW * command *
    clamp(rpm / engine.maxRpm, 0, 1) * densityRatio;
  const propulsivePowerW = enginePowerW * propeller.provisionalPropulsivePowerFactor;

  // A fixed-pitch propeller has a speed-dependent RPM and a finite static
  // thrust ceiling. Above low speed, thrust follows useful propulsive power / TAS.
  const rpmRatio = rpm / staticRpm;
  const staticThrustLimitN = propeller.prototypeStaticThrustAnchorN * rpmRatio * rpmRatio;
  const powerLimitedThrustN = propulsivePowerW / Math.max(speed, 1);
  const thrust = Math.max(0, Math.min(staticThrustLimitN, powerLimitedThrustN));

  return { rpm, targetRpm, enginePowerW, propulsivePowerW, thrust, staticThrustLimitN };
}
