# Development milestones

## M1 – Windows overlay prototype
- [x] Isolated application folder and project.
- [x] Borderless transparent overlay on each connected display.
- [x] Click-through and no-activate window styles.
- [x] Basic animated depth-layered snow particles.
- [x] System-tray pause/resume, intensity presets and exit controls.
- [x] Windows CI restore/build passes.
- [ ] Verify overlay interaction on Windows 10 and Windows 11 hardware.
- [ ] Confirm behavior with mixed-DPI and mixed-resolution displays.

## M2 – Snow renderer
- [ ] Replace prototype GDI+ drawing with a GPU renderer (Direct3D 11).
- [ ] Near / middle / far particle layers, wind, turbulence and intensity controls.
- [ ] Frame pacing and adaptive quality.

## M3 – Snow accumulation
- [ ] Snow on top edges of windows and taskbar.
- [ ] Stable accumulation and melting model.
- [ ] Correct occlusion and z-order handling.

## M4 – Window interaction physics
- [ ] Track top-level window movement and resizing.
- [ ] Snow moves with window surfaces.
- [ ] Sliding, breakup and falling snow clumps.

## M5 – Ole character
- [ ] Original, freely-created character artwork and animation.
- [ ] Snow-clearing behavior that interacts with accumulated snow.

## M6 – Automatic behavior
- [ ] Detect exclusive/fullscreen applications and pause safely.
- [ ] Battery saver and reduced-motion modes.
- [ ] Suspend while the system is locked or displays are asleep.

## M7 – Settings
- [ ] Weather presets, intensity, wind and quality.
- [ ] Per-display controls.
- [ ] Startup and tray controls.

## M8 – Reborn additions
- [ ] Snowstorms, frost and ice effects.
- [ ] Dynamic weather transitions.
- [ ] Advanced accumulation and window interaction.

## M9 – Validation and packaging
- [ ] Windows 10/11 regression tests.
- [ ] Multi-monitor / mixed-DPI tests.
- [ ] Game, video and battery-performance tests.
- [ ] Installer, signing and release packaging.
