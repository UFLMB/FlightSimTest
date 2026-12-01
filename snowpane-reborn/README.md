# Snowpane Reborn

A free, independent Windows desktop snowfall overlay inspired by the feature set of the original Snowpane. This implementation is written from scratch; it does not include proprietary source code or assets from the original application.

## Current status

**Current phase – original Snowpane parity first**

The first release goal is to reproduce the original application's observable behavior and user experience as closely as possible before adding Reborn-only features. The original app is closed-source, so this project reimplements behavior using original code rather than copying its binaries, private source or protected assets.

The current overlay is only a technical bootstrap and is not yet a faithful clone.

- Separate application folder inside `FlightSimTest`.
- Windows Forms transparent, borderless, topmost overlay per display.
- Click-through / no-activate window styles.
- Initial animated depth-layered snowfall (prototype only).
- Temporary system-tray controls for pause/resume, intensity and exit; these will be aligned with the original app's actual UI and settings.
- Shared runtime settings across all connected displays.
- GitHub Actions Windows build workflow.
- No changes to the existing FlightSimTest, Flightpane, or native2d files.

This is an early development build, not a feature-complete replacement yet. CI validates compilation only; it does not prove visual or behavioral parity.

## Requirements

- Windows 10/11
- .NET 8 SDK (Windows Desktop workload)

## Build

From this directory on Windows:

```powershell
dotnet build .\src\SnowpaneReborn.App\SnowpaneReborn.App.csproj -c Release
dotnet run --project .\src\SnowpaneReborn.App\SnowpaneReborn.App.csproj
```

Right-click the Snowpane Reborn tray icon to pause/resume snowfall, change intensity or exit.

## Roadmap

See [docs/MILESTONES.md](docs/MILESTONES.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
