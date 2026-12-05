# C172S calibration baseline

## Selected aircraft variant

The first calibrated aircraft is the **Cessna 172S Skyhawk SP**, normal-category configuration, with the Lycoming IO-360-L2A rated at 180 hp and the McCauley 1A170E/JHA7660 fixed-pitch propeller. Do not mix 172R or older 172 data into this configuration.

This is a simulation reference set, not an aircraft operating manual. The POH copy below identifies itself as a duplicate that is not maintained current; it is used only as a public reference for development. It is not a substitute for the current aircraft-specific approved POH/AFM.

## Traceable reference values

| Parameter | Reference | SI / simulator value | Evidence |
|---|---:|---:|---|
| Engine | Lycoming IO-360-L2A | 180 hp = 134.2 kW | FAA TCDS 3A12, Model 172S |
| Engine limit | 2700 rpm | 2700 rpm | FAA TCDS |
| Propeller | McCauley 1A170E/JHA7660 | Fixed pitch | FAA TCDS |
| Propeller diameter | up to 76 in | 1.9304 m | FAA TCDS |
| Static RPM | 2300–2400 rpm | same | FAA TCDS |
| Wing area | 174 ft² | 16.16 m² | C172S POH |
| Mean aerodynamic chord | 58.8 in | 1.4935 m | FAA TCDS |
| Max ramp weight | 2558 lb | 1160.30 kg | FAA TCDS / POH |
| Max takeoff weight | 2550 lb | 1156.66 kg | FAA TCDS / POH |
| Max landing weight | 2550 lb | 1156.66 kg | C172S POH |
| V_A at max normal-category weight | 105 KIAS | 105 KIAS | FAA TCDS |
| V_NO | 129 KIAS | 129 KIAS | FAA TCDS |
| V_NE | 163 KIAS | 163 KIAS | FAA TCDS |
| V_FE | 85 KIAS | 85 KIAS | FAA TCDS |
| Published sea-level maximum speed | 126 kt | 126 KIAS | C172S POH Rev 5 |
| Cruise, 75% power at 8500 ft | 124 kt | 124 KIAS | C172S POH Rev 5 |
| Sea-level climb rate | 730 ft/min | 3.708 m/s | C172S POH Rev 5 |
| Service ceiling | 14,000 ft | 4267.2 m | C172S POH Rev 5 |
| Takeoff ground roll | 960 ft | 292.6 m | C172S POH Rev 5 |
| Takeoff over 50 ft obstacle | 1630 ft | 496.8 m | C172S POH Rev 5 |
| Landing ground roll | 575 ft | 175.3 m | C172S POH Rev 5 |
| Landing over 50 ft obstacle | 1335 ft | 406.9 m | C172S POH Rev 5 |
| Power-off stall, flaps up | 53 KCAS | 53 KCAS | C172S POH Rev 5 |
| Power-off stall, full flaps | 48 KCAS | 48 KCAS | C172S POH Rev 5 |

POH performance figures above are stated at 2550 lb, standard atmosphere, level, hard-surfaced dry runway and zero wind. The POH notes that speed figures include speed fairings and that these add approximately 2 knots. The calibration harness must preserve those conditions when comparing the simulator against the published figures.

## Source register

1. **FAA Type Certificate Data Sheet 3A12, Revision 86, 21 July 2021**, Model 172S, section XII, pages 29–31. Engine, propeller, limits, weights, geometry reference, control surface travel and certification identity.  
   https://s3.amazonaws.com/atp-program-docs/faa/tcds_c172.pdf
2. **Cessna Model 172S Pilot's Operating Handbook / FAA Approved Airplane Flight Manual, part 172SPHUS05, Revision 5, 19 July 2004**, introductory performance specification and general data. Public duplicate; not current and not an operational substitute.  
   https://united-flight.com/wp-content/uploads/2025/09/N5328Y-POH-Cessna-172S.pdf

## First propulsion-model implementation

The engine/propeller subsystem is now separated into `native2d/src/aircraft/propulsion.js` and integrated into the longitudinal force model.

- Full-throttle static RPM target is centred at 2350 RPM, inside the POH's published 2300–2400 RPM range.
- RPM target rises with airspeed for the fixed-pitch propeller and is capped at the published 2700 RPM engine limit.
- Engine shaft power is bounded by the 180 BHP rated-power reference and scaled by throttle, RPM and a simplified density ratio.
- Propulsive power uses a provisional 0.78 transfer factor.
- Static thrust uses a 2350 N prototype anchor retained from the previous prototype force scale; it is **not** a published or measured C172S thrust value.
- At forward speed, thrust is limited by propulsive power divided by true airspeed, with the static thrust limit retained at low speed.

The static RPM band and qualitative response are covered by automated unit tests. This is a first-order fixed-pitch approximation, not an engine/propeller performance-map model. The POH/TCDS do not provide a complete thrust-vs-airspeed map in the cited material, so the 0.78 factor, 65 m/s RPM interpolation scale and 2350 N static-thrust anchor remain provisional. Do not describe the propulsion system as calibrated until it is validated against measured propeller/engine data and the POH performance scenarios.

## Values that are not yet calibrated

The current prototype's aerodynamic coefficients, thrust-vs-airspeed curve, propeller efficiency, engine spool response, pitch stability derivatives, control effectiveness, ground friction, tyre braking, landing-gear dynamics and fuel consumption remain provisional. Published performance figures are validation targets, not permission to tune by guesswork.

The current default scenario mass of 1043 kg is an explicit test loading assumption. It is not the C172S maximum takeoff weight or a claim about standard empty weight. Weight and balance must become a pilot-configurable preflight system before the aircraft model is considered complete.

## Calibration sequence

1. Freeze this aircraft identity and source register.
2. Keep published aircraft facts in a versioned aircraft configuration, not scattered magic numbers.
3. Build isolated reference-condition tests: static thrust/RPM, level flight at the POH cruise point, sea-level climb at max takeoff weight, clean/full-flap stall speeds, and takeoff/landing distances.
4. Tune one subsystem at a time: atmosphere and mass, lift curve, drag polar, propulsion, pitch stability/control, then ground handling.
5. Record each parameter's units, source, confidence, tuned value and test tolerance.
6. Do not mark the model C172S-calibrated until all reference-condition tests pass. Do not call this certified or training-grade.

## Pilot authority and control ownership

FlightSimTest is pilot-operated. No hidden control law, scripted maneuver, automatic takeoff, automatic climb, automatic cruise, automatic descent, automatic flare, automatic landing or AI pilot may alter aircraft controls.

The pilot owns every aircraft command. The environment owns only environmental state such as wind, gusts, atmospheric density/temperature/pressure, visibility, precipitation, lighting and terrain/weather events. Environmental forces act on the aircraft physically; they do not issue pilot control commands.

For the 2D longitudinal stage, the available pilot axes are throttle, elevator, flaps and wheel brakes, with the fixed landing gear permanently extended (no retraction control). This is explicitly a limited 2D subset. The 3D stage must add pilot-operated aileron, rudder, trim and all aircraft systems/controls required by the selected C172S equipment configuration. Keyboard, mouse, touch and gamepad are only input devices feeding the same pilot-command interface.

Automated test scenarios may supply deterministic pilot inputs through a test-only controller. That controller must not ship as an active in-game AI pilot or silently take control during normal play. No autopilot is implemented by default.
