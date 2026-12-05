# FlightSimTest — Technical Specification

## Product direction

FlightSimTest is being rebuilt as a genuine browser-based flight simulator, starting with a **2D side-view simulation** and evolving into a high-quality 3D simulator. The first aircraft is a Cessna 172-class single-engine piston aircraft. The 2D phase is a deliberate simulation foundation, not a throwaway mock-up.

The Scratch project `Flight Simulator 3D v2.8.sb3` and the existing production Pages experience on `main` are protected. Current user-directed work happens on `FS_swissandoridnocopy`; `main` and the original Scratch project remain protected. Release/deployment still requires explicit user approval. The older native implementation branches are historical references only.

This is educational/entertainment software, not certified flight-training equipment.

## 1. Product and simulation principles

- Aircraft motion is calculated from forces, moments and state integration; never scripted by visual transforms.
- Simulation and rendering are separate. The renderer consumes snapshots and cannot modify authoritative physics state.
- SI units are used internally: metres, seconds, kilograms, radians, newtons, pascals and kelvin.
- Physics uses a fixed timestep independent of render frame rate.
- Aircraft parameters are versioned configuration data with units, sources and calibration notes.
- Input devices map to the same control-command interface.
- Visual quality can scale by device; simulation fidelity and timestep do not scale with FPS.
- The initial 2D side view models the longitudinal plane only. It must not be described as a complete 6DOF flight model.

## 2. Phase 1 — 2D side-view simulator

### 2.1 Coordinate and state contract

Use a local 2D world frame:
- X: forward along the runway, metres.
- Y: altitude, metres, positive upward.
- Positive pitch: nose-up, radians.
- Positive vertical velocity: climb, metres/second.

The authoritative longitudinal state contains:
- forward position and altitude;
- forward and vertical velocity;
- pitch angle and pitch rate;
- aircraft mass and fuel state;
- engine RPM / throttle state;
- elevator and flap positions;
- ground-contact state.

The 2D model intentionally excludes lateral translation, heading changes, roll, yaw and sideslip. Those are added in the later 3D phase.

### 2.2 Forces and moments

The initial longitudinal model includes:
- gravity;
- engine/propeller thrust, dependent on throttle and airspeed;
- lift derived from dynamic pressure, wing area and a nonlinear lift coefficient;
- drag derived from dynamic pressure and a drag polar;
- pitch moment from elevator/control effectiveness and aerodynamic damping;
- runway contact, simplified damped fixed-gear struts, rolling resistance and controllable wheel braking;\n- touchdown event, sink-rate and impact-load telemetry; retractable-aircraft belly-strike handling is reserved for a future aircraft configuration;
- derived flight-phase telemetry for ground, takeoff roll, climb, cruise, descent, approach, flare, rollout, stall and belly strike;
- wind along the runway, so airspeed and groundspeed remain distinct.

Angle of attack is derived from pitch and the air-relative velocity vector. The lift curve must include a maximum-lift region and a stall/post-stall response. A hard speed cutoff or a throttle-to-speed shortcut is not acceptable. The first coefficient model is a documented approximation to be calibrated against traceable C172-class reference data.

The first version is a longitudinal point-mass/rotational approximation with explicit pitch dynamics. It is not a full six-degree-of-freedom rigid body. Its assumptions must be visible in the documentation and tests.

### 2.3 Pilot controls

Initial controls:
- throttle;
- elevator / pitch input;
- flaps;
- brakes.

Keyboard and touch controls use the same command layer. Input handling is not embedded in physics calculations. Control limits and response rates are configurable.

**Pilot authority is mandatory:** no automatic takeoff, climb, cruise, turn, descent, flare or landing; no hidden AI pilot or control-assist law may issue or alter aircraft commands. The pilot commands the aircraft. The environment independently controls only weather/atmospheric/world state and applies its physical effects. The 2D stage exposes only the controls representable in its longitudinal model; for the selected fixed-gear C172S, landing-gear retraction is not a pilot control. It must not pretend to simulate aileron, rudder, roll or yaw. The 3D stage must expose pilot-operated aileron, rudder, elevator, throttle, trim, flaps, brakes, landing gear and the systems appropriate to the selected aircraft equipment. Any future autopilot would require an explicit product decision and must never be silently enabled.

