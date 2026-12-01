# Development milestones

**Priority rule:** reproduce the original Snowpane's observable features and behavior first. Do not spend time on Reborn-only extras until the parity checklist is implemented and validated.

## P0 – Reference and parity specification
- [ ] Capture the original app's complete settings/UI and behavior reference.
- [ ] Document every original feature, default, toggle, interaction and edge case.
- [ ] Record visual references for snowfall layers, accumulation, window movement and weather.
- [ ] Separate confirmed original behavior from assumptions.
- [x] Audit original managed-binary metadata, PDB document inventory and embedded shader pipeline.

## P1 – Core visual and desktop behavior
- [ ] Realistic near / middle / far snowfall, including behind-window depth behavior.
- [ ] Click-through overlay that does not steal focus.
- [ ] Snow accumulation on window top edges and taskbar.
- [ ] Correct window occlusion, z-order and movement tracking.
- [ ] Snow slides, breaks into clumps and falls when windows move or shake.

## P2 – Original automatic behavior and controls
- [ ] Match original settings, labels, defaults and tray/menu behavior.
- [ ] Pause safely in fullscreen games and videos.
- [ ] Battery-saving behavior and frame pacing.
- [ ] Natural weather mode, including changing wind and precipitation, to the extent confirmed in the original.
- [ ] Multi-monitor and mixed-DPI support.

## P3 – Original optional character
- [ ] Recreate the snow-shovelling character behavior with original artwork and animation.
- [ ] Match its original interactions with accumulated snow.

## P4 – Parity validation
- [ ] Side-by-side comparison against the original on the same Windows setup.
- [ ] Verify every reference feature and setting.
- [ ] Windows 10/11, mixed refresh rate, mixed-DPI and multiple-display tests.
- [ ] Performance comparison and regression tests.
- [ ] Do not call parity complete until the checklist is verified.

## P5 – Reborn additions (only after P4)
- [ ] Snowstorms, frost and ice effects beyond the original.
- [ ] Additional weather presets and quality options.
- [ ] Further optimization and accessibility options.

## P6 – Packaging and release
- [ ] Installer and clean uninstall.
- [ ] Signing and release packaging.
- [ ] Final Windows 10/11 acceptance tests.
