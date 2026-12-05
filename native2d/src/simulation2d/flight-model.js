import { C172S, C172S_SIMULATION_DEFAULTS } from "../aircraft/c172s-config.js";
import { stepPropulsion } from "../aircraft/propulsion.js";

// SI units throughout. 2D side-view model only: no roll, yaw or lateral dynamics.
export const FIXED_DT = 1 / 120;
export const KNOTS_PER_MPS = 1.943844492;
export const FEET_PER_METRE = 3.280839895;

export function createInitialState() {
  return {
    x: 0, altitude: 0, vx: 0, vy: 0,
    pitch: 0, pitchRate: 0,
    throttle: 0, elevator: 0, flaps: 0, brakes: 0,
    gearDown: true, gearCompression: 0, gearContact: true,
    bellyStrike: false, touchdown: false, touchdownImpactG: 0,
    maxTouchdownSinkRate: 0,
    rpm: C172S_SIMULATION_DEFAULTS.initialRpm, onGround: true, simulationTime: 0,
    angleOfAttack: 0, airspeed: 0, stallSeverity: 0,
    enginePowerW: 0, propulsivePowerW: 0,
    stallWarning: false, liftCoefficient: 0, lift: 0,
    drag: 0, thrust: 0, loadFactor: 0
  };
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function stepFlightModel(previous, controls = {}, environment = {}, dt = FIXED_DT) {
  if (!(dt > 0) || !Number.isFinite(dt)) throw new RangeError("dt must be a positive finite number");
  const s = { ...previous, touchdown: false, bellyStrike: previous.bellyStrike ?? false };
  const throttle = clamp(controls.throttle ?? s.throttle, 0, 1);
  const elevator = clamp(controls.elevator ?? s.elevator, -1, 1);
  const flaps = clamp(controls.flaps ?? s.flaps, 0, 1);
  const brakes = clamp(controls.brakes ?? s.brakes ?? 0, 0, 1);
  // The selected C172S has fixed tricycle landing gear; pilot commands cannot retract it.
  const gearDown = C172S.landingGear.retractable ? (controls.gearDown ?? s.gearDown ?? true) : true;
  const windX = (environment.windX ?? 0) + (environment.gustX ?? 0);
  const windY = (environment.windY ?? 0) + (environment.gustY ?? 0);
  const density = environment.airDensity ?? C172S_SIMULATION_DEFAULTS.airDensityKgM3;
  const mass = environment.mass ?? C172S.mass.defaultScenarioKg;
  const gravity = C172S_SIMULATION_DEFAULTS.gravityMps2;
  const wingArea = C172S.geometry.wingAreaM2;
  const meanChord = C172S.geometry.meanAerodynamicChordM;

  const airVx = s.vx - windX;
  const airVy = s.vy - windY;
  const airspeed = Math.hypot(airVx, airVy);
  const flightPath = airspeed > 0.5 ? Math.atan2(airVy, airVx) : 0;
  const alpha = clamp(s.pitch - flightPath, -0.55, 0.65);
  const qbar = 0.5 * density * airspeed * airspeed;

  const stallAngle = 0.28;
  const linearCL = 5.2 * alpha + 0.75 * flaps;
  const preStallCL = clamp(linearCL, -1.5, 1.5);
  const postStallFactor = alpha > stallAngle ? Math.max(0.25, 1 - 2.8 * (alpha - stallAngle)) : 1;
  const cl = preStallCL * postStallFactor;
  const cd = 0.032 + (cl * cl) / (Math.PI * 0.78 * 5.8) + 0.035 * flaps;
  const lift = qbar * wingArea * cl;
  const drag = qbar * wingArea * cd;
  const stallTarget = clamp((alpha - 0.22) / 0.2, 0, 1);
  s.stallSeverity += (stallTarget - (s.stallSeverity ?? 0)) * (1 - Math.exp(-dt / 0.35));

  const propulsion = stepPropulsion(s.rpm, throttle, airspeed, density, dt);
  const thrust = propulsion.thrust;
  const thrustX = thrust * Math.cos(s.pitch);
  const thrustY = thrust * Math.sin(s.pitch);
  const liftX = -Math.sin(flightPath) * lift;
  const liftY = Math.cos(flightPath) * lift;
  const dragX = airspeed > 0.1 ? -(airVx / airspeed) * drag : 0;
  const dragY = airspeed > 0.1 ? -(airVy / airspeed) * drag : 0;
  let fx = thrustX + liftX + dragX;
  let fy = thrustY + liftY + dragY - mass * gravity;
  // Runway reaction force supports the aircraft until lift exceeds weight.
  if (s.onGround && s.altitude <= 0.02) {
    fy = Math.max(0, fy);
    fx -= Math.sign(s.vx) * Math.min(Math.abs(s.vx) * 85, 180);
    if (s.vx < 0.05 && fx < 0) fx = 0;
  }

  const pitchMoment = qbar * wingArea * meanChord *
    (0.18 * elevator - 0.72 * alpha - 0.55 * s.pitchRate - s.stallSeverity * 0.24);
  s.pitchRate += (pitchMoment / 1350) * dt;
  s.pitch += s.pitchRate * dt;

  const wasGrounded = s.onGround;
  const previousVy = s.vy;
  const previousAltitude = s.altitude;
  s.vx += (fx / mass) * dt;
  s.vy += (fy / mass) * dt;
  s.x += s.vx * dt;
  s.altitude += s.vy * dt;

  // Simplified tricycle-gear contact: damped strut compression absorbs a
  // portion of touchdown energy; the model reports sink rate and impact load.
  // This is a controllable prototype approximation, not a certified gear model.
  if (s.altitude <= 0) {
    const sinkRate = Math.max(0, -previousVy);
    if (!wasGrounded && previousAltitude > 0) {
      s.touchdown = true;
      s.touchdownImpactG = 1 + sinkRate * 0.55;
      s.maxTouchdownSinkRate = Math.max(s.maxTouchdownSinkRate ?? 0, sinkRate);
    }
    s.altitude = 0;
    s.vy = 0;
    s.onGround = true;
    if (gearDown) {
      s.gearContact = true;
      const compressionTarget = clamp(sinkRate * 0.045, 0, 0.32);
      s.gearCompression = compressionTarget +
        (s.gearCompression ?? 0) * Math.exp(-dt * 9);
      s.bellyStrike = false;
      const brakeDelta = Math.min(Math.abs(s.vx), brakes * gravity * 0.42 * dt);
      s.vx -= Math.sign(s.vx) * brakeDelta;
      s.pitchRate *= Math.exp(-dt * (0.2 + brakes * 0.5));
      s.pitch *= Math.exp(-dt * 0.05);
    } else {
      s.gearContact = false;
      s.gearCompression = 0;
      s.bellyStrike = true;
      const bellyDrag = Math.min(Math.abs(s.vx), 1.8 * dt);
      s.vx -= Math.sign(s.vx) * bellyDrag;
      s.pitchRate *= Math.exp(-dt * 0.7);
    }
  } else {
    s.onGround = false;
    s.gearContact = false;
    s.gearCompression = Math.max(0, (s.gearCompression ?? 0) - dt * 1.8);
  }

  s.throttle = throttle;
  s.elevator = elevator;
  s.flaps = flaps;
  s.brakes = brakes;
  s.gearDown = gearDown;
  s.rpm = propulsion.rpm;
  s.enginePowerW = propulsion.enginePowerW;
  s.propulsivePowerW = propulsion.propulsivePowerW;
  s.simulationTime += dt;
  s.angleOfAttack = alpha;
  s.airspeed = airspeed;
  s.stallWarning = airspeed > 12 && alpha > 0.22;
  s.liftCoefficient = cl;
  s.lift = lift;
  s.drag = drag;
  s.thrust = thrust;
  s.loadFactor = lift / (mass * gravity);

  for (const key of ["x", "altitude", "vx", "vy", "pitch", "pitchRate", "rpm",
    "angleOfAttack", "airspeed", "stallSeverity", "enginePowerW", "propulsivePowerW", "liftCoefficient", "lift",
    "drag", "thrust", "loadFactor", "gearCompression", "touchdownImpactG",
    "maxTouchdownSinkRate"]) {
    if (!Number.isFinite(s[key])) throw new Error(`Non-finite simulation state: ${key}`);
  }
  return s;
}

export function createSimulationClock(step = FIXED_DT, maxFrameTime = 0.1, maxSteps = 12) {
  let accumulator = 0;
  return {
    advance(frameTime, update) {
      accumulator += clamp(frameTime, 0, maxFrameTime);
      let steps = 0;
      while (accumulator >= step && steps < maxSteps) {
        update(step);
        accumulator -= step;
        steps += 1;
      }
      if (steps === maxSteps && accumulator >= step) accumulator = 0;
      return { steps, alpha: accumulator / step };
    },
    reset() { accumulator = 0; }
  };
}