The deterministic controller used by automated tests is test infrastructure only. It must not be active in ordinary gameplay.

### 2.4 2D presentation

Use Canvas 2D for the initial lightweight side-view renderer. Show:
- aircraft silhouette and attitude;
- horizon / sky and ground;
- runway and a bounded test environment;
- altitude and airspeed cues;
- climb/descent and pitch;
- essential engine/control indicators;
- a compact HUD with clearly labelled units.

The canvas is only a presentation surface. It must not be the source of simulation values. Camera tracking and screen scaling are separate from world coordinates.

### 2.5 Instruments

Instrument values derive from the simulation snapshot:
- airspeed (air-relative, clearly distinguished from groundspeed);
- altitude;
- vertical speed;
- pitch;
- engine RPM / throttle;
- flap setting.

Any filtering or instrument lag is explicit and separate from authoritative physics.

### 2.6 Fixed-step simulation

- Initial physics timestep: 1/120 s.
- Rendering uses interpolation between the previous and current physics snapshots.
- Clamp excessive elapsed time and cap catch-up steps.
- Pause freezes simulation time; resume resets wall-clock accumulation.
- Scenario tests use deterministic initial conditions and control inputs.
- Physics must behave consistently at different render frame rates.

### 2.7 2D acceptance scenarios

Test and record tolerances for:
1. stationary aircraft with engine off;
2. throttle increase and takeoff roll;
3. rotation and liftoff at a plausible airspeed;
4. climb and level-flight trim;
5. throttle reduction and descent;
6. stall onset and recovery;
7. approach, flare, touchdown, fixed-gear strut compression, braking and rollout;
8. headwind / tailwind effects on airspeed versus groundspeed;
9. flap changes and braking.

Tests must cover numerical bounds, finite state values, deterministic stepping and ground-contact stability. The scenario tests now verify progressive positive-AoA stall indication, post-stall lift reduction, headwind drag response, gust-driven aerodynamic changes, touchdown detection, sink-rate/impact reporting, fixed-gear retention, stronger braking response and the derived normal-flight phase sequence. These are regression checks for model behaviour, not validation against certified or measured C172 flight data. The current landing-gear model is intentionally simplified and is not a validated suspension or tyre model. A successful build alone is not acceptance.

## 3. Architecture

Keep simulation modules independent of DOM and Canvas APIs.

Proposed initial structure:

```text
src/
  app/                 Bootstrap and lifecycle
  core/                Fixed-step clock, units, config, diagnostics
  simulation2d/        Longitudinal state, forces, integrator, snapshots
  aircraft/
    config/            Versioned C172-class data
    aerodynamics/      Lift, drag, stall and pitch coefficients
    propulsion/        Engine and propeller approximation
    systems/           Controls, fuel and flaps
    landing-gear/      Ground contact, rolling and braking
  environment/         Atmosphere and runway wind
  world2d/             Side-view runway and environment data
  render2d/            Canvas renderer and camera
  instruments/         Derived instrument readings
  input/               Keyboard, gamepad and touch mapping
  ui/                  HUD, menus and settings
tests/
  unit/
  scenarios/
  browser/
docs/
  FLIGHTSIMTEST_TECHNICAL_SPEC.md
  physics-conventions.md
  aircraft-data-sources.md
  test-matrix.md
```

Use JavaScript ES modules and Vite inside the isolated `native2d/` application directory. Preserve the repository-root package scripts and all original Scratch packaging files. The first phase does not need Three.js or WebGL. Add Three.js only when the project enters the 3D upgrade phase.

## 4. Phase 2 — Strengthen the 2D flight model

Calibrate the longitudinal model against a single, explicitly selected C172 variant. Record sources and confidence for mass, wing area, engine/propeller performance, control limits and published speeds. Do not mix aircraft variants silently.

Improve:
- lift/drag curves and post-stall behaviour;
- progressive stall warning/severity, post-stall lift reduction and recovery response;
- pitch stability and control response;
- engine/propeller response and fuel burn;
- centre-of-gravity and payload effects where the 2D model can represent them;
- landing gear, suspension, tyre friction and touchdown;
- wind, gusts and controlled turbulence; the current model accepts steady wind and additive gust components, but does not yet include a time-varying weather/gust generator;
- instrument accuracy and lag.

