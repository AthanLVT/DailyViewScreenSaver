const {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  Tray,
  Menu,
  globalShortcut,
  powerMonitor,
  screen
} = require("electron");
const path = require("path");
const fs = require("fs");
const settingsStore = require("./settings-store");
const reclaimProvider = require("./providers/reclaim");
const googleCalendarProvider = require("./providers/google-calendar");
const syncProvider = require("./providers/sync");
const spotifyProvider = require("./providers/spotify");

// =========================================
// SCREEN SAVER SETTINGS
// =========================================

// The timings come from the Settings window (tray icon > Settings).
const idleSeconds = () => settingsStore.load().idleMinutes * 60;
const transitionMs = () => settingsStore.load().transitionSeconds * 1000;

const HOTKEY = "Control+Alt+PageDown"; // jump straight to the time screen
// Right after the time screen appears, input is ignored for this long. Showing
// a window can make Windows reset its idle counter (it looks like input), and
// the hotkey's own key release would look like input too.
const INPUT_GRACE_MS = 2500;
const INPUT_TOLERANCE_S = 1.5;        // slack for the OS idle counter (whole seconds)

// "watching"   : window hidden, waiting for the PC to go idle
// "transition" : full-screen time and date only
// "saver"      : full-screen dashboard
let state = "watching";
let transitionTimer = null;
let graceUntil = 0;
let baseIdle = 0;
let baseTime = 0;
let isQuitting = false;

let mainWindow = null;
let settingsWindow = null;
let tray = null;

// =========================================
// WINDOWS
// =========================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 2560,
    height: 1440,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    skipTaskbar: true,
    autoHideMenuBar: true,
    backgroundColor: "#000000",
    title: "DailyView",
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      // Keep syncing while hidden so the dashboard is current when it appears.
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile("index.html");

  // Closing the window (Alt+F4) just ends the screen saver; use the tray to quit.
  mainWindow.on("close", event => {
    if (isQuitting) return;
    event.preventDefault();
    cancelScreenSaver("window close requested");
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}

function ensureWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) createWindow();
  return mainWindow;
}

function openSettings() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore();
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 560,
    height: 700,
    show: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    backgroundColor: "#101318",
    title: "DailyView Settings",
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "settings-preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  settingsWindow.setMenu(null);
  settingsWindow.loadFile("settings.html");
  settingsWindow.once("ready-to-show", () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.show();
      settingsWindow.focus();
    }
  });
  settingsWindow.on("closed", () => { settingsWindow = null; });
}

// Small log of screen saver events, so a surprise cancel can be explained.
// Written to screensaver.log in the app's user data folder.
function logScreenSaver(message) {
  try {
    const file = path.join(app.getPath("userData"), "screensaver.log");
    fs.appendFileSync(file, `${new Date().toISOString()} ${message}\n`);
  } catch (error) {
    // Logging is best effort.
  }
}

function sendToDashboard(channel, payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const contents = mainWindow.webContents;
  if (contents.isLoading()) {
    contents.once("did-finish-load", () => contents.send(channel, payload));
  } else {
    contents.send(channel, payload);
  }
}

function sendMode(mode) {
  sendToDashboard("dailyview:mode", mode);
}

function showSaverWindow(win, { focus }) {
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  win.setBounds(display.bounds);
  win.setAlwaysOnTop(true, "screen-saver");
  win.setFullScreen(true);
  if (focus) {
    win.show();
    win.focus();
  } else {
    // showInactive() does not grab keyboard focus. Grabbing focus is what makes
    // Windows count a fake key press and reset the idle timer.
    win.showInactive();
  }
}

// =========================================
// SCREEN SAVER STATE MACHINE
// =========================================

function startTransition(source) {
  if (state !== "watching") return;
  const win = ensureWindow();

  state = "transition";
  baseIdle = powerMonitor.getSystemIdleTime();
  baseTime = Date.now();
  graceUntil = Date.now() + INPUT_GRACE_MS;
  logScreenSaver(`transition started (${source}), idle ${baseIdle}s`);

  // Tell the page first so the time screen is already up when the window appears.
  sendMode("transition");
  showSaverWindow(win, { focus: false });

  clearTimeout(transitionTimer);
  transitionTimer = setTimeout(startSaver, transitionMs());
}

function startSaver() {
  if (state !== "transition") return;
  state = "saver";
  clearTimeout(transitionTimer);
  transitionTimer = null;
  logScreenSaver("full screen saver started");
  sendMode("saver");
}

// Tray: go straight to the full dashboard, skipping the time screen.
function startSaverNow() {
  if (state === "saver") return;
  if (state === "transition") {
    startSaver();
    return;
  }

  const win = ensureWindow();
  state = "saver";
  logScreenSaver("full screen saver started (tray)");
  sendMode("saver");
  showSaverWindow(win, { focus: true });
}

function cancelScreenSaver(reason = "unknown") {
  clearTimeout(transitionTimer);
  transitionTimer = null;
  const wasActive = state !== "watching";
  if (wasActive) logScreenSaver(`cancelled from ${state}: ${reason}`);
  state = "watching";

  if (mainWindow && !mainWindow.isDestroyed()) {
    sendMode("watching");
    if (wasActive) {
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setFullScreen(false);
    }
    mainWindow.hide();
  }
}

// Runs twice a second. The OS idle counter is system-wide, so this works
// even though DailyView's window is hidden or not focused.
function tick() {
  const idle = powerMonitor.getSystemIdleTime();

  if (state === "watching") {
    if (idle >= idleSeconds()) startTransition("idle");
    return;
  }

  if (state === "transition") {
    const now = Date.now();

    if (now < graceUntil) {
      baseIdle = idle;
      baseTime = now;
      return;
    }

    // Idle time should keep growing one second per second. If it falls
    // behind that, there was keyboard or mouse input.
    const expected = baseIdle + (now - baseTime) / 1000;
    if (idle < expected - INPUT_TOLERANCE_S) {
      cancelScreenSaver(`system input (idle ${idle}s, expected about ${Math.round(expected)}s)`);
    }
  }
}

// The page also reports input directly (fastest response while it is on screen).
ipcMain.on("dailyview:screensaver-input", () => {
  if (state === "transition" && Date.now() >= graceUntil) cancelScreenSaver("input seen by the page");
});

ipcMain.handle("dailyview:exit-screensaver", () => {
  cancelScreenSaver("Exit button");
  return { success: true };
});

// =========================================
// SETTINGS
// =========================================

ipcMain.handle("dailyview:settings-get", () => settingsStore.load());

ipcMain.handle("dailyview:settings-save", (_event, input) => {
  const result = settingsStore.validate(input);
  if (!result.ok) return result;

  try {
    settingsStore.save(result.values);
  } catch (error) {
    console.warn("[DailyView] Could not save settings:", error);
    return { ok: false, error: `Could not save settings: ${error.message}` };
  }

  logScreenSaver(
    `settings saved (start after ${result.values.idleMinutes} min, time screen ${result.values.transitionSeconds} s)`
  );
  // Pick up a new Reclaim key or Spotify client ID right away.
  sendToDashboard("dailyview:refresh-request");
  return { ok: true, values: settingsStore.load() };
});

ipcMain.handle("dailyview:settings-close", () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
  return { ok: true };
});

// =========================================
// TRAY
// =========================================

function createTray() {
  try {
    tray = new Tray(path.join(__dirname, "assets", "icon.ico"));
  } catch (error) {
    console.warn("[DailyView] Could not create the tray icon:", error);
    return;
  }

  const template = [
    { label: "Start screen saver now", click: () => startSaverNow() },
    { label: "Settings…", click: () => openSettings() },
    { type: "separator" }
  ];

  // Only offer this for an installed build; a dev run would register electron.exe.
  if (app.isPackaged) {
    template.push({
      label: "Start with Windows",
      type: "checkbox",
      checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked })
    });
    template.push({ type: "separator" });
  }

  template.push({
    label: "Quit DailyView",
    click: () => {
      isQuitting = true;
      app.quit();
    }
  });

  tray.setToolTip(`DailyView (${HOTKEY.replace("Control", "Ctrl")} shows the time screen)`);
  tray.setContextMenu(Menu.buildFromTemplate(template));
  tray.on("double-click", () => startSaverNow());
}

// =========================================
// DATA / PROVIDER HANDLERS
// =========================================

ipcMain.handle("dailyview:refresh-dashboard", async (_event, args) => {
  try {
    return await syncProvider.getDashboardData({ nowMs: Number(args?.nowMs) || Date.now() });
  } catch (error) {
    console.warn("[DailyView] Refresh failed:", error);
    return { mode: "error", error: error.message, data: null };
  }
});

ipcMain.handle("dailyview:start-work", async (_event, item) => {
  return reclaimProvider.startWork(item);
});

ipcMain.handle("dailyview:stop-work", async (_event, item) => {
  return reclaimProvider.stopWork(item);
});

ipcMain.handle("dailyview:open-reclaim", () => {
  shell.openExternal("https://app.reclaim.ai/tasks");
  return { ok: true };
});

ipcMain.handle("dailyview:complete-task", async (_event, taskId) => {
  try {
    return await reclaimProvider.completeTask(taskId);
  } catch (error) {
    console.warn("[DailyView] Complete task failed:", error);
    return { connected: true, ok: false, message: error.message };
  }
});

ipcMain.handle("dailyview:restart-task", async (_event, taskId) => {
  return reclaimProvider.restartTask(taskId);
});

ipcMain.handle("dailyview:google-connect", () => googleCalendarProvider.connect());
ipcMain.handle("dailyview:google-disconnect", () => googleCalendarProvider.disconnect());

ipcMain.handle("dailyview:complete-habit", async (_event, habitId) => {
  return reclaimProvider.completeHabit(habitId);
});

ipcMain.handle("dailyview:spotify-now-playing", () => spotifyProvider.getNowPlaying());
ipcMain.handle("dailyview:spotify-connect", () => spotifyProvider.connect());
ipcMain.handle("dailyview:spotify-disconnect", () => spotifyProvider.disconnect());

// =========================================
// APP LIFECYCLE
// =========================================

// Lets Windows group and show the DailyView icon on the taskbar.
app.setAppUserModelId("com.dailyview.app");

// Only one copy may run, or the two would fight over the hotkey.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Launching DailyView again (shortcut, double-click) shows the time screen.
  app.on("second-instance", () => startTransition("hotkey"));

  app.whenReady().then(() => {
    createWindow();
    createTray();

    const registered = globalShortcut.register(HOTKEY, () => startTransition("hotkey"));
    if (!registered) {
      console.warn(`[DailyView] Could not register ${HOTKEY}; another app may be using it.`);
    }

    setInterval(tick, 500);
  });
}

app.on("activate", () => ensureWindow());

app.on("before-quit", () => { isQuitting = true; });
app.on("will-quit", () => globalShortcut.unregisterAll());

// DailyView keeps running in the tray, waiting for the PC to go idle.
app.on("window-all-closed", () => {});
