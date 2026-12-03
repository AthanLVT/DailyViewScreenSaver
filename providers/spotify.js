// Spotify "now playing" provider (Authorization Code flow with PKCE).
// No client secret is needed. Setup:
//   1. Create an app at https://developer.spotify.com/dashboard
//   2. Add this Redirect URI to the app:  http://127.0.0.1:8888/callback
//   3. Put the app's Client ID in spotify-config.json (next to main.js)
//   4. Click "Connect Spotify" on the dashboard and log in once.

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { app, shell, safeStorage } = require("electron");

const REDIRECT_PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`;
const SCOPES = "user-read-currently-playing user-read-playback-state";
const LOGIN_TIMEOUT_MS = 3 * 60 * 1000;

let tokens = null;          // { accessToken, refreshToken, expiresAt }
let tokensLoaded = false;
let loginInProgress = null;

// ---------- config + token storage ----------

function getClientId() {
  if (process.env.SPOTIFY_CLIENT_ID) return process.env.SPOTIFY_CLIENT_ID.trim();
  try {
    const file = path.join(__dirname, "..", "spotify-config.json");
    const config = JSON.parse(fs.readFileSync(file, "utf8"));
    return String(config.clientId || "").trim();
  } catch {
    return "";
  }
}

function tokenFile() {
  return path.join(app.getPath("userData"), "spotify-token.bin");
}

function loadTokens() {
  if (tokensLoaded) return;
  tokensLoaded = true;
  try {
    const raw = fs.readFileSync(tokenFile());
    const text = safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(raw)
      : raw.toString("utf8");
    tokens = JSON.parse(text);
  } catch {
    tokens = null;
  }
}

function saveTokens() {
  try {
    if (!tokens) {
      fs.rmSync(tokenFile(), { force: true });
      return;
    }
    const text = JSON.stringify(tokens);
    const data = safeStorage.isEncryptionAvailable()
      ? safeStorage.encryptString(text)
      : Buffer.from(text, "utf8");
    fs.writeFileSync(tokenFile(), data);
  } catch (error) {
    console.warn("[Spotify] Could not save tokens:", error.message);
  }
}

// ---------- token requests ----------

async function requestToken(params) {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error_description || body.error || `HTTP ${response.status}`);
    error.status = response.status;
    error.code = body.error;
    throw error;
  }
  return body;
}

function applyTokenResponse(body) {
  tokens = {
    accessToken: body.access_token,
    // Spotify may or may not rotate the refresh token.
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
    const body = await requestToken({
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
      client_id: getClientId()
    });
    applyTokenResponse(body);
    return tokens.accessToken;
  } catch (error) {
    // A rejected refresh token means the user must log in again.
    if (error.code === "invalid_grant" || error.status === 400) {
      tokens = null;
      saveTokens();
    }
    throw error;
  }
}

// ---------- login (PKCE) ----------

const base64Url = buffer => buffer.toString("base64")
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function connect() {
  if (loginInProgress) return loginInProgress;

  const clientId = getClientId();
  if (!clientId) return Promise.resolve({ connected: false, configured: false });

  loginInProgress = new Promise(resolve => {
    const verifier = base64Url(crypto.randomBytes(64));
    const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
    const state = base64Url(crypto.randomBytes(16));

    let finished = false;
    let timeout = null;
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, REDIRECT_URI);
      if (url.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }

      const code = url.searchParams.get("code");
      const problem = url.searchParams.get("error");
      const stateOk = url.searchParams.get("state") === state;

      let message = "Spotify is connected to DailyView. You can close this tab.";
      let ok = false;
      if (problem || !code || !stateOk) {
        message = "Spotify login was not completed. You can close this tab and try again.";
      } else {
        try {
          const body = await requestToken({
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT_URI,
            client_id: clientId,
            code_verifier: verifier
          });
          applyTokenResponse(body);
          ok = true;
        } catch (error) {
          console.warn("[Spotify] Token exchange failed:", error.message);
          message = "Spotify login failed. You can close this tab and try again.";
        }
      }

      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><meta charset="utf-8"><body style="font-family:Segoe UI,sans-serif;background:#101318;color:#f2f4f7;display:grid;place-items:center;height:100vh"><h2>${message}</h2>`);
      finish({ connected: ok, configured: true });
    });

    function finish(result) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      server.close();
      loginInProgress = null;
      resolve(result);
    }

    server.on("error", error => {
      console.warn("[Spotify] Login server error:", error.message);
      finish({ connected: false, configured: true, error: error.message });
    });

    server.listen(REDIRECT_PORT, "127.0.0.1", () => {
      const authUrl = new URL("https://accounts.spotify.com/authorize");
      authUrl.search = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: REDIRECT_URI,
        code_challenge_method: "S256",
        code_challenge: challenge,
        state,
        scope: SCOPES
      }).toString();
      shell.openExternal(authUrl.toString());
      timeout = setTimeout(() => finish({ connected: false, configured: true, error: "timeout" }), LOGIN_TIMEOUT_MS);
    });
  });

  return loginInProgress;
}

// ---------- now playing ----------

function pickArt(images) {
  if (!Array.isArray(images) || !images.length) return "";
  // Prefer a ~300px image; fall back to whatever exists.
  const sorted = [...images].sort((a, b) => (a.width || 0) - (b.width || 0));
  return (sorted.find(img => (img.width || 0) >= 200) || sorted[sorted.length - 1]).url;
}

async function getNowPlaying() {
  const configured = !!getClientId();
  if (!configured) return { configured: false, connected: false };

  let accessToken;
  try {
    accessToken = await getAccessToken();
  } catch (error) {
    // Network trouble keeps the previous state; a dead login shows "Connect".
    loadTokens();
    return { configured, connected: !!tokens, error: error.message };
  }
  if (!accessToken) return { configured, connected: false };

  try {
    const response = await fetch(
      "https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode",
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (response.status === 204) {
      return { configured, connected: true, track: null };
    }
    if (response.status === 401) {
      tokens.expiresAt = 0; // force a refresh on the next poll
      return { configured, connected: true, error: "expired" };
    }
    if (response.status === 429) {
      const wait = Number(response.headers.get("retry-after")) || 30;
      return { configured, connected: true, error: "rate-limited", retryAfterMs: wait * 1000 };
    }
    if (!response.ok) {
      return { configured, connected: true, error: `HTTP ${response.status}` };
    }

    const data = await response.json();
    const item = data.item;
    if (!item) return { configured, connected: true, track: null };

    const isEpisode = data.currently_playing_type === "episode";
    return {
      configured,
      connected: true,
      track: {
        title: item.name,
        artist: isEpisode
          ? item.show?.name || "Podcast"
          : (item.artists || []).map(artist => artist.name).join(", "),
        artUrl: pickArt(isEpisode ? item.images : item.album?.images),
        playing: !!data.is_playing,
        progressMs: data.progress_ms || 0,
        durationMs: item.duration_ms || 0
      }
    };
  } catch (error) {
    return { configured, connected: true, error: error.message };
  }
}

function disconnect() {
  tokens = null;
  tokensLoaded = true;
  saveTokens();
  return { connected: false };
}

module.exports = { connect, getNowPlaying, disconnect };
