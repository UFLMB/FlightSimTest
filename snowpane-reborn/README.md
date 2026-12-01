# Snowpane Reborn

A free, independent Windows desktop snowfall overlay inspired by the feature set of the original Snowpane. This implementation is written from scratch; it does not include proprietary source code or assets from the original application.

## Current status

**Milestone 1 – functional overlay prototype (Windows CI build enabled)**

- Separate application folder inside `FlightSimTest`.
- Windows Forms transparent, borderless, topmost overlay per display.
- Click-through / no-activate window styles.
- Initial animated depth-layered snowfall.
- System-tray menu with pause/resume, low/normal/high intensity and exit.
- Shared runtime settings across all connected displays.
- GitHub Actions Windows build workflow.
- No changes to the existing FlightSimTest, Flightpane, or native2d files.

This is an early development build, not a feature-complete replacement yet. The initial CI run verified the starter project; the latest tray/settings changes are being built separately.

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
