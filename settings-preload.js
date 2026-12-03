const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("dailyViewSettings", {
  get: () => ipcRenderer.invoke("dailyview:settings-get"),
  save: values => ipcRenderer.invoke("dailyview:settings-save", values),
  close: () => ipcRenderer.invoke("dailyview:settings-close")
});
