const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("flightpane", {
  onDisplay(callback) {
    ipcRenderer.on("flightpane:display", (_event, data) => callback(data));
  },
  onCommand(callback) {
    ipcRenderer.on("flightpane:command", (_event, command) => callback(command));
  },
  loadAirportLayout() {
    return ipcRenderer.invoke("flightpane:load-airport-layout");
  }
});
