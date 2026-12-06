const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAlerts", {
  notify(title, body) {
    ipcRenderer.send("session-alert", { title, body });
  },
});