Only advance when the acceptance scenarios are repeatable and stable.

## 5. Phase 3 — Upgrade to 3D

Extend the simulation model rather than replacing it with animation:
- add lateral position and velocity;
- add roll, yaw, angular rates and full attitude;
- introduce a documented right-handed 3D world/body coordinate convention;
- implement a 6DOF rigid-body model with inertia tensor and quaternion attitude;
- add aileron, rudder, sideslip, coordinated turns and full aerodynamic surfaces;
- add 3D aircraft, cockpit and external cameras using Three.js;
- retain the same control-command, aircraft-configuration, environment and instrument interfaces where valid.

The 2D model remains available as a lightweight training/debug mode if it continues to be useful. Model-axis corrections belong in the visual root, never in the physics state.

## 6. Phase 4 — High-quality 3D world

Build a bounded airport and terrain first, then expand:
- runway, taxiways, apron and terrain;
- PBR materials, calibrated lighting and shadows;
- sky, clouds, weather and visibility;
- LOD, spatial indexing and asset streaming;
- cockpit interaction and spatial audio.

Rendered runway/terrain and collision surfaces must share the same authoritative geometry/data.

## 7. PC and mobile quality targets

Desktop target: high visual quality and a measured 60 FPS target on the agreed reference class of hardware where feasible. Mobile target: adaptive 30–60 FPS depending on device, GPU and thermal constraints.

Quality profiles may adjust render resolution, shadows, LOD, vegetation, particles and cloud complexity. They must never change physics timestep or simulation fidelity. Mobile receives a dedicated touch layout; gyro is optional, not mandatory.

## 8. Assets, licensing and loading

Every reused model, texture, sound and environment asset must be checked for:
- source and licence;
- redistribution and commercial-use rights;
- attribution requirements;
- physical scale and axis orientation;
- file size and runtime suitability.

The old C172 model may be reused only after inspection. Visual asset reuse does not imply reuse of the old flight model. Loading progress must reflect actual required asset work, not a fabricated timer.

## 9. Delivery and release gates

**Phase 0 — Foundation:** branch protection, conventions, asset inventory and test harness.  
**Phase 1 — 2D playable core:** Canvas side view, fixed-step clock, longitudinal physics and controls.  
**Phase 2 — 2D calibration:** stable takeoff, climb, cruise, stall, approach and landing scenarios.  
**Phase 3 — 3D physics and rendering:** lateral/rotational dynamics, Three.js aircraft and cameras.  
**Phase 4 — 3D world and visual quality:** airport, terrain, lighting, weather and LOD.  
**Phase 5 — Systems and content:** navigation, audio, detailed cockpit and aircraft systems.  
**Phase 6 — Mobile adaptation:** touch, adaptive rendering, memory and thermal testing.  
**Phase 7 — Release candidate:** regression, browser/device, performance and accessibility review.

Each phase requires relevant tests and a verification report. No production merge or GitHub Pages deployment occurs without explicit user approval.

## 10. Repository safeguards

- Keep `main` and the Scratch `.sb3` project unchanged during development.
- Develop only on the user-selected `FS_swissandoridnocopy` branch until release approval.
- Keep historical native branches as references; do not merge them wholesale.
- Make focused, recoverable commits and identify exact changed files.
- Reuse code only after inspection and tests.
- Do not claim a test passed unless it was actually run.

## 11. Immediate implementation order

1. Establish the 2D coordinate, unit and state contracts.
2. Create the Vite + Canvas 2D application shell on the rewrite branch.
3. Implement a deterministic fixed-step clock.
4. Implement a testable longitudinal physics module with no DOM dependency.
5. Add a side-view debug renderer and basic instruments.
6. Add automated unit and scenario tests before tuning the aircraft.
7. Calibrate the model using a traceable C172 variant and recorded sources.

**Definition of success:** a reproducible 2D side-view flight simulation in which aircraft motion, instruments and environment all derive from one authoritative physical state, with a clean architectural path to full 3D.