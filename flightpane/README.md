# Flightpane

Flightpane is a separate Windows desktop-overlay experiment in this repository. It does not modify the FlightSimTest simulator.

## Current prototype

- Transparent, always-on-top Electron overlay that stays click-through except when the pointer is over an aircraft or its small context menu.
- Lightweight Canvas 2D rendering with original side-view aircraft silhouettes; no 3D scene or external aircraft assets.
- A restrained mix of passenger, cargo, propeller and business aircraft, with a small adaptive on-screen population.
- Gentle flight paths, occasional taskbar approach, landing, taxi and takeoff.
- Click an aircraft to open a compact menu for following it, requesting a taskbar landing, or resuming its flight.
- Tray menu pause/resume and keyboard shortcut: Ctrl+Shift+F.

## Build validation

The Windows CI workflow installs dependencies from the project manifest and builds the NSIS installer. It intentionally does not use npm cache until a lockfile is committed.

## Run on Windows

Requires Node.js 22+ and npm. The 2D renderer is bundled with esbuild before launch:

```powershell
cd flightpane
npm install
npm start
```

Build an installer:

```powershell
npm run build:win
```

## Prototype limits

This is an early Snowpane-inspired 2D desktop effect, not a flight simulator. Taskbar geometry and touchdown alignment still need verification on a real Windows desktop, especially with auto-hide taskbars and multiple monitors. The current build has not yet been runtime-tested on the user's machine.

## Asset policy

Aircraft are drawn from original Canvas 2D vector shapes. No proprietary aircraft, game or simulator assets are bundled.

## Windows code signing

The CI workflow supports Authenticode signing when a trusted Windows code-signing certificate is configured in the GitHub repository:

- `WINDOWS_CERTIFICATE_BASE64`: the complete PKCS#12/PFX certificate file encoded as Base64.
- `WINDOWS_CERTIFICATE_PASSWORD`: the certificate's private-key password.

Add these as **GitHub Actions repository secrets** (Settings → Secrets and variables → Actions). Never commit the certificate, paste its private key into source files, or send it in chat. The certificate must chain to a trust provider accepted by the target Windows application-control policy; a self-signed certificate generally will not satisfy managed App Control/AppLocker policies.

Without both secrets, CI deliberately produces an unsigned development installer. With both secrets, CI signs the Windows application during packaging and verifies the installer signature with Windows Authenticode before uploading it. A valid signature identifies the publisher but does not guarantee SmartScreen reputation or override an organization's application-control policy. For a managed device, the administrator may still need to approve the publisher/certificate under the applicable policy.


## Airport Designer (new)

Run the separate browser-based WYSIWYG editor from this folder:

```powershell
cd flightpane
npm run editor
```

The launcher opens `http://127.0.0.1:4173/airport-editor.html`. The editor uses the same `airport-scene.js` SVG renderer as the Electron overlay. Drag objects on the canvas, resize with the lower-right handle, or enter exact pixel values in the inspector. Use **Exportálás JSON-ként** to download `airport-layout.json`.

To apply a design to the Windows app, replace `flightpane/airport-layout.json` with the exported file, then run `npm start` or build the installer. The Electron overlay reads that exact layout file and renders it with the same shared renderer. The editor's browser draft is saved locally until you export it.

The starter layout is intentionally only a first editable draft. The user should refine object scale, spacing and the thin 2D side-view composition in the visual editor before treating the airport layout as final.
