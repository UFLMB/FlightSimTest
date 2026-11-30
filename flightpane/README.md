# Flightpane

Flightpane is a separate Windows desktop-overlay experiment in this repository. It does not modify the FlightSimTest simulator.

## Current prototype

- Transparent, always-on-top Electron overlay.
- Click-through rendering surface so desktop icons and the taskbar remain usable.
- Original procedural Three.js aircraft geometry (no ripped game assets).
- Aircraft fly across the desktop; every third aircraft attempts a taskbar approach, landing, taxi and takeoff.
- Tray menu pause/resume and keyboard shortcut: Ctrl+Shift+F.

## Build validation

The Windows CI workflow installs dependencies from the project manifest and builds the NSIS installer. It intentionally does not use npm cache until a lockfile is committed.

## Run on Windows

Requires Node.js 22+ and npm. The renderer is bundled with esbuild before launch/build so Three.js module imports resolve correctly:

```powershell
cd flightpane
npm install
npm start
```

Build an installer:

```powershell
npm run build:win
```

## Important prototype limits

This is the first visual/interaction foundation, not a finished Snowpane-equivalent. Taskbar geometry currently uses Windows display work-area metrics; multi-monitor taskbar targeting, auto-hide taskbars, reliable touchdown alignment, aircraft variety, settings UI, installer testing and performance profiling remain to be implemented and verified on a real Windows desktop.

## Asset policy

Aircraft in this prototype are generated from original procedural geometry. Future models, textures, sounds and environment assets must be original or have a compatible license recorded in the project. No proprietary aircraft/game assets are bundled.

## Windows code signing

The CI workflow supports Authenticode signing when a trusted Windows code-signing certificate is configured in the GitHub repository:

- `WINDOWS_CERTIFICATE_BASE64`: the complete PKCS#12/PFX certificate file encoded as Base64.
- `WINDOWS_CERTIFICATE_PASSWORD`: the certificate's private-key password.

Add these as **GitHub Actions repository secrets** (Settings → Secrets and variables → Actions). Never commit the certificate, paste its private key into source files, or send it in chat. The certificate must chain to a trust provider accepted by the target Windows application-control policy; a self-signed certificate generally will not satisfy managed App Control/AppLocker policies.

Without both secrets, CI deliberately produces an unsigned development installer. With both secrets, CI signs the Windows application during packaging and verifies the installer signature with Windows Authenticode before uploading it. A valid signature identifies the publisher but does not guarantee SmartScreen reputation or override an organization's application-control policy. For a managed device, the administrator may still need to approve the publisher/certificate under the applicable policy.
