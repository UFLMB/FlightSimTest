import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, stepFlightModel, createSimulationClock, FIXED_DT } from "../../src/simulation2d/flight-model.js";
import { C172S } from "../../src/aircraft/c172s-config.js";
import { stepPropulsion } from "../../src/aircraft/propulsion.js";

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

test("state and aerodynamic telemetry remain finite during a full-power run", () => {
  let state = createInitialState();
  for (let i = 0; i < 1200; i++) state = stepFlightModel(state, { throttle: 1, elevator: 0.15 }, {}, FIXED_DT);
  for (const key of ["x", "altitude", "vx", "vy", "pitch", "pitchRate", "rpm", "angleOfAttack", "airspeed", "stallSeverity", "liftCoefficient", "lift", "drag", "thrust", "loadFactor", "gearCompression"]) assert.ok(Number.isFinite(state[key]), key);
});

test("fixed-step clock advances in deterministic increments", () => {
  const clock = createSimulationClock();
  let steps = 0;
  const result = clock.advance(1 / 30, () => steps++);
  assert.equal(steps, 4);
  assert.equal(result.steps, 4);
});

test("controls are clamped to their physical input ranges", () => {
  const state = stepFlightModel(createInitialState(), { throttle: 4, elevator: -4, brakes: 3 }, {}, FIXED_DT);
  assert.equal(state.throttle, 1);
  assert.equal(state.elevator, -1);
  assert.equal(state.brakes, 1);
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
  for (let i = 0; i < 120 * 60; i++) state = stepFlightModel(state, { throttle: 1, elevator: 0.5 }, {}, FIXED_DT);
  assert.equal(state.onGround, false);
  assert.ok(state.altitude > 10, `expected a positive climb, got ${state.altitude} m`);
});

test("high positive angle of attack triggers stall warning and post-stall lift reduction", () => {
  const highAoA = { ...createInitialState(), altitude: 500, vx: 30, pitch: 0.5, onGround: false };
  const state = stepFlightModel(highAoA, { throttle: 0.3, elevator: 0 }, {}, FIXED_DT);
  assert.equal(state.stallWarning, true);
  assert.ok(state.stallSeverity > 0);
  assert.ok(state.liftCoefficient < 1.5);
});

test("stall severity decays when angle of attack returns below the warning threshold", () => {
  const recovering = { ...createInitialState(), altitude: 500, vx: 30, pitch: 0, stallSeverity: 0.8, onGround: false };
  const state = stepFlightModel(recovering, {}, {}, FIXED_DT);
  assert.ok(state.stallSeverity < recovering.stallSeverity);
  assert.equal(state.stallWarning, false);
});

test("steady wind changes air-relative speed and headwind drag", () => {
  const stillAir = stepFlightModel({ ...createInitialState(), altitude: 100, vx: 40, onGround: false }, {}, {});
  const headwind = stepFlightModel({ ...createInitialState(), altitude: 100, vx: 40, onGround: false }, {}, { windX: -10 });
  assert.ok(headwind.airspeed > stillAir.airspeed);
  assert.ok(headwind.vx < stillAir.vx);
});

test("gust input changes aerodynamic response", () => {
  const base = { ...createInitialState(), altitude: 100, vx: 30, onGround: false };
  const calm = stepFlightModel(base, {}, {});
  const gust = stepFlightModel(base, {}, { gustX: -8, gustY: 2 });
  assert.ok(gust.airspeed > calm.airspeed);
  assert.notEqual(gust.lift, calm.lift);
});

test("touchdown is detected and reports sink rate and impact load", () => {
  const descending = { ...createInitialState(), altitude: 0.02, vx: 24, vy: -2.5, onGround: false, gearDown: true };
  const state = stepFlightModel(descending, { throttle: 0, elevator: 0 }, {}, FIXED_DT);
  assert.equal(state.onGround, true);
  assert.equal(state.touchdown, true);
  assert.equal(state.gearContact, true);
  assert.ok(state.touchdownImpactG > 1);
  assert.ok(state.maxTouchdownSinkRate > 0);
});

test("brakes reduce runway rollout speed more than an unbraked rollout", () => {
  const rollout = { ...createInitialState(), vx: 30, onGround: true, altitude: 0 };
  const free = stepFlightModel(rollout, { throttle: 0, brakes: 0 }, {}, FIXED_DT);
  const braked = stepFlightModel(rollout, { throttle: 0, brakes: 1 }, {}, FIXED_DT);
  assert.ok(braked.vx < free.vx);
});

test("C172S landing gear remains extended even if a retract command is supplied", () => {
  const airborne = { ...createInitialState(), altitude: 100, vx: 35, onGround: false };
  const state = stepFlightModel(airborne, { gearDown: false }, {}, FIXED_DT);
  assert.equal(C172S.landingGear.type, "fixed");
  assert.equal(state.gearDown, true);
  assert.equal(state.gearContact, false);
  assert.equal(state.bellyStrike, false);
});

test("C172S baseline uses traceable 172S reference values", () => {
  assert.equal(C172S.identity.model, "Cessna 172S Skyhawk SP");
  assert.equal(C172S.engine.ratedPowerHp, 180);
  assert.equal(C172S.engine.maxRpm, 2700);
  assert.ok(Math.abs(C172S.geometry.wingAreaM2 - 16.16) < 0.01);
  assert.equal(C172S.limits.neverExceedKias, 163);
  assert.equal(C172S.referencePerformance.climbRateSeaLevelFpm, 730);
});

test("C172S fixed-pitch propeller reaches the published static RPM band", () => {
  const result = stepPropulsion(700, 1, 0, 1.225, 8);
  assert.ok(result.rpm >= C172S.propeller.staticRpmMin);
  assert.ok(result.rpm <= C172S.propeller.staticRpmMax);
  assert.ok(result.thrust > 0);
});

test("fixed-pitch propeller RPM rises with airspeed at constant full throttle", () => {
  const staticRun = stepPropulsion(2350, 1, 0, 1.225, 8);
  const fastRun = stepPropulsion(2350, 1, 55, 1.225, 8);
  assert.ok(fastRun.rpm > staticRun.rpm);
  assert.ok(fastRun.rpm <= C172S.engine.maxRpm);
});

test("propulsive thrust responds to throttle and forward airspeed", () => {
  const staticFullPower = stepPropulsion(2350, 1, 0, 1.225, 8);
  const staticIdle = stepPropulsion(2350, 0, 0, 1.225, 8);
  const cruisePower = stepPropulsion(2650, 1, 55, 1.225, 8);
  assert.ok(staticFullPower.thrust > staticIdle.thrust);
  assert.equal(staticIdle.thrust, 0);
  assert.ok(cruisePower.thrust < staticFullPower.thrust);
  assert.ok(cruisePower.enginePowerW > 0);
});
