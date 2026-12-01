# Snowpane Reborn

A free, independent Windows desktop snowfall overlay inspired by the feature set of the original Snowpane. This implementation is written from scratch; it does not include proprietary source code or assets from the original application.

## Current status

**Milestone 1 – initial overlay prototype**

- Separate application folder inside `FlightSimTest`.
- Windows Forms transparent, borderless, topmost overlay per display.
- Click-through / no-activate window styles.
- Initial animated snowfall prototype.
- No changes to the existing FlightSimTest, Flightpane, or native2d files.

This is an early development build, not a feature-complete replacement yet.

## Requirements

- Windows 10/11
- .NET 8 SDK (Windows Desktop workload)

## Build

From this directory on Windows:

```powershell
dotnet build .\src\SnowpaneReborn.App\SnowpaneReborn.App.csproj -c Release
dotnet run --project .\src\SnowpaneReborn.App\SnowpaneReborn.App.csproj
```

Press Escape is intentionally not used because the overlay is click-through. Stop the app from Task Manager or its console process for now.

## Roadmap

See [docs/MILESTONES.md](docs/MILESTONES.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
