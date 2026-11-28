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
- Original procedural high-wing single-engine aircraft geometry inspired by the C172 layout; it is not a licensed or dimensionally certified C172S model.
- External chase camera and basic cockpit camera.
- Direct pilot inputs: elevator (W/S), aileron (A/D), rudder (Q/E), throttle (Shift/Ctrl), flaps (F), landing gear (G), wheel brakes (Space).
- Fixed-step 120 Hz, six-axis state representation and provisional force/moment dynamics.

## Important limitations

This is a visual and systems integration foundation, not yet a complete or validated flight simulator. Aerodynamic coefficients, propeller performance, control derivatives, ground handling, cockpit instruments, weather, terrain and aircraft systems require further implementation and calibration against authoritative C172S references. The current aircraft mesh is original procedural geometry, not an externally sourced asset. The cockpit camera is a first-pass view, not yet a complete instrument panel.

All aircraft control inputs are pilot commanded. The environment may apply wind and atmospheric conditions, but there is no autonomous pilot, auto-takeoff or auto-landing.
