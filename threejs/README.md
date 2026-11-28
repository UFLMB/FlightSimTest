# FlightSimTest — native Three.js foundation

This is an isolated native WebGL/Three.js application under active development. It does not replace the original Scratch project and is not deployed to GitHub Pages.

## Run locally

```sh
npm install
npm run dev
```

Build verification:

```sh
npm run build
```

## Current milestone

- Native Three.js scene with marked runway thresholds and designators, taxiway center/edge lines, apron stands, detailed hangars, terminal/control tower, terrain silhouettes, sky lighting and clouds.
- Original procedural C172S-inspired airframe with lofted airfoil geometry, separate pilot-controlled surfaces, fixed tricycle gear, cockpit glazing and six-pack instrument panel; no third-party aircraft mesh is redistributed.
- External chase camera and a first-person cockpit camera with a six-pack instrument panel.
- Direct pilot inputs: elevator (W/S), aileron (A/D), rudder (Q/E), throttle (Shift/Ctrl), flaps (F), fixed landing gear, wheel brakes (Space), battery master (M), magnetos (I), starter (hold X).\n- Integrated simplified IO-360-L2A-style engine and electrical model: pilot-commanded start, 2700 RPM limit, fuel flow/quantity, oil pressure/temperature, 24 V battery, 28.2 V alternator bus and battery charge/discharge.
- Fixed-step 120 Hz, six-axis state representation and provisional force/moment dynamics.
- Calibrated dial input ranges for the six primary instruments; POH reference airspeed arcs and powerplant limits are documented as C172S reference data.
- Pilot-operated engine/electrical controls: M battery master, N alternator, I magnetos, hold X starter. The engine is not auto-started.

## Important limitations

This is a visual and systems integration foundation, not yet a complete or validated flight simulator. Aerodynamic coefficients, propeller performance, control derivatives, ground handling, weather, terrain, and more detailed aircraft systems require further implementation and calibration against authoritative C172S references. The six cockpit dial needles now use defined display ranges (ASI 0–200 kt, attitude ±60°, altimeter 0–10,000 ft, turn coordinator ±6°/s, heading 0–360°, VSI ±2,000 ft/min). The engine/electrical model is an intentionally simplified systems approximation, not an engine manufacturer's performance model. The current aircraft mesh is original procedural geometry, not an externally sourced asset. The cockpit view now includes a first-pass six-pack instrument cluster, yokes, seats, pedals and visible cabin glazing; the six primary needles now respond to simulated airspeed, attitude, altitude, turn rate, heading and vertical speed; the instrument scales are still illustrative rather than calibrated or certified.

Reference limits used: ASI white arc 40–85 KIAS, green arc 48–129 KIAS, yellow arc 129–163 KIAS, red line 163 KIAS; IO-360-L2A maximum rated speed 2700 RPM; 24 V main battery and 28 V / 60 A alternator. Engine/charging dynamics remain simplified approximations, and no certified flight-performance claim is made.

All aircraft control inputs are pilot commanded. The environment may apply wind and atmospheric conditions, but there is no autonomous pilot, auto-takeoff or auto-landing.
