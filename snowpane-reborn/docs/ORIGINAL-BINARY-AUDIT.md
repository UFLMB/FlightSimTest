# Original Snowpane 1.4.1.0 binary audit

Date: 2026-12-01
Input: user-provided `Assets.zip` (50 MB)

## Verified package facts

- MSIX package identity: `Paneworks.Snowpane`
- Display name: `Snowpane`
- Package version: `1.4.1.0`
- Architecture: x64
- Minimum Windows version in manifest: Windows 10 22H2 / build 19045
- Runtime: .NET 10.0.13 (`Microsoft.NETCore.App` and `Microsoft.WindowsDesktop.App`)
- Main managed assembly: `Schneefenster.dll`
- Core managed assembly: `Schneefenster.Core.dll`
- Matching PDB files are present for both assemblies.
- Native launcher: `Snowpane.exe`

## PDB source-document inventory

The PDB string/document records expose source file names. They do not contain the original source text by themselves.

### Main application
`Program.cs`, `CommandLine.cs`, `D2d.cs`, `EinstellungenFenster.cs`, `Log.cs`, `SchichtFenster.cs`, `Symbole.cs`, `Tipp.cs`, `UiStil.cs`, `UiText.cs`, `Vorschau.cs`, `WetterKachel.cs`, `Zeichnen.cs`, `ZwergMalen.cs`, `LibraryImports.g.cs`, `RegexGenerator.g.cs`, plus generated assembly/global-using files.

### Core library
`Feedback.cs`, `PowerPolicy.cs`, `Rng.cs`, `Settings.cs`, `SimClock.cs`, `SnowSimulation.cs`, `SnowSurface.cs`, `SnowWorld.cs`, `SnowWorld.Zwerg.cs`, `Text.cs`, `Types.cs`, `ViewGeometry.cs`, plus generated JSON source-context files.

## Confirmed architecture clues in the managed assemblies

- Direct3D 11, DXGI and DirectComposition dependencies are present (Vortice 3.8.3).
- Direct2D dependency is present.
- Embedded shader resource names include `Shaders.FlakeSim.hlsl`, `Shaders.Flakes.hlsl`, `Shaders.Piles.hlsl`, `Shaders.Mask.hlsl`, `Shaders.Composite.hlsl`, `Shaders.Resolve.hlsl`, `Shaders.Desktop.hlsl`, `Shaders.Sprites.hlsl`, `Shaders.Common.hlsl`, `Shaders.FlakeTypes.hlsl`, and `Shaders.Spike.hlsl`.
- Compiled shader resources (`.cso`) are also present, including compute, vertex and pixel shader variants.
- Managed strings expose renderer/window components such as `SnowRenderer`, `OverlayWindow`, `WindowTracker`, `SchichtFenster`, and the settings UI.
- Core type names expose the simulation/surface/world model, weather settings, scene serialization, and power policy.
- Ole is implemented in the `Schneefenster.Zwerg` namespace; the assembly contains many named async state machines for actions such as shovelling, walking, sitting, climbing and interacting with snow.

## What this proves — and what it does not

The package contains the compiled implementation and matching debug-symbol files. The PDBs expose source-document names and debugging metadata, but are not a substitute for the missing `.cs` files. The assembly also contains shader resources and compiled shader binaries.

A full C# project export has **not yet been run**. This execution environment currently has no `dotnet` SDK or `ilspycmd`, and outbound network/DNS access is unavailable, so the decompiler cannot be installed here. Use `tools/decompile-original.ps1` on a Windows machine with the .NET SDK installed to export both assemblies. Keep the original DLLs and PDBs together in the input directory so ILSpy can use the symbols.

## Next step

Run the PowerShell helper against the extracted original package. Review the exported C# projects and build errors before integrating any recovered code into the Reborn project. Do not replace the original implementation with the earlier prototype.
