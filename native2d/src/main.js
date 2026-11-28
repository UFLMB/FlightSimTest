import { createInitialState, stepFlightModel, createSimulationClock, KNOTS_PER_MPS, FEET_PER_METRE } from "./simulation2d/flight-model.js";
import { classifyFlightPhase, FLIGHT_PHASES } from "./simulation2d/flight-phase.js";
import { createRenderer } from "./render2d/renderer.js";
import "./style.css";

const renderer = createRenderer(document.querySelector("#flight-canvas"));
const clock = createSimulationClock();
let state = createInitialState();
let previousState = state;
let paused = false;
let flightPhase = FLIGHT_PHASES.GROUND;
let lastTime = performance.now();
const controls = { throttle: 0, elevator: 0, flaps: 0, brakes: 0, gearDown: true };
const environment = { windX: 0, windY: 0 };
const byId = (id) => document.getElementById(id);
const throttleInput = byId("throttle");
const elevatorInput = byId("elevator");
const brakesInput = byId("brakes");
const flapsInput = byId("flaps");

function setThrottle(value) {
  controls.throttle = Math.max(0, Math.min(1, value));
  throttleInput.value = String(controls.throttle);
  byId("throttle-value").textContent = `${Math.round(controls.throttle * 100)}%`;
}
function setElevator(value) {
  controls.elevator = Math.max(-1, Math.min(1, value));
  elevatorInput.value = String(controls.elevator);
  byId("elevator-value").textContent = `${Math.round(controls.elevator * 100)}%`;
}
function setFlaps(degrees) {
  const angle = Math.max(0, Math.min(30, degrees));
  controls.flaps = angle / 30;
  flapsInput.value = String(angle);
  byId("flaps-value").textContent = `${angle}°`;
}
function setBrakes(value) {
  controls.brakes = Math.max(0, Math.min(1, value));
  brakesInput.value = String(controls.brakes);
  byId("brakes-value").textContent = `${Math.round(controls.brakes * 100)}%`;
}
function setGear(down) {
  controls.gearDown = Boolean(down);
  byId("gear-button").textContent = controls.gearDown ? "GEAR DOWN" : "GEAR UP";
  byId("gear-button").setAttribute("aria-pressed", String(controls.gearDown));
}
function reset() {
  state = createInitialState();
  previousState = state;
  setThrottle(0);
  setElevator(0);
  setFlaps(0);
  setBrakes(0);
  setGear(true);
  paused = false;
  byId("pause-button").textContent = "Ⅱ  Pause";
  flightPhase = FLIGHT_PHASES.GROUND;
  clock.reset();
  lastTime = performance.now();
}
throttleInput.addEventListener("input", (event) => setThrottle(Number(event.target.value)));
elevatorInput.addEventListener("input", (event) => setElevator(Number(event.target.value)));
brakesInput.addEventListener("input", (event) => setBrakes(Number(event.target.value)));
flapsInput.addEventListener("input", (event) => setFlaps(Number(event.target.value)));
byId("gear-button").addEventListener("click", () => setGear(!controls.gearDown));
byId("reset-button").addEventListener("click", reset);
byId("pause-button").addEventListener("click", () => {
  paused = !paused;
  byId("pause-button").textContent = paused ? "▶  Resume" : "Ⅱ  Pause";
  clock.reset();
  lastTime = performance.now();
});

const keys = new Set();
window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", " "].includes(event.key)) event.preventDefault();
  keys.add(event.key.toLowerCase());
  if (event.repeat) return;
  if (event.key === " ") byId("pause-button").click();
  if (event.key.toLowerCase() === "r") reset();
  if (event.key.toLowerCase() === "g") setGear(!controls.gearDown);
  if (event.key.toLowerCase() === "f") setFlaps((Math.round(controls.flaps * 3) + 1) % 4 * 10);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

function readKeyboard() {
  if (keys.has("w")) setThrottle(controls.throttle + 0.006);
  if (keys.has("s")) setThrottle(controls.throttle - 0.006);
  if (keys.has("arrowup")) setElevator(controls.elevator + 0.012);
  if (keys.has("arrowdown")) setElevator(controls.elevator - 0.012);
}
function updateInstruments() {
  const airspeed = Math.hypot(state.vx - environment.windX, state.vy - environment.windY);
  const knots = Math.round(airspeed * KNOTS_PER_MPS);
  byId("airspeed").textContent = String(knots);
  byId("airspeed-bar").style.width = `${Math.min(100, knots / 160 * 100)}%`;
  byId("altitude").textContent = String(Math.round(state.altitude * FEET_PER_METRE));
  byId("vertical-speed").textContent = String(Math.round(state.vy * FEET_PER_METRE * 60));
  byId("pitch").textContent = (state.pitch * 180 / Math.PI).toFixed(1);
  byId("rpm").textContent = String(Math.round(state.rpm));
  byId("gear-status").textContent = state.gearDown ? "DOWN" : "UP";
  flightPhase = classifyFlightPhase(state, flightPhase);
  byId("flight-phase").textContent = flightPhase.replaceAll("-", " ").toUpperCase();
  byId("gear-contact").textContent = state.bellyStrike ? "BELLY STRIKE" : state.gearContact ? "CONTACT" : "CLEAR";
  byId("gear-status").style.color = state.bellyStrike ? "#ff8e83" : "#e5f5fb";
  byId("view-status").textContent = state.onGround ? "ON RUNWAY" : "AIRBORNE";
  byId("ground-distance").innerHTML = `DIST&nbsp; ${Math.round(state.x)} M`;
  byId("stall-alert").hidden = !state.stallWarning;
}
function interpolateState(a, b, alpha) {
  const mixed = { ...b };
  for (const key of ["x", "altitude", "vx", "vy", "pitch", "pitchRate", "rpm", "flaps", "gearCompression"]) {
    mixed[key] = a[key] + (b[key] - a[key]) * alpha;
  }
  return mixed;
}
function frame(now) {
  const elapsed = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  let alpha = 1;
  if (!paused) {
    readKeyboard();
    const timing = clock.advance(elapsed, (dt) => {
      previousState = state;
      state = stepFlightModel(state, controls, environment, dt);
    });
    alpha = timing.alpha;
  }
  renderer.render(interpolateState(previousState, state, alpha));
  updateInstruments();
  requestAnimationFrame(frame);
}
setThrottle(0);
setElevator(0);
setFlaps(0);
setBrakes(0);
setGear(true);
requestAnimationFrame(frame);
