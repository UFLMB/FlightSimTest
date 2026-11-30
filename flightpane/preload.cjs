const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("flightpane", {
  onDisplay(callback) {
    ipcRenderer.on("flightpane:display", (_event, data) => callback(data));
  },
  setInputMode(ignoreMouse) {
    ipcRenderer.send("flightpane:set-input-mode", Boolean(ignoreMouse));
  }
});
