# FlightSimTest — Technical Specification
## Native Three.js rewrite foundation

**Status:** approved design baseline  
**Product direction:** physically grounded flight simulator  
**Rendering target:** high-quality desktop, adaptive mobile  
**Reference aircraft:** Cessna 172 class single-engine piston aircraft  
**Runtime:** browser / Three.js / WebGL 2  
**Production protection:** the Scratch version on `main` remains unchanged until an explicitly accepted release.

---

## 1. Product definition and non-goals

FlightSimTest is a browser-based flight simulator. Aircraft motion must be produced by a simulation model, not by scripted transforms or visual animation. The initial release is a focused single-aircraft experience: preflight/start state, taxi, takeoff, climb, cruise, maneuvering, descent, approach and landing at a controllable airport.

The first milestone is not a global photorealistic world or a large aircraft collection. It is a trustworthy, measurable flight model with a coherent aircraft, runway, cockpit instruments and repeatable scenarios. World scale and visual scope expand only after this vertical slice is validated.

The simulator is educational/entertainment software, not certified training equipment. Published aircraft performance and handling data are calibration references; no claim of real-world flight training certification is made.

## 2. Technical decisions

- Three.js is the presentation layer; it is not the physics engine.
- JavaScript ES modules and Vite provide the application/build structure.
- WebGL 2 is the initial graphics baseline.
- Simulation uses SI units internally: metres, seconds, kilograms, radians, newtons, pascals and kelvin.
- Simulation runs at a fixed 120 Hz initial target, independent of render FPS.
- Render interpolation displays the most recent two simulation states.
- Physics uses a documented right-handed coordinate convention and quaternions for attitude.
- All aircraft-specific parameters live in versioned configuration data, not scattered constants.
- The Scratch project and existing production Pages deployment are protected.
- The existing native Three.js branch is retained as a read-only reference; this rewrite starts from a clean branch based on `main`.

## 3. Coordinate systems and simulation contract

### 3.1 World coordinates

Use a right-handed world frame with:
- X: east
- Y: up
- Z: south (north is negative Z)

All world positions are metres in a local simulation frame. Geographic coordinates, when introduced, are converted at the world/navigation boundary and never used directly in rigid-body integration.

### 3.2 Aircraft body frame

Use a documented aircraft body frame:
- Xb: forward
- Yb: right
- Zb: down

The implementation must define and test every conversion between world, body, aerodynamic-surface and Three.js frames. Three.js model-axis corrections belong in an aircraft visual-root transform, not in the physics state.

### 3.3 Authoritative state

The simulation owns position, orientation, linear velocity, angular velocity, mass properties, control positions, engine state and environmental state. Rendering, instruments, audio and HUD consume read-only snapshots. UI controls submit commands through the input/control layer; they do not mutate physics objects directly.

## 4. Simulation core

### 4.1 Fixed-step clock

- Fixed physics step: 1/120 s initially.
- Accumulate real elapsed time and execute zero or more fixed steps.
- Clamp extreme frame-time accumulation and cap catch-up steps to avoid a spiral of death.
- Pause freezes simulation time; resume resets wall-clock accumulation.
- Simulation speed changes, if added, scale simulation time explicitly.
- Record deterministic scenario inputs and state snapshots for reproducible regression tests.

### 4.2 Rigid-body dynamics

The flight model is a six-degree-of-freedom rigid body. It integrates translational and rotational motion from the sum of forces and moments.

Required state:
- world position and attitude quaternion;
- body/world linear velocity;
- body angular velocity;
- mass, centre of gravity and inertia tensor;
- accumulated forces and moments.

Initial integration may use a stable semi-implicit method with explicit documentation. Quaternion integration must be normalized safely. The inertia tensor and centre-of-gravity treatment must be physically consistent; simplified diagonal inertia is acceptable only when documented and validated for the reference aircraft.

### 4.3 Force and moment pipeline

Each simulation step follows a stable order:
1. Read pilot controls and aircraft system state.
2. Sample atmosphere and wind at the aircraft/surface locations.
3. Compute local air-relative velocity.
4. Compute aerodynamic forces and moments per surface.
5. Compute propulsion and propeller effects.
6. Compute landing-gear and ground-contact forces.
7. Add gravity and other enabled forces.
8. Integrate rigid-body state.
9. Resolve contacts/constraints and validate state bounds.
10. Publish an immutable simulation snapshot.

