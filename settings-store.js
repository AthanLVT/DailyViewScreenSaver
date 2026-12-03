// DailyView settings: saved as settings.json in the app's user data folder.
// The Reclaim API key is encrypted with the operating system's key store
// (Electron safeStorage) when it is available.
//
// This file also loads under plain Node (for example scripts/check-reclaim.js),
// where there is no user data folder; settings then come back as defaults.

const fs = require("fs");
const path = require("path");

let app = null;
let safeStorage = null;
try {
  const electron = require("electron");
  // Under plain Node, require("electron") is only a path string.
  if (electron && typeof electron === "object") {
    app = electron.app || null;
    safeStorage = electron.safeStorage || null;
  }
} catch (error) {
  // Not running inside Electron.
}

const DEFAULTS = {
  idleMinutes: 5,
  transitionSeconds: 15,
  reclaimApiKey: "",
  spotifyClientId: ""
};

const LIMITS = {
  idleMinutes: { min: 1, max: 480 },
  transitionSeconds: { min: 1, max: 300 }
};

let cache = null;

function settingsPath() {
  if (!app || typeof app.getPath !== "function") return null;
  return path.join(app.getPath("userData"), "settings.json");
}

// ---------- Encryption for the API key ----------

function encrypt(value) {
  if (!value) return "";
  try {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return "enc:" + safeStorage.encryptString(value).toString("base64");
    }
  } catch (error) {
    console.warn("[DailyView] Could not encrypt the API key:", error.message);
  }
  // No OS encryption available: stored as plain (base64) text.
  return "plain:" + Buffer.from(value, "utf8").toString("base64");
}

function decrypt(stored) {
  if (typeof stored !== "string" || !stored) return "";
  try {
    if (stored.startsWith("enc:")) {
      return safeStorage
        ? safeStorage.decryptString(Buffer.from(stored.slice(4), "base64"))
        : "";
    }
    if (stored.startsWith("plain:")) {
      return Buffer.from(stored.slice(6), "base64").toString("utf8");
    }
  } catch (error) {
    console.warn("[DailyView] Could not read the saved API key:", error.message);
  }
  return "";
}

// ---------- Validation ----------

function clampInt(value, limits, fallback) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return fallback;
  return Math.min(limits.max, Math.max(limits.min, number));
}

function normalize(raw = {}) {
  return {
    idleMinutes: clampInt(raw.idleMinutes, LIMITS.idleMinutes, DEFAULTS.idleMinutes),
    transitionSeconds: clampInt(raw.transitionSeconds, LIMITS.transitionSeconds, DEFAULTS.transitionSeconds),
    reclaimApiKey: typeof raw.reclaimApiKey === "string" ? raw.reclaimApiKey.trim() : "",
    spotifyClientId: typeof raw.spotifyClientId === "string" ? raw.spotifyClientId.trim() : ""
  };
}

// Strict check for values typed into the settings window.
function validate(input = {}) {
  const idle = Number(input.idleMinutes);
  const idleLimits = LIMITS.idleMinutes;
  if (!Number.isFinite(idle) || idle < idleLimits.min || idle > idleLimits.max) {
    return { ok: false, error: `Start after must be between ${idleLimits.min} and ${idleLimits.max} minutes.` };
  }

  const transition = Number(input.transitionSeconds);
  const transitionLimits = LIMITS.transitionSeconds;
  if (!Number.isFinite(transition) || transition < transitionLimits.min || transition > transitionLimits.max) {
    return { ok: false, error: `Time screen length must be between ${transitionLimits.min} and ${transitionLimits.max} seconds.` };
  }

  return { ok: true, values: normalize(input) };
}

// ---------- Load and save ----------

function load() {
  if (cache) return { ...cache };

  let values = { ...DEFAULTS };
  const file = settingsPath();
  if (file && fs.existsSync(file)) {
    try {
      const stored = JSON.parse(fs.readFileSync(file, "utf8"));
      values = normalize({ ...stored, reclaimApiKey: decrypt(stored.reclaimApiKey) });
    } catch (error) {
      console.warn("[DailyView] Could not read settings.json; using defaults.", error.message);
    }
  }

  cache = values;
  return { ...cache };
}

function save(values) {
  const clean = normalize(values);
  const file = settingsPath();

  if (file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const stored = { ...clean, reclaimApiKey: encrypt(clean.reclaimApiKey) };
    const temp = `${file}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(stored, null, 2), "utf8");
    fs.renameSync(temp, file);
  }

  cache = clean;
  return { ...cache };
}

module.exports = { DEFAULTS, LIMITS, load, save, validate };
