import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, stepFlightModel, createSimulationClock, FIXED_DT } from "../../src/simulation2d/flight-model.js";

test("engine-off initial state remains on the runway", () => {
  let state = createInitialState();
  for (let i = 0; i < 120; i++) state = stepFlightModel(state, {}, {}, FIXED_DT);
  assert.equal(state.onGround, true);
  assert.equal(state.altitude, 0);
  assert.ok(Number.isFinite(state.vx));
});

test("throttle produces forward acceleration", () => {
  const initial = createInitialState();
  const next = stepFlightModel(initial, { throttle: 1, elevator: 0 }, {}, FIXED_DT);
  assert.ok(next.vx > initial.vx);
  assert.ok(next.rpm > initial.rpm);
});

test("state remains finite during a short full-power run", () => {
  let state = createInitialState();
  for (let i = 0; i < 1200; i++) state = stepFlightModel(state, { throttle: 1, elevator: 0.15 }, {}, FIXED_DT);
  for (const key of ["x", "altitude", "vx", "vy", "pitch", "pitchRate", "rpm"]) assert.ok(Number.isFinite(state[key]), key);
});

test("fixed-step clock advances in deterministic increments", () => {
  const clock = createSimulationClock();
  let steps = 0;
  const result = clock.advance(1 / 30, () => steps++);
  assert.equal(steps, 4);
  assert.equal(result.steps, 4);
});

test("controls are clamped to their physical input ranges", () => {
  const state = stepFlightModel(createInitialState(), { throttle: 4, elevator: -4 }, {}, FIXED_DT);
  assert.equal(state.throttle, 1);
  assert.equal(state.elevator, -1);
});

test("input state is immutable", () => {
  const initial = createInitialState();
  const before = structuredClone(initial);
  stepFlightModel(initial, { throttle: 0.5, elevator: 0.2 }, {}, FIXED_DT);
  assert.deepEqual(initial, before);
});

test("invalid time steps are rejected", () => {
  assert.throws(() => stepFlightModel(createInitialState(), {}, {}, 0), RangeError);
  assert.throws(() => stepFlightModel(createInitialState(), {}, {}, Number.NaN), RangeError);
});

test("takeoff configuration produces a climb after the takeoff roll", () => {
  let state = createInitialState();
  for (let i = 0; i < 120 * 60; i++) {
    state = stepFlightModel(state, { throttle: 1, elevator: 0.5 }, {}, FIXED_DT);
  }
  assert.equal(state.onGround, false);
  assert.ok(state.altitude > 10, `expected a positive climb, got ${state.altitude} m`);
});