Force contributors are separate modules and expose debug telemetry.

## 5. Aerodynamics

Aerodynamics are calculated from local air-relative flow, not ground speed.

For each lifting/control surface, define:
- position relative to centre of gravity;
- reference area and chord;
- orientation/incidence;
- lift and drag coefficient curves;
- side-force behaviour where applicable;
- control effectiveness;
- stall and post-stall behaviour.

The model computes dynamic pressure, angle of attack and sideslip. Lift, drag and side force are applied at the surface location so that the resulting moments emerge from the force arm.

The initial model must include:
- nonlinear lift curve and maximum lift behaviour;
- drag polar including induced drag;
- stall onset and post-stall lift/drag;
- control-surface deflection effects;
- elevator, aileron and rudder authority;
- flap effects;
- sideslip and stability derivatives;
- rate damping where supported by the selected aerodynamic model.

A simple lift equation with a hard speed cutoff is explicitly insufficient. The first implementation may be a calibrated coefficient/derivative model rather than CFD, but its assumptions and limitations must be recorded and scenario-tested.

## 6. Propulsion

The initial aircraft uses a piston engine and fixed-pitch propeller model appropriate to the selected C172 configuration.

Model:
- throttle and engine response;
- RPM and available power;
- propeller thrust as a function of RPM, airspeed and blade characteristics;
- propeller efficiency;
- fuel flow and remaining fuel;
- engine start/stop and failure states as later scope;
- torque reaction, P-factor and spiralling slipstream when relevant.

Propeller forces and moments act at their actual application point. A throttle-to-speed shortcut is prohibited.

## 7. Mass properties and fuel

Aircraft configuration defines empty mass, payload stations, fuel tank locations, centre of gravity limits and inertia data. Loading changes total mass and centre of gravity. Fuel burn changes mass and may shift centre of gravity based on tank geometry.

Out-of-envelope loading must be visible to the user and handled consistently. Mass properties are recalculated at controlled points, not ad hoc in the render loop.

## 8. Flight controls and aircraft systems

Controls:
- elevator, aileron and rudder;
- flaps;
- elevator trim;
- throttle and mixture where implemented;
- brakes and nose-wheel steering;
- starter/ignition and fuel controls in later preflight scope.

Control inputs pass through configurable axis mapping, dead zones, sensitivity curves, limits and actuator response. Control surfaces have physical deflection limits and response rates.

Aircraft systems are stateful and provide data to both simulation and cockpit instruments. The initial scope prioritizes flight-critical systems; electrical, avionics and detailed failures are staged later.

## 9. Landing gear and ground handling

Landing gear is a distinct contact/force subsystem:
- wheel contact against the same authoritative runway/terrain surface used by visuals;
- suspension travel and damping;
- tyre normal and friction forces;
- braking and steering;
- rolling resistance;
- touchdown impulse/loads and bounce behaviour.

The first implementation must avoid tunnelling at normal operating speeds. Contact tests cover runway seams, terrain boundaries, touchdown and takeoff transitions. Visual runway height and collision height must come from the same source of truth.

## 10. Atmosphere and weather

Initial atmosphere uses a documented standard-atmosphere approximation with altitude-dependent pressure, temperature and density. Wind is a vector field with direction, speed and optional gust/turbulence components. Airspeed and groundspeed are distinct quantities.

Weather stages:
1. clear atmosphere and steady wind;
2. gusts and controlled turbulence;
3. visibility, cloud and precipitation visuals;
4. weather effects on aircraft systems/icing only if a validated model is added.

Weather visuals must never imply physical effects that the simulation does not model.

## 11. Aircraft configuration and reference data

The C172-class aircraft is the first reference platform. Before implementation, select a specific variant/year and collect a traceable parameter set: dimensions, wing area, mass range, CG envelope, control limits, engine/propeller data, published speeds and performance tables.

Each parameter records its unit, source, confidence and whether it is measured, published or tuned. Calibration changes are versioned. Do not silently mix specifications from different C172 variants.

