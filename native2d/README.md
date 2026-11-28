# FlightSimTest — Native 2D prototype

This is the isolated 2D side-view rewrite workspace. It does not replace or modify the repository-root Scratch packager.

## Run locally

```bash
cd native2d
npm install
npm run dev
```

Open the local Vite URL printed in the terminal.

## Verify

```bash
npm test
npm run build
```

## Current model scope

- Longitudinal side-view dynamics only.
- SI units internally.
- Fixed-step physics at 120 Hz.
- Simplified C172-class lift, drag, thrust and pitch response.
- Runway ground constraint and rolling resistance.
- Canvas 2D renderer and basic pilot controls.

This is an early development model, not a calibrated aircraft simulation or certified training device. In particular, stall, ground contact, engine/propeller performance and control response still require calibration and dedicated scenario validation.

## Controls

- W / S: throttle up / down
- Arrow Up / Down: elevator
- Space: pause / resume
- R: reset
- Sliders and buttons: mouse or touch
