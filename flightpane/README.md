# Flightpane

Flightpane is a lightweight Windows desktop overlay. The aircraft uses the supplied blue Airbus A320 PNG and the mini-airport is rendered as a thin 2D side-view strip above the Windows taskbar.

## Run the desktop app

Requires Node.js 22+ and npm:

```powershell
cd flightpane
npm install
npm start
```

## Airport Designer

Start the separate browser-based WYSIWYG editor:

```powershell
cd flightpane
npm run editor
```

The local server opens `http://127.0.0.1:4173/airport-editor.html` in the browser. The editor provides:

- Drag-and-drop positioning and resize handles
- Exact X/Y, width and height values in pixels
- Rotation, visibility and layer ordering
- Grid, 5 px snapping, undo and redo
- JSON import and export

The editor and Electron overlay both use the same `airport-scene.js` SVG renderer. The supplied A320 PNG is used in both places, with its aspect ratio preserved.

### Apply an edited airport to the Windows app

1. In the editor, choose **Exportálás JSON-ként**.
2. Replace `flightpane/airport-layout.json` with the downloaded `airport-layout.json`.
3. Start the app with `npm start`, or build the installer with `npm run build:win`.

The Electron app reads that JSON file at startup and renders it with the same shared SVG renderer. No separate redraw or conversion step is used.

## Build a Windows installer

```powershell
npm run build:win
```

The installer is written to `flightpane/release/`.

## Current status and limits

The initial airport layout is only an editable starter draft, not a final design. The editor source and shared renderer have been committed to the `flightpane-airport-designer` branch. The editor has not yet been runtime-tested on the user's Windows machine, so the first local run is still required before treating it as verified.

## Asset policy

The editor uses the A320 PNG already supplied in this project. Do not add proprietary or unlicensed airport or aircraft assets.