The existing aircraft GLB may be reused only after checking geometry, scale, axes, cockpit visibility, material quality and its licence/attribution. Visual model reuse does not imply reuse of the previous flight model.

## 12. Instruments and cockpit

Instrument readings are derived from simulation state and aircraft sensors:
- indicated airspeed (including a documented approximation for pitot/static errors if implemented);
- attitude;
- pressure altitude;
- vertical speed;
- heading;
- turn coordination;
- engine RPM and engine parameters;
- fuel quantity.

Do not display true airspeed as indicated airspeed under the same label. Instrument filtering/lag must be explicit and separate from authoritative physics state. Cockpit switches and levers issue commands through aircraft systems.

## 13. World, airport and terrain

The first world is a bounded, well-tested flight area with one runway and basic taxi/apron geometry. Terrain collision and rendered terrain share one height source. Runway dimensions, elevation, slope, surface material and friction are data-driven.

World expansion uses tiled/chunked terrain and spatial indexing. Object density, vegetation and building detail are controlled by LOD and visibility. Large-world streaming is deferred until the local flight area is stable.

## 14. Navigation

Initial scope:
- position and altitude;
- heading and track;
- GPS-style coordinates;
- waypoints and a simple route display.

Later scope:
- VOR/NDB receivers;
- ILS localizer and glideslope;
- radio frequency management;
- flight planning and IFR procedures.

Navigation data, instrument data and map display must share a single source of truth.

## 15. Rendering and quality management

Three.js rendering is isolated from simulation. The renderer supports physically based materials, calibrated lighting, tone mapping, shadows and environment effects within browser limits.

Quality profiles: Low, Medium, High, Ultra and Auto. Auto adjusts render resolution, shadow map size, shadow distance, LOD, vegetation density, particle count and cloud complexity. It must not change simulation frequency or physics fidelity.

Desktop target is 60 FPS on the agreed reference class of hardware where feasible. Mobile target is adaptive 30–60 FPS depending on device thermals and GPU. These are targets to measure, not guarantees. Dynamic resolution has minimum/maximum bounds and hysteresis to avoid oscillation.

## 16. Input and camera

Input abstraction supports keyboard, mouse, Gamepad API, supported joystick/gamepad axes, touch and optional device orientation. Browser permission and secure-context restrictions are handled explicitly.

Mobile controls receive a dedicated touch layout with throttle, primary axes, rudder, brakes and camera controls. Gyroscope is optional and never the only way to fly.

Camera modes: cockpit, external chase, orbit and free camera. Camera transforms never feed back into physics.

## 17. Audio

Web Audio-based spatial audio supports engine RPM/load, propeller, wind, gear, tyre/runway, cockpit controls, warnings and environment. Audio parameters are driven by simulation snapshots. All assets require documented redistribution/use rights and attribution where required.

## 18. Asset pipeline and loading

An asset manifest records path, type, size, licence, attribution, required/optional status and loading dependencies. Loading progress is based on actual completed required work; it must not be a fabricated timer. Errors identify the failed asset and provide a safe fallback where possible.

Textures and geometry are compressed/optimized for browser delivery. Dispose GPU resources when streamed objects leave the active world.

## 19. Proposed source structure

```text
src/
  app/                 Application bootstrap and lifecycle
  core/                Clock, events, configuration, diagnostics
  simulation/          Fixed-step simulation and state snapshots
  physics/             Rigid body, integrator, contacts
  aircraft/
    config/             Versioned aircraft data
    aerodynamics/       Surfaces, coefficient curves, stability
    propulsion/         Engine and propeller
    systems/            Controls, fuel, electrical (staged)
    landing-gear/       Wheels, suspension, braking
  environment/          Atmosphere, wind and weather
  world/                Terrain, airport, runway and spatial index
  navigation/           GPS, waypoints, route and radio nav (staged)
  rendering/             Three.js renderer, materials, lighting, LOD
  camera/                Camera modes
  input/                 Keyboard, gamepad, touch and gyro
  cockpit/               Instruments and cockpit interaction
  audio/                 Spatial audio and aircraft sound
  ui/                    Menus, HUD, settings and loading
  assets/                Manifest and loaders
tests/
  unit/
  integration/
  scenarios/
  browser/
docs/
  FLIGHTSIMTEST_TECHNICAL_SPEC.md
  physics-conventions.md
  aircraft-data-sources.md
  test-matrix.md
```

