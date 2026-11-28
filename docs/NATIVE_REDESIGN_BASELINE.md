# Native Three.js simulator — redesign baseline

## Product decision

The native Three.js implementation is the intended final simulator. The original Scratch **Flight Simulator 3D v2.8** remains preserved as an independent fallback/reference. Do not replace the default Pages deployment until the native build passes the release gates below.

## Preserve

- Original Scratch `.sb3` source and its existing validated packaging workflow on `main`.
- Cessna 172 GLB and its CC BY 4.0 attribution record.
- CC0 surface texture assets and their attribution/source notes.
- Modular Three.js implementation: flight, aircraft, world, weather, HUD and gyro controller.
- Procedural aircraft fallback and automated regression tests.

## Verified baseline issues

1. **Collision tunnelling:** the flight model described collision as swept, but queried only the post-step endpoint. Fast movement could skip narrow obstacles.
2. **Terrain authority mismatch:** the visible terrain added a procedural micro-height displacement that `terrainHeightAt` did not include. The renderer and landing/collision physics therefore did not describe exactly the same surface.
3. **Mobile control fallback:** the touch-stick handler queried `.stick-base` / `#stick-knob`, but the active HTML contained a gyro visual instead. If device orientation was unavailable or permission denied, there was no working pitch/bank touch fallback.
4. **Incomplete fidelity:** the flight model is explicitly a lightweight six-degree-of-freedom-inspired model, not a calibrated C172 model. Engine/propeller performance, trim, control-system forces and aircraft-specific stability need measured/reference data before tuning.
5. **Release separation:** native branch and Scratch `main` are divergent. Do not merge the branch wholesale; integrate the native app only after the acceptance gates.

## Target architecture

- `core/`: fixed-step simulation clock, deterministic update ordering, lifecycle and telemetry.
- `flight/`: aircraft-independent rigid-body integration, atmosphere, wind and force/moment interfaces.
- `aircraft/`: aircraft configuration data, aerodynamic coefficients, engine/propeller, control geometry, mass/inertia and damage limits.
- `world/`: terrain source of truth, airport/runway/taxiway, scenery, spatial collision queries and navigation environment.
- `input/`: normalized control axes and device adapters (keyboard, gamepad, touch stick, gyro); device adapters must never write physics state directly.
- `camera/`: cockpit, chase, tower and cinematic cameras, each with explicit horizon/attitude behavior.
- `instruments/`: instrument models driven from simulation state, with units and calibration documented.
- `audio/`: engine RPM/load, propeller, wind, switches, touchdown and environmental sound.
- `ui/`: flight deck, setup, pause, accessibility, mobile layouts and diagnostics.
- `assets/`: versioned/licensed assets with attribution and load validation.
- `tests/`: unit tests, scenario/regression tests and browser/device smoke tests.

The existing code need not be moved into this layout in one risky operation. Introduce boundaries incrementally and preserve import compatibility until each migration is tested.

## Work sequence

### Phase 0 — Baseline and integrity
- Preserve Scratch and native branch history.
- Record branch/commit identity, asset licenses, build output and current automated tests.
- Run CI on the native branch and add browser smoke checks before production promotion.

### Phase 1 — Correctness and input safety
- Fix swept collision, terrain/render/physics agreement and mobile direct-touch fallback.
- Add regression tests for thin obstacles, terrain boundaries, touchdown, take-off, gyro denial and pointer cancellation.
- Ensure all controls reset safely on pointer cancellation, window blur and page visibility changes.

### Phase 2 — Simulation core and C172 data
- Separate fixed-step clock and input mapping from the aerodynamic model.
- Replace scattered global constants with a versioned aircraft configuration.
- Implement and validate mass properties, trim, lift/drag curves, propeller thrust, engine response, control effectiveness, stall/spin behavior and ground effect using credible C172 reference data.
- Keep SI units internally; convert only at instrument/UI boundaries.

### Phase 3 — World and airport
- Make one terrain surface definition authoritative for rendering, runway elevation, wheel contact and collision.
- Add spatially indexed swept collision for terrain, buildings, trees and airport objects.
- Improve airport geometry, markings, taxi routing, runway lighting, navigation aids and weather interactions.

### Phase 4 — Cockpit, cameras and instruments
- Make cockpit camera, seat position, field of view and instrument visibility coherent.
- Replace decorative gauges with instruments driven by validated simulation state.
- Add camera modes and controls consistently across desktop and mobile.

### Phase 5 — Audio, atmosphere and traffic
- Add licensed/original sound with distance, RPM, load and wind response.
- Add cloud/visibility/weather layers and staged traffic only after simulation performance is stable.

### Phase 6 — Performance and release
- Profile desktop and mobile separately; set adaptive render scale, shadow budgets, LOD and asset streaming from measurements.
- Add browser automation for load, start, controls, camera, crash/restart and resize.
- Release only when all mandatory gates pass.

## Release gates

- Original Scratch source hash and Scratch Pages workflow remain unchanged by native development.
- Native install/build and all unit tests pass on CI.
- No uncaught browser errors or failed required asset loads in desktop and mobile smoke tests.
- Keyboard, touch joystick and gyro all work; denied/unavailable gyro still leaves touch steering usable.
- Take-off, climb, coordinated turn, stall recovery, approach, landing, hard landing and collision scenarios pass repeatable tests.
- Physics terrain, rendered terrain, runway and touchdown surface agree within a documented tolerance.
- Performance is measured on a desktop baseline and a representative mobile device; target budgets are documented before optimization.
- Attribution is complete and no unlicensed asset/audio is introduced.

## Engineering rules

- Do not delete an existing subsystem until dependency/reference search and replacement tests are complete.
- Do not tune C172 performance from guessed values; keep uncertain parameters explicit and traceable.
- Keep simulation timestep independent from render frame rate.
- Keep physics deterministic for a fixed input/weather sequence wherever practical.
- Every bug fix receives a regression test.
- The Scratch fallback remains deployable until native release approval.
