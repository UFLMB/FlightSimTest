import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  stepFlightModel,
  FIXED_DT
} from "../../src/simulation2d/flight-model.js";
import {
  classifyFlightPhase,
  FLIGHT_PHASES as P
} from "../../src/simulation2d/flight-phase.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

test("complete deterministic flight: takeoff, climb, cruise, descent, landing and stop", () => {
  let state = createInitialState();
  let phase = classifyFlightPhase(state);
  const observed = new Set([phase]);
  let airborne = false;
  let touchdownCount = 0;
  let rolloutStarted = false;
  let stoppedAfterLanding = false;
  let descentStarted = false;
  let cruiseReached = false;
  let cruiseSteps = 0;
  let approachReached = false;
  let flareReached = false;
  const airborneTrace = [];
  let maxClimbRate = -Infinity;
  const phaseCounts = new Map();

  const maxDuration = 8 * 60;
  const maxSteps = Math.round(maxDuration / FIXED_DT);

  for (let step = 0; step < maxSteps; step += 1) {
    let controls;

    if (!airborne) {
      // Keep takeoff power and rotation input through brief wheel-off hops.
      controls = { throttle: 1, elevator: 0.5, flaps: 0, brakes: 0, gearDown: true };
    } else if (state.onGround) {
      // After a confirmed climb and subsequent touchdown, brake to a full stop.
      controls = { throttle: 0, elevator: 0, flaps: 0, brakes: 1, gearDown: true };
    } else if (state.altitude < 15) {
      // Preserve the takeoff attitude until a positive climb is established.
      controls = { throttle: 1, elevator: 0.5, flaps: 0, brakes: 0, gearDown: true };
    } else if (!cruiseReached || cruiseSteps < 8 / FIXED_DT) {
      // Reduce angle of attack after the initial climb, then hold a stable cruise segment.
      const elevator = clamp(0.12 - (state.angleOfAttack - 0.12) * 2, -0.2, 0.12);
      controls = { throttle: 0.72, elevator, flaps: 0, brakes: 0, gearDown: true };
    } else if (state.altitude > 8) {
      descentStarted = true;
      // Reduce power and lower the nose for a stable, shallow descent.
      controls = { throttle: 0.18, elevator: 0.08, flaps: 0.25, brakes: 0, gearDown: true };
    } else {
      // Final approach and flare: arrest the descent close to the runway.
      controls = {
        throttle: 0.12,
        elevator: state.altitude > 8 ? 0.12 : 0.28,
        flaps: 0.5,
        brakes: 0,
        gearDown: true
      };
    }

    state = stepFlightModel(state, controls, {}, FIXED_DT);
    if (!state.onGround && state.altitude > 1) {
      airborne = true;
      maxClimbRate = Math.max(maxClimbRate, state.vy);
      if (airborneTrace.length < 24) airborneTrace.push({ t: Number(state.simulationTime.toFixed(2)), h: Number(state.altitude.toFixed(2)), vy: Number(state.vy.toFixed(2)), pitch: Number(state.pitch.toFixed(3)), aoa: Number(state.angleOfAttack.toFixed(3)), stall: state.stallWarning, severity: Number(state.stallSeverity.toFixed(2)) });
    }
    if (state.touchdown) touchdownCount += 1;

    phase = classifyFlightPhase(state, phase);
    observed.add(phase);
    phaseCounts.set(phase, (phaseCounts.get(phase) ?? 0) + 1);
    if (phase === P.CRUISE) cruiseReached = true;
    // Measure the required cruise segment from first entering cruise, even if
    // small vertical-rate fluctuations temporarily change the phase label.
    if (cruiseReached && !descentStarted) cruiseSteps += 1;
    if (phase === P.APPROACH) approachReached = true;
    if (phase === P.FLARE) flareReached = true;
    if (state.onGround && touchdownCount > 0 && phase === P.ROLLOUT) rolloutStarted = true;

    if (rolloutStarted && Math.abs(state.vx) < 0.5) {
      stoppedAfterLanding = true;
      break;
    }

    assert.ok(Number.isFinite(state.x) && Number.isFinite(state.altitude) &&
      Number.isFinite(state.vx) && Number.isFinite(state.vy) &&
      Number.isFinite(state.pitch) && Number.isFinite(state.airspeed),
    `non-finite state at simulation step ${step}`);
    assert.ok(state.altitude >= 0, `aircraft penetrated runway at step ${step}`);
  }

  assert.equal(airborne, true, "aircraft must become airborne");
  assert.ok(observed.has(P.TAKEOFF_ROLL), "takeoff roll phase must be observed");
  assert.ok(observed.has(P.CLIMB), `climb phase must be observed; maxVy=${maxClimbRate.toFixed(3)}; phases=${JSON.stringify(Object.fromEntries(phaseCounts))}; earlyAirborne=${JSON.stringify(airborneTrace)}`);
  assert.equal(cruiseReached, true, "aircraft must reach the cruise segment");
  assert.ok(observed.has(P.CRUISE), "cruise phase must be observed");
  assert.equal(descentStarted, true, "aircraft must begin descent");
  assert.equal(approachReached, true, "approach phase must be observed");
  assert.equal(flareReached, true, "flare phase must be observed");
  assert.equal(touchdownCount, 1, "exactly one touchdown must be registered");
  assert.equal(state.gearContact, true, "main gear must contact the runway");
  assert.equal(state.bellyStrike, false, "landing must not produce a belly strike");
  assert.equal(rolloutStarted, true, "landing must transition into rollout");
  assert.equal(stoppedAfterLanding, true, "aircraft must stop after landing");
  assert.ok(state.maxTouchdownSinkRate >= 0, "touchdown sink-rate telemetry must be available");
  assert.ok(state.simulationTime <= maxDuration, "scenario must finish within its time budget");
});
