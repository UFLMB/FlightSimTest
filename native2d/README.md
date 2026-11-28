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
- Progressive positive-AoA stall model with post-stall lift reduction, delayed stall severity and nose-down tendency.
- Steady wind plus externally supplied gust components; air-relative telemetry is distinct from groundspeed.
- Aerodynamic telemetry: angle of attack, airspeed, stall warning/severity, lift coefficient, lift, drag, thrust and load factor.
- Canvas 2D renderer and basic pilot controls.

This is an early development model, not a calibrated aircraft simulation or certified training device. The new stall curve and gust inputs are qualitative approximations, not validated C172 data. Stall onset/recovery, ground contact, engine/propeller performance and control response still require reference-data calibration and broader scenario validation.

## Controls

- W / S: throttle up / down
- Arrow Up / Down: elevator
- Space: pause / resume
- R: reset
- Sliders and buttons: mouse or touch
