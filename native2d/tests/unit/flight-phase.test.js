import test from "node:test";
import assert from "node:assert/strict";
import { classifyFlightPhase, FLIGHT_PHASES as P } from "../../src/simulation2d/flight-phase.js";

const airborne = (overrides = {}) => ({
  onGround: false, altitude: 500, vx: 45, vy: 0, throttle: 0.5,
  stallWarning: false, stallSeverity: 0, touchdown: false, bellyStrike: false,
  ...overrides
});

test("flight phase detector identifies the complete normal flight sequence", () => {
  assert.equal(classifyFlightPhase({ onGround: true, vx: 0, throttle: 0 }), P.GROUND);
  assert.equal(classifyFlightPhase({ onGround: true, vx: 18, throttle: 1 }), P.TAKEOFF_ROLL);
  assert.equal(classifyFlightPhase(airborne({ altitude: 40, vy: 3 })), P.CLIMB);
  assert.equal(classifyFlightPhase(airborne({ altitude: 900, vy: 0.2 })), P.CRUISE);
  assert.equal(classifyFlightPhase(airborne({ altitude: 500, vy: -2 })), P.DESCENT);
  assert.equal(classifyFlightPhase(airborne({ altitude: 90, vy: -2 })), P.APPROACH);
  assert.equal(classifyFlightPhase(airborne({ altitude: 5, vy: -1 })), P.FLARE);
  assert.equal(classifyFlightPhase({
    onGround: true, altitude: 0, vx: 22, throttle: 0, touchdown: true
  }, P.FLARE), P.ROLLOUT);
  assert.equal(classifyFlightPhase({ onGround: true, altitude: 0, vx: 0.2, throttle: 0 }), P.GROUND);
});

test("stall and belly-strike states take precedence over normal phase labels", () => {
  assert.equal(classifyFlightPhase(airborne({ stallWarning: true })), P.STALL);
  assert.equal(classifyFlightPhase(airborne({ stallSeverity: 0.8 })), P.STALL);
  assert.equal(classifyFlightPhase({
    onGround: true, vx: 10, throttle: 0, bellyStrike: true
  }), P.BELLY_STRIKE);
});

test("ground movement without a previous airborne phase is not mislabelled as landing rollout", () => {
  assert.equal(classifyFlightPhase({
    onGround: true, vx: 12, throttle: 0
  }, P.GROUND), P.ROLLOUT);
  assert.equal(classifyFlightPhase({
    onGround: true, vx: 12, throttle: 0.8
  }, P.GROUND), P.TAKEOFF_ROLL);
});

test("physics-driven short final transitions through flare, touchdown and rollout", async () => {
  const { createInitialState, stepFlightModel, FIXED_DT } =
    await import("../../src/simulation2d/flight-model.js");
  let state = {
    ...createInitialState(),
    altitude: 12,
    vx: 30,
    vy: -2,
    pitch: 0.1,
    onGround: false,
    gearDown: true
  };
  let phase = classifyFlightPhase(state);
  assert.equal(phase, P.APPROACH);

  let sawFlare = false;
  let sawTouchdown = false;
  let sawRollout = false;
  for (let i = 0; i < 120 * 8 && !state.onGround; i++) {
    state = stepFlightModel(state, {
      throttle: 0, elevator: 0, brakes: 0, gearDown: true
    }, {}, FIXED_DT);
    phase = classifyFlightPhase(state, phase);
    if (phase === P.FLARE) sawFlare = true;
    if (state.touchdown) sawTouchdown = true;
    if (state.onGround && phase === P.ROLLOUT) sawRollout = true;
  }

  assert.equal(state.onGround, true, "aircraft should reach the runway");
  assert.equal(sawFlare, true, "short final should enter flare");
  assert.equal(sawTouchdown, true, "ground contact should register touchdown");
  assert.equal(sawRollout, true, "landing should transition into rollout");
  assert.equal(state.gearContact, true);
});
