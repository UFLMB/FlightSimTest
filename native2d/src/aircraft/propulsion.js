import { C172S } from "../aircraft/c172s-config.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function idealStaticThrust(powerW, density, diskArea) {
  if (powerW <= 0 || density <= 0) return 0;
  const inducedVelocity = Math.cbrt(powerW / (2 * density * diskArea));
  return 2 * density * diskArea * inducedVelocity * inducedVelocity;
}

function solveInducedVelocity(powerW, density, diskArea, forwardSpeed) {
  if (powerW <= 0 || density <= 0) return 0;
  let low = 0;
  let high = Math.max(1, Math.cbrt(powerW / (2 * density * diskArea)) * 2);
  for (let i = 0; i < 48; i += 1) {
    const mid = (low + high) * 0.5;
    const requiredPower = 2 * density * diskArea * mid *
      (forwardSpeed + mid) * (forwardSpeed + mid);
    if (requiredPower > powerW) high = mid;
    else low = mid;
  }
  return (low + high) * 0.5;
}

/**
 * Simplified fixed-pitch engine/propeller model.
 * Published limits are sourced from the C172S POH/TCDS; the thrust anchor,
 * power-transfer factor and RPM/airspeed interpolation remain provisional.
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

  const radius = propeller.diameterM * 0.5;
  const diskArea = Math.PI * radius * radius;
  const referenceRpm = staticRpm;
  const referenceShaftPower = engine.ratedPowerW * referenceRpm / engine.maxRpm;
  const referenceEffectivePower = referenceShaftPower *
    propeller.provisionalPropulsivePowerFactor;
  const idealReferenceStaticThrust = idealStaticThrust(referenceEffectivePower, 1.225, diskArea);
  const staticAnchorScale = idealReferenceStaticThrust > 0
    ? Math.pow(propeller.prototypeStaticThrustAnchorN / idealReferenceStaticThrust, 1.5)
    : 0;
  const effectivePropulsivePower = enginePowerW *
    propeller.provisionalPropulsivePowerFactor * staticAnchorScale;
  const inducedVelocity = solveInducedVelocity(
    effectivePropulsivePower, rho, diskArea, speed
  );
  const thrust = 2 * rho * diskArea * inducedVelocity * (speed + inducedVelocity);

  return {
    rpm,
    targetRpm,
    enginePowerW,
    thrust,
    inducedVelocity,
    propulsivePowerW: effectivePropulsivePower
  };
}
