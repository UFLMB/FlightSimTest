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

- Native Three.js scene with runway, apron, hangars, terrain silhouettes, sky lighting and clouds.
- Original procedural C172S-inspired airframe with lofted airfoil geometry, separate pilot-controlled surfaces, fixed tricycle gear, cockpit glazing and six-pack instrument panel; no third-party aircraft mesh is redistributed.
- External chase camera and a first-person cockpit camera with a six-pack instrument panel.
- Direct pilot inputs: elevator (W/S), aileron (A/D), rudder (Q/E), throttle (Shift/Ctrl), flaps (F), fixed landing gear, wheel brakes (Space).
- Fixed-step 120 Hz, six-axis state representation and provisional force/moment dynamics.

## Important limitations

This is a visual and systems integration foundation, not yet a complete or validated flight simulator. Aerodynamic coefficients, propeller performance, control derivatives, ground handling, working cockpit instrumentation, weather, terrain and aircraft systems require further implementation and calibration against authoritative C172S references. The current aircraft mesh is original procedural geometry, not an externally sourced asset. The cockpit view now includes a first-pass six-pack instrument cluster, yokes, seats, pedals and visible cabin glazing; instrument behaviour and the remaining aircraft systems are still incomplete.

All aircraft control inputs are pilot commanded. The environment may apply wind and atmospheric conditions, but there is no autonomous pilot, auto-takeoff or auto-landing.
