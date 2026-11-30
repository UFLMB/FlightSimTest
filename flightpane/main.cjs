const { app, BrowserWindow, Tray, Menu, nativeImage, screen } = require("electron");

let overlay;
let tray;
let quitting = false;

function getTaskbarBounds(display) {
  const b = display.bounds;
  const w = display.workArea;
  const rightGap = (b.x + b.width) - (w.x + w.width);
  const bottomGap = (b.y + b.height) - (w.y + w.height);

  if (w.y > b.y) return { x: b.x, y: b.y, width: b.width, height: w.y - b.y, edge: "top" };
  if (rightGap > 0) return { x: w.x + w.width, y: b.y, width: rightGap, height: b.height, edge: "right" };
  if (w.x > b.x) return { x: b.x, y: b.y, width: w.x - b.x, height: b.height, edge: "left" };

  const height = Math.max(1, bottomGap || 48);
  return { x: b.x, y: b.y + b.height - height, width: b.width, height, edge: "bottom" };
}

function publishDisplayData() {
  if (!overlay || overlay.isDestroyed()) return;
  const display = screen.getPrimaryDisplay();
  overlay.webContents.send("flightpane:display", {
    bounds: display.bounds,
    scaleFactor: display.scaleFactor,
    taskbar: getTaskbarBounds(display)
  });
}

function createOverlay() {
  const display = screen.getPrimaryDisplay();
  overlay = new BrowserWindow({
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: require("node:path").join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  overlay.setIgnoreMouseEvents(true, { forward: true });
  overlay.setAlwaysOnTop(true, "screen-saver");
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.loadFile(require("node:path").join(__dirname, "index.html"));
  overlay.once("ready-to-show", () => {
    overlay.show();
    publishDisplayData();
  });
  overlay.on("close", event => {
    if (!quitting) {
      event.preventDefault();
      overlay.hide();
    }
  });
  overlay.on("closed", () => { overlay = null; });
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: "Flightpane – tálca magasságteszt", enabled: false },
    { type: "separator" },
    { label: "Átfedés megjelenítése", click: () => { if (overlay) overlay.show(); else createOverlay(); } },
    { label: "Kilépés a Flightpane-ből", click: () => { quitting = true; app.quit(); } }
  ]);
}

function createTray() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#102b43"/><path d="M4 18 28 9 19 19 17 28 13 21Z" fill="#eaf7ff"/><path d="m4 18 13 3" stroke="#55c8ff" stroke-width="2"/></svg>';
  tray = new Tray(nativeImage.createFromDataURL("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)));
  tray.setToolTip("Flightpane – tálca magasságteszt");
  tray.setContextMenu(buildTrayMenu());
}

app.whenReady().then(() => {
  app.setAppUserModelId("com.uflmb.flightpane");
  createOverlay();
  createTray();
  screen.on("display-metrics-changed", publishDisplayData);
  screen.on("display-added", publishDisplayData);
  screen.on("display-removed", publishDisplayData);
});

app.on("before-quit", () => { quitting = true; });
app.on("window-all-closed", () => {
  // Keep the tray resident.
});
