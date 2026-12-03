// Google Calendar provider (main process, read-only).
//
// Setup (one time):
//   1. https://console.cloud.google.com -> create a project, enable "Google Calendar API"
//   2. OAuth consent screen: External. Then set Publishing status to "In production"
//      (personal use; you will see an "unverified app" screen once). If you leave it
//      on "Testing", Google expires the login every 7 days.
//   3. Credentials -> Create OAuth client ID -> type "Desktop app"
//   4. Put the Client ID and secret in google-config.json
//      (Google's desktop-app secret is not truly secret, but keep the file private)
//   5. Click "Connect Google Calendar" on the dashboard and approve once.

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { app, shell, safeStorage } = require("electron");

const REDIRECT_PORT = 8889;
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
const LOGIN_TIMEOUT_MS = 3 * 60 * 1000;
const MAX_CALENDARS = 12;

let tokens = null;
let tokensLoaded = false;
let loginInProgress = null;

// ---------- config + token storage ----------

function readConfig() {
  let config = {};
  try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "google-config.json"), "utf8"));
  } catch { /* missing file = not configured */ }
  return {
    clientId: String(process.env.GOOGLE_CLIENT_ID || config.clientId || "").trim(),
    clientSecret: String(process.env.GOOGLE_CLIENT_SECRET || config.clientSecret || "").trim(),
    // Optional: calendar names to hide (e.g. ["Holidays in United States"]).
    excludeCalendars: Array.isArray(config.excludeCalendars) ? config.excludeCalendars : []
  };
}

const isConfigured = () => {
  const { clientId, clientSecret } = readConfig();
  return !!(clientId && clientSecret);
};

const tokenFile = () => path.join(app.getPath("userData"), "google-token.bin");

function loadTokens() {
  if (tokensLoaded) return;
  tokensLoaded = true;
  try {
    const raw = fs.readFileSync(tokenFile());
    tokens = JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(raw) : raw.toString("utf8"));
  } catch {
    tokens = null;
  }
}

function saveTokens() {
  try {
    if (!tokens) return fs.rmSync(tokenFile(), { force: true });
    const text = JSON.stringify(tokens);
    fs.writeFileSync(tokenFile(), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(text) : Buffer.from(text));
  } catch (error) {
    console.warn("[Google] Could not save tokens:", error.message);
  }
}

// ---------- OAuth ----------

async function requestToken(params) {
  const { clientId, clientSecret } = readConfig();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error_description || body.error || `HTTP ${response.status}`);
    error.code = body.error;
    throw error;
  }
  return body;
}

function applyTokenResponse(body) {
  tokens = {
    accessToken: body.access_token,
    refreshToken: body.refresh_token || tokens?.refreshToken,
    expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000 - 60 * 1000
  };
  saveTokens();
}

async function getAccessToken() {
  loadTokens();
  if (!tokens) return null;
  if (Date.now() < tokens.expiresAt) return tokens.accessToken;

  try {
    applyTokenResponse(await requestToken({
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken
    }));
    return tokens.accessToken;
  } catch (error) {
    if (error.code === "invalid_grant") { tokens = null; saveTokens(); }
    throw error;
  }
}

const base64Url = buffer => buffer.toString("base64")
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function connect() {
  if (loginInProgress) return loginInProgress;
  if (!isConfigured()) return Promise.resolve({ connected: false, configured: false });

  const { clientId } = readConfig();

  loginInProgress = new Promise(resolve => {
    const verifier = base64Url(crypto.randomBytes(64));
    const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
    const state = base64Url(crypto.randomBytes(16));
    let finished = false;
    let timeout = null;

    const finish = result => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      server.close();
      loginInProgress = null;
      resolve(result);
    };

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, REDIRECT_URI);
      if (url.pathname !== "/callback") return res.writeHead(404).end();

      const code = url.searchParams.get("code");
      let ok = false;
      let message = "Google Calendar login was not completed. You can close this tab and try again.";

      if (code && url.searchParams.get("state") === state && !url.searchParams.get("error")) {
        try {
          applyTokenResponse(await requestToken({
            grant_type: "authorization_code",
            code,
            code_verifier: verifier,
            redirect_uri: REDIRECT_URI
          }));
          ok = true;
          message = "Google Calendar is connected to DailyView. You can close this tab.";
        } catch (error) {
          console.warn("[Google] Token exchange failed:", error.message);
          message = "Google login failed. You can close this tab and try again.";
        }
      }

      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><meta charset="utf-8"><body style="font-family:Segoe UI,sans-serif;background:#101318;color:#f2f4f7;display:grid;place-items:center;height:100vh"><h2>${message}</h2>`);
      finish({ connected: ok, configured: true });
    });

    server.on("error", error => finish({ connected: false, configured: true, error: error.message }));

    server.listen(REDIRECT_PORT, "127.0.0.1", () => {
      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: REDIRECT_URI,
        response_type: "code",
        scope: SCOPE,
        code_challenge: challenge,
        code_challenge_method: "S256",
        access_type: "offline",
        prompt: "consent",
        state
      }).toString();
      shell.openExternal(authUrl.toString());
      timeout = setTimeout(() => finish({ connected: false, configured: true, error: "timeout" }), LOGIN_TIMEOUT_MS);
    });
  });

  return loginInProgress;
}

function disconnect() {
  tokens = null;
  tokensLoaded = true;
  saveTokens();
  return { connected: false };
}

// ---------- events ----------

async function googleGet(accessToken, url) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000)
  });
  if (response.status === 401) {
    if (tokens) tokens.expiresAt = 0;
    throw Object.assign(new Error("expired login"), { status: 401 });
  }
  if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
  return response.json();
}

// Darken Google's pastel calendar colors so white text stays readable.
function darken(hex, amount = 0.45) {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!match) return "#315f91";
  const n = parseInt(match[1], 16);
  const channel = shift => Math.round(((n >> shift) & 255) * (1 - amount));
  return `#${[16, 8, 0].map(shift => channel(shift).toString(16).padStart(2, "0")).join("")}`;
}

