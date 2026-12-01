# Architecture

## Application boundary

Snowpane Reborn lives entirely under `snowpane-reborn/`. It is independent of the existing FlightSimTest application and its `flightpane/` and `native2d/` directories.

## Initial prototype

- .NET 8 Windows Forms host.
- One transparent topmost overlay window per display.
- Win32 extended styles: layered, transparent, tool window and no-activate.
- GDI+ particle drawing for the first functional prototype.

The GDI+ renderer is deliberately temporary. It allows the overlay/window behavior to be validated before the GPU renderer is introduced.

## Target architecture

- C# / .NET Windows desktop application.
- Direct3D 11 renderer with project-owned HLSL shaders.
- Win32 window enumeration, position tracking, taskbar detection and foreground/fullscreen detection.
- Fixed-step deterministic particle and accumulation simulation.
- Per-monitor DPI-aware coordinate handling.
- Explicit performance governor for battery and low-power conditions.

## Constraints

- No telemetry, tracking, accounts, advertisements or subscriptions.
- All application features are free.
- Use original code and original/licensed assets only. Do not copy proprietary binaries, source code or artwork from the original Snowpane.
- Store publication and code-signing may have external costs; this does not change the free feature policy.
