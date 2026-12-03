const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("dailyView", {
  refreshDashboard: args => ipcRenderer.invoke("dailyview:refresh-dashboard", args),
  startWork: item => ipcRenderer.invoke("dailyview:start-work", item),
  stopWork: item => ipcRenderer.invoke("dailyview:stop-work", item),
  openReclaim: () => ipcRenderer.invoke("dailyview:open-reclaim"),
  completeTask: taskId => ipcRenderer.invoke("dailyview:complete-task", taskId),
  completeHabit: habitId => ipcRenderer.invoke("dailyview:complete-habit", habitId),
  restartTask: taskId => ipcRenderer.invoke("dailyview:restart-task", taskId),
  googleConnect: () => ipcRenderer.invoke("dailyview:google-connect"),
  googleDisconnect: () => ipcRenderer.invoke("dailyview:google-disconnect"),
  spotifyNowPlaying: () => ipcRenderer.invoke("dailyview:spotify-now-playing"),
  spotifyConnect: () => ipcRenderer.invoke("dailyview:spotify-connect"),
  spotifyDisconnect: () => ipcRenderer.invoke("dailyview:spotify-disconnect"),
  exitScreenSaver: () => ipcRenderer.invoke("dailyview:exit-screensaver"),

  // Screen saver: the main process says which screen to show
  // ("watching", "transition" or "saver"); the page reports input it sees.
  onScreenSaverMode: callback => {
    ipcRenderer.on("dailyview:mode", (_event, mode) => callback(mode));
  },
  screenSaverInput: () => ipcRenderer.send("dailyview:screensaver-input"),

  // Sent after settings are saved, so a new Reclaim key or Spotify client ID
  // is picked up without waiting for the next scheduled refresh.
  onRefreshRequest: callback => {
    ipcRenderer.on("dailyview:refresh-request", () => callback());
  }
});