## 20. Test and validation strategy

### Unit tests
- coordinate transforms and quaternion integration;
- unit conversions;
- atmosphere and wind;
- aerodynamic coefficient curves;
- engine/propeller output;
- mass and centre-of-gravity calculations;
- contact/friction model;
- instrument derivations.

### Scenario tests
- stationary engine-off aircraft;
- engine start and taxi;
- takeoff roll and rotation;
- climb and level flight;
- coordinated turn;
- approach and flare;
- touchdown and rollout;
- crosswind takeoff/landing;
- stall entry and recovery;
- fuel burn and CG shift.

Each scenario records initial conditions, control inputs, expected ranges and tolerances. Tests should detect regressions in energy, stability, acceleration, climb, stall and landing behaviour.

### Browser/device tests
- desktop Chrome and a second supported desktop browser;
- keyboard and gamepad;
- mobile touch and orientation permission;
- resize/orientation changes;
- context loss and asset load failure;
- frame-time, memory and thermal-duration observations.

No phase is accepted based on a successful build alone. The phase requires relevant tests and a recorded verification report.

## 21. Delivery phases and acceptance gates

**Phase 0 — Foundation:** branch, technical conventions, asset/licence inventory, test harness.  
Gate: clean build/test baseline and no production changes.

**Phase 1 — Simulation core:** fixed clock, coordinate transforms, rigid body and force pipeline.  
Gate: numerical stability and deterministic unit/scenario tests.

**Phase 2 — C172 flight model:** aerodynamics, propulsion, controls, mass properties and gear.  
Gate: repeatable takeoff, cruise, manoeuvre, stall and landing scenarios within documented calibration tolerances.

**Phase 3 — Playable vertical slice:** one airport, one aircraft, camera, PC input and core cockpit instruments.  
Gate: complete flight from cold/ready state to landing without physics/render divergence.

**Phase 4 — World and visual quality:** terrain, airport assets, lighting, shadows, clouds and LOD.  
Gate: visual/physics surface agreement and measured desktop performance.

**Phase 5 — Weather and navigation:** wind, turbulence, waypoints and route display.  
Gate: consistent air/ground data and scenario verification.

**Phase 6 — Audio, UI and loading:** cockpit interactions, settings, loading progress and licensed audio.  
Gate: correct state binding and failure handling.

**Phase 7 — Mobile adaptation:** touch, optional gyro, adaptive rendering and memory controls.  
Gate: device testing with no simulation-rate dependence on FPS.

**Phase 8 — Release candidate:** regression, browser/device, performance and accessibility review.  
Gate: explicit user acceptance before any production merge/deployment.

## 22. Repository and release protection

- `main` remains the Scratch production baseline.
- `native-threejs-pre-parity-backup` and `laptop-performance-stability-phase14` remain historical references.
- `native-rewrite-foundation` is the clean rewrite branch, created from `main`.
- Do not merge the previous native implementation wholesale.
- Reuse old code/assets only after individual review, tests and licence verification.
- Do not delete the Scratch `.sb3` file or change its production entry point.
- Every change states exact files and purpose; every milestone has a recoverable commit.
- No deployment to GitHub Pages until the release gates pass and the user explicitly approves the release.

## 23. Immediate next implementation sequence

1. Record coordinate, unit and simulation-state contracts in separate developer documents.
2. Inventory available aircraft and environment assets, verify licences and physical scale.
3. Set up a minimal Vite + Three.js application shell on this branch without replacing Scratch entry points.
4. Add a test harness and diagnostics before implementing forces.
5. Implement fixed-step clock and rigid-body state with tests.
6. Add a debug visualizer for axes, velocity, angular velocity, forces and centre of gravity.
7. Only then implement the first aerodynamic surfaces.

**Definition of success:** a measurable and reproducible flight simulation whose visual presentation, aircraft systems, instruments and environment all derive from one coherent simulation state.
