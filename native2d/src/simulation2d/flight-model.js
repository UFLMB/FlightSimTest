// SI units throughout. 2D side-view model only: no roll, yaw or lateral dynamics.
export const FIXED_DT = 1 / 120;
export const KNOTS_PER_MPS = 1.943844492;
export const FEET_PER_METRE = 3.280839895;

export function createInitialState() {
  return {
    x: 0, altitude: 0, vx: 0, vy: 0,
    pitch: 0, pitchRate: 0,
    throttle: 0, elevator: 0, flaps: 0,
    rpm: 700, onGround: true, simulationTime: 0,
    // Derived aerodynamic telemetry; never used as visual-only substitutes.
    angleOfAttack: 0, airspeed: 0, stallSeverity: 0,
    stallWarning: false, liftCoefficient: 0, lift: 0,
    drag: 0, thrust: 0, loadFactor: 0
  };
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function stepFlightModel(previous, controls = {}, environment = {}, dt = FIXED_DT) {
  if (!(dt > 0) || !Number.isFinite(dt)) throw new RangeError("dt must be a positive finite number");

  const s = { ...previous };
  const throttle = clamp(controls.throttle ?? s.throttle, 0, 1);
  const elevator = clamp(controls.elevator ?? s.elevator, -1, 1);
  const flaps = clamp(controls.flaps ?? s.flaps, 0, 1);
  // Gust components are additive to the steady wind and can be supplied by a
  // deterministic environment model or a test scenario.
  const windX = (environment.windX ?? 0) + (environment.gustX ?? 0);
  const windY = (environment.windY ?? 0) + (environment.gustY ?? 0);
  const density = environment.airDensity ?? 1.225;
  const mass = environment.mass ?? 1043;
  const gravity = 9.80665;
  const wingArea = 16.2;
  const meanChord = 1.49;

  const airVx = s.vx - windX;
  const airVy = s.vy - windY;
  const airspeed = Math.hypot(airVx, airVy);
  const flightPath = airspeed > 0.5 ? Math.atan2(airVy, airVx) : 0;
  const alpha = clamp(s.pitch - flightPath, -0.55, 0.65);
  const qbar = 0.5 * density * airspeed * airspeed;

  // Approximate C172-class lift curve. Beyond the critical AoA, lift falls
  // progressively instead of being held at an artificial minimum.
  const stallAngle = 0.28;
  const linearCL = 5.2 * alpha + 0.75 * flaps;
  const preStallCL = clamp(linearCL, -1.5, 1.5);
  const postStallFactor = alpha > stallAngle
    ? Math.max(0.25, 1 - 2.8 * (alpha - stallAngle))
    : 1;
  const cl = preStallCL * postStallFactor;
  const cd = 0.032 + (cl * cl) / (Math.PI * 0.78 * 5.8) + 0.035 * flaps;
  const lift = qbar * wingArea * cl;
  const drag = qbar * wingArea * cd;

  // Stall severity has a short aerodynamic response lag to avoid an abrupt
  // binary transition and to make recovery observable in deterministic tests.
  const stallTarget = clamp((alpha - 0.22) / (0.42 - 0.22), 0, 1);
  const stallBlend = 1 - Math.exp(-dt / 0.35);
  s.stallSeverity += (stallTarget - (s.stallSeverity ?? 0)) * stallBlend;

  // C172-class propeller approximation; thrust falls with forward airspeed.
  const thrust = throttle * 2350 * clamp(1 - airspeed / 105, 0.25, 1);
  const thrustX = thrust * Math.cos(s.pitch);
  const thrustY = thrust * Math.sin(s.pitch);
  const gamma = flightPath;
  const liftX = -Math.sin(gamma) * lift;
  const liftY = Math.cos(gamma) * lift;
  const dragX = airspeed > 0.1 ? -(airVx / airspeed) * drag : 0;
  const dragY = airspeed > 0.1 ? -(airVy / airspeed) * drag : 0;

  let fx = thrustX + liftX + dragX;
  let fy = thrustY + liftY + dragY - mass * gravity;

  // Elevator authority, static pitch stability, pitch-rate damping and a
  // modest nose-down tendency once a positive-AoA stall develops.
  const stallNoseDown = s.stallSeverity * 0.24;
  const pitchMoment = qbar * wingArea * meanChord *
    (0.18 * elevator - 0.72 * alpha - 0.55 * s.pitchRate - stallNoseDown);
  const pitchAcceleration = pitchMoment / 1350;

  if (s.onGround && s.altitude <= 0.02) {
    fy = Math.max(fy, 0);
    fx -= Math.sign(s.vx) * Math.min(Math.abs(s.vx) * 85, 180);
    if (s.vx < 0.05 && fx < 0) fx = 0;
  }

  s.vx += (fx / mass) * dt;
  s.vy += (fy / mass) * dt;
  s.pitchRate += pitchAcceleration * dt;
  s.pitch += s.pitchRate * dt;
  s.x += s.vx * dt;
  s.altitude += s.vy * dt;

  if (s.altitude <= 0) {
    s.altitude = 0;
    if (s.vy < 0) s.vy = 0;
    if (s.onGround) {
      s.vy = 0;
      s.pitchRate *= Math.exp(-0.2 * dt);
      s.pitch *= Math.exp(-0.05 * dt);
    }
    s.onGround = true;
  } else {
    s.onGround = false;
  }

  s.throttle = throttle;
  s.elevator = elevator;
  s.flaps = flaps;
  const targetRpm = 700 + throttle * 1900;
  s.rpm += (targetRpm - s.rpm) * (1 - Math.exp(-2.8 * dt));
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
    "angleOfAttack", "airspeed", "stallSeverity", "liftCoefficient", "lift",
    "drag", "thrust", "loadFactor"]) {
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