const pad = n => String(n).padStart(2, "0");
const dateKey = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

function parseEvent(item, calendar) {
  if (item.status === "cancelled") return [];
  if (item.eventType === "workingLocation") return [];
  const me = (item.attendees || []).find(a => a.self);
  if (me?.responseStatus === "declined") return [];

  const title = item.summary || "(No title)";
  const color = darken(calendar.backgroundColor);

  // Timed event
  if (item.start?.dateTime && item.end?.dateTime) {
    return [{
      id: item.id,
      title,
      startMs: Date.parse(item.start.dateTime),
      endMs: Date.parse(item.end.dateTime),
      allDay: false,
      color
    }];
  }

  // All-day event (end.date is exclusive); expand multi-day ranges.
  if (item.start?.date && item.end?.date) {
    const out = [];
    const cursor = new Date(`${item.start.date}T00:00:00Z`);
    const stop = new Date(`${item.end.date}T00:00:00Z`);
    for (let guard = 0; cursor < stop && guard < 31; guard++) {
      out.push({ id: `${item.id}:${dateKey(cursor)}`, title, allDay: true, date: dateKey(cursor), color });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return out;
  }
  return [];
}

// timeMinMs / timeMaxMs: absolute epoch milliseconds for the query window.
async function getEvents({ timeMinMs, timeMaxMs } = {}) {
  const configured = isConfigured();
  if (!configured) return { configured: false, connected: false, events: null };

  let accessToken;
  try {
    accessToken = await getAccessToken();
  } catch (error) {
    loadTokens();
    return { configured, connected: !!tokens, events: null, error: error.message };
  }
  if (!accessToken) return { configured, connected: false, events: null };

  try {
    const { excludeCalendars } = readConfig();
    const list = await googleGet(accessToken,
      "https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader&maxResults=50");

    const calendars = (list.items || [])
      .filter(cal => cal.selected !== false && !excludeCalendars.includes(cal.summary))
      .sort((a, b) => Number(!!b.primary) - Number(!!a.primary))
      .slice(0, MAX_CALENDARS);

    const seen = new Set();
    const events = [];

    for (const calendar of calendars) {
      const url = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar.id)}/events`);
      url.search = new URLSearchParams({
        timeMin: new Date(timeMinMs).toISOString(),
        timeMax: new Date(timeMaxMs).toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "250",
        fields: "items(id,summary,status,eventType,start,end,attendees(self,responseStatus))"
      }).toString();

      let page;
      try {
        page = await googleGet(accessToken, url);
      } catch (error) {
        if (error.status === 401) throw error;
        console.warn(`[Google] Skipping calendar "${calendar.summary}": ${error.message}`);
        continue;
      }

      for (const item of page.items || []) {
        for (const event of parseEvent(item, calendar)) {
          const key = `${event.id}|${event.startMs || event.date}`;
          if (seen.has(key)) continue; // same event visible on two calendars
          seen.add(key);
          events.push(event);
        }
      }
    }

    return { configured, connected: true, events };
  } catch (error) {
    return { configured, connected: !!tokens, events: null, error: error.message };
  }
}

module.exports = { connect, disconnect, getEvents, isConfigured };
