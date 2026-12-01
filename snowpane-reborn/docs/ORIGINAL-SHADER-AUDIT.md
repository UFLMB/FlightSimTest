# Original Snowpane 1.4.1.0 — shader and rendering audit

Date: 2026-12-01  
Evidence: embedded HLSL text recovered from strings in the user-provided `Schneefenster.dll`. This is a binary-level inspection, not a C# decompilation.

## Confirmed rendering pipeline

The embedded shader text shows a Direct3D 11 renderer built around several composited render layers:

1. **GPU snow simulation** — a compute shader updates the flake buffer. The dispatch uses 256 threads per group (`[numthreads(256, 1, 1)]`). It updates only the active prefix of the particle order list and compacts visible particles into four draw lists.
2. **Four flake draw categories** — near sharp, far sharp, far blurred, and near blurred. The lists are generated separately so near/far depth and blur quality can be controlled independently.
3. **Window/taskbar occlusion mask** — rounded-rectangle coverage is rendered into a mask. It is used both to hide flakes behind windows and to determine where flakes can land.
4. **Snow accumulation pass** — pile geometry is rendered from per-edge pile data and a height texture. The data includes window z-order rank, support endpoints, corner radius, scale and maximum pile height.
5. **Debris/sprite pass** — separate sprite data represents falling snow clumps and powder puffs, with velocity-based motion blur and window occlusion.
6. **Resolve/composite** — the full-resolution main layer is combined with half-resolution far-blur and near-blur layers using premultiplied alpha. The resolve shader applies a global opacity factor.

## Simulation details visible in shader source

- Wind is sampled from a time-history buffer; the comments describe a moving weather front and curl-noise turbulence.
- Particle motion includes gravity, quadratic air resistance, terminal velocity, flutter and rotation.
- Particle state records position, velocity, size, fall speed, phase, rotation, depth limit, seed, snow habit, shape, activation/fade state and accumulation attachment state.
- Four snow habits are explicitly named: aggregate, rime, dendrite and graupel.
- Snow can be caught by window-edge/taskbar piles. A caught flake can remain briefly attached and move with its supporting window before fading.
- The simulation uses a shared desktop-space model across monitors. Per-monitor view offsets are projected into the common wind-front coordinate system.
- Window occlusion is depth-aware: far flakes behind the window plane are hidden; flakes at the reference plane can land on window-edge piles.
- The shader comments explicitly describe frame-rate-independent fade-step rounding.
- The snow rendering includes depth-of-field blur, motion blur, atmospheric tinting, shape textures, dithering and a floor cutoff at the taskbar edge.

## Offline preview shader

The assembly also contains a synthetic desktop shader used by an offline renderer. It draws a gradient desktop, stylized windows and a taskbar, with light cloud/dusk texture and vignette. This is separate from the live desktop/window capture path and should not be mistaken for the actual Windows desktop compositor.

## Shader resource inventory

Embedded HLSL resource names observed in the assembly:

- `Shaders.Common.hlsl`
- `Shaders.FlakeTypes.hlsl`
- `Shaders.FlakeSim.hlsl`
- `Shaders.Flakes.hlsl`
- `Shaders.Mask.hlsl`
- `Shaders.Piles.hlsl`
- `Shaders.Sprites.hlsl`
- `Shaders.Resolve.hlsl`
- `Shaders.Composite.hlsl`
- `Shaders.Desktop.hlsl`
- `Shaders.Spike.hlsl`

Compiled shader resources are also present in the assembly, including compute, vertex and pixel shader binaries.

## Reproduction implications

A faithful Reborn renderer should not replace this with a single flat particle layer. The binary evidence supports a multi-pass GPU design with:

- depth-separated near/far flakes;
- independent half-resolution blur layers;
- a rounded window/taskbar mask;
- window-edge accumulation and attached flakes;
- debris/powder sprites;
- a premultiplied-alpha resolve stage.

The shader text does **not** by itself reveal all C# resource bindings, buffer allocation sizes, update scheduling, window enumeration logic, or settings defaults. Those still require managed-code decompilation and runtime comparison.

## Confidence boundary

This document records behavior and data structures directly visible in embedded shader strings. Some comments are German and have been translated/paraphrased for this audit. No original C# source has been recovered yet, and no claim of a successful rebuild or runtime parity is made.
