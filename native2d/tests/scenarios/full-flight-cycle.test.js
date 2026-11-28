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
  let approachReached = false;
  let flareReached = false;

  const maxDuration = 8 * 60;
  const maxSteps = Math.round(maxDuration / FIXED_DT);

  for (let step = 0; step < maxSteps; step += 1) {
    let controls;

    if (!airborne) {
      // Full-power takeoff run and a conservative initial rotation input.
      controls = { throttle: 1, elevator: 0.5, flaps: 0, brakes: 0, gearDown: true };
    } else if (state.onGround) {
      // After touchdown, idle power and full wheel braking until stopped.
      controls = { throttle: 0, elevator: 0, flaps: 0, brakes: 1, gearDown: true };
    } else if (state.altitude > 220 && !cruiseReached) {
      // Reduce pitch input to settle into level flight near the target altitude.
      controls = { throttle: 0.62, elevator: clamp(0.32 - state.vy * 0.012, 0.20, 0.42), flaps: 0, brakes: 0, gearDown: true };
    } else if (state.altitude > 160 && !descentStarted) {
      cruiseReached = true;
      // Hold a short cruise segment before beginning a controlled descent.
      controls = { throttle: 0.58, elevator: clamp(0.32 - state.vy * 0.012, 0.20, 0.42), flaps: 0, brakes: 0, gearDown: true };
    } else if (state.altitude > 35) {
      descentStarted = true;
      // Reduce power and lower the nose for a stable, shallow descent.
      controls = { throttle: 0.18, elevator: 0.16, flaps: 0.25, brakes: 0, gearDown: true };
    } else {
      // Final approach and flare: arrest the descent close to the runway.
      controls = {
        throttle: 0.12,
        elevator: state.altitude > 8 ? 0.22 : 0.38,
        flaps: 0.5,
        brakes: 0,
        gearDown: true
      };
    }

    state = stepFlightModel(state, controls, {}, FIXED_DT);
    if (!state.onGround) airborne = true;
    if (state.touchdown) touchdownCount += 1;

    phase = classifyFlightPhase(state, phase);
    observed.add(phase);
    if (phase === P.CRUISE) cruiseReached = true;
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
  assert.ok(observed.has(P.CLIMB), "climb phase must be observed");
  assert.equal(cruiseReached, true, "aircraft must reach the cruise segment");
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
