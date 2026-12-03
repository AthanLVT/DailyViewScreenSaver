
// DailyView Spotify "now playing" provider.
// Uses Spotify's Authorization Code + PKCE flow (no client secret).
// Client ID is read from DailyView Settings first, then environment/config
// fallbacks for development and older installations.
//
// Spotify Developer Dashboard redirect URI:
//   http://127.0.0.1:8888/callback

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { app, shell, safeStorage } = require("electron");

const REDIRECT_PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`;
const AUTH_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API_URL = "https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode";
const SCOPES = "user-read-currently-playing user-read-playback-state";
const LOGIN_TIMEOUT_MS = 3 * 60 * 1000;

let tokens = null;
let tokensLoaded = false;
let loginInProgress = null;

// ---------- configuration ----------

function getClientId() {
  // DailyView Settings takes priority, like Reclaim's API key.
  try {
    const fromSettings = require("../settings-store").load().spotifyClientId;
    if (typeof fromSettings === "string" && fromSettings.trim()) {
      return fromSettings.trim();
    }
  } catch (error) {
    // Plain Node scripts and older installations may not have Electron settings.
  }

  if (process.env.SPOTIFY_CLIENT_ID) {
    return process.env.SPOTIFY_CLIENT_ID.trim();
  }

  // Backward-compatible project-level config.
  try {
    const file = path.join(__dirname, "..", "spotify-config.json");
    const config = JSON.parse(fs.readFileSync(file, "utf8"));
    return String(config.clientId || "").trim();
  } catch (error) {
    return "";
  }
}

function userDataPath() {
  if (!app || typeof app.getPath !== "function") {
    throw new Error("Spotify token storage requires the Electron app userData folder.");
  }
  return app.getPath("userData");
}

function tokenFile() {
  return path.join(userDataPath(), "spotify-token.bin");
}

// Token files have a marker so encrypted data cannot be mistaken for JSON.
function encodeTokenData(value) {
  const json = JSON.stringify(value);

  try {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return Buffer.concat([
        Buffer.from("DVSPOTIFY:ENC\n", "utf8"),
        safeStorage.encryptString(json)
      ]);
    }
  } catch (error) {
    console.warn(
      "[Spotify] OS encryption unavailable; storing tokens without encryption:",
      error.message
    );
  }

  return Buffer.from(`DVSPOTIFY:PLAIN\n${json}`, "utf8");
}

function decodeTokenData(raw) {
  const text = raw.toString("utf8");
  const encryptedPrefix = "DVSPOTIFY:ENC\n";
  const plainPrefix = "DVSPOTIFY:PLAIN\n";

  if (text.startsWith(encryptedPrefix)) {
    if (!safeStorage || !safeStorage.isEncryptionAvailable()) {
      throw new Error("Windows cannot decrypt the saved Spotify login on this device.");
    }

    return JSON.parse(
      safeStorage.decryptString(raw.subarray(Buffer.byteLength(encryptedPrefix)))
    );
  }

  if (text.startsWith(plainPrefix)) {
    return JSON.parse(text.slice(plainPrefix.length));
  }

  // Support legacy files from the previous provider version.
  try {
    return JSON.parse(text);
  } catch (plainError) {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return JSON.parse(safeStorage.decryptString(raw));
    }
    throw plainError;
  }
}

function loadTokens() {
  if (tokensLoaded) return;
  tokensLoaded = true;

  try {
    const raw = fs.readFileSync(tokenFile());
    const saved = decodeTokenData(raw);

    if (
      saved &&
      typeof saved.accessToken === "string" &&
      typeof saved.refreshToken === "string" &&
      Number.isFinite(Number(saved.expiresAt))
    ) {
      tokens = {
        accessToken: saved.accessToken,
        refreshToken: saved.refreshToken,
        expiresAt: Number(saved.expiresAt)
      };
    } else {
      tokens = null;
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn("[Spotify] Could not load saved login:", error.message);
    }
    tokens = null;
  }
}

function saveTokens() {
  let file;

  try {
    file = tokenFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });

    if (!tokens) {
      fs.rmSync(file, { force: true });
      return;
    }

    const temp = `${file}.tmp`;
    fs.writeFileSync(temp, encodeTokenData(tokens));
    fs.renameSync(temp, file);
  } catch (error) {
    console.warn("[Spotify] Could not save tokens:", error.message);

    if (file) {
      try {
        fs.rmSync(`${file}.tmp`, { force: true });
      } catch (_) {}
    }
  }
}

// ---------- Spotify token requests ----------

async function requestToken(params) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams(params)
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      body.error_description ||
      body.error ||
      `Spotify token request failed (HTTP ${response.status})`
    );

    error.status = response.status;
    error.code = body.error;
    throw error;
  }

  return body;
}

function applyTokenResponse(body) {
  if (!body.access_token) {
    throw new Error("Spotify did not return an access token.");
  }

  tokens = {
    accessToken: body.access_token,
    // Spotify does not always rotate refresh tokens.
    refreshToken: body.refresh_token || tokens?.refreshToken,
    expiresAt:
      Date.now() +
      (Number(body.expires_in) || 3600) * 1000 -
      60 * 1000
  };

  if (!tokens.refreshToken) {
    throw new Error("Spotify did not return a refresh token. Please connect again.");
  }

  saveTokens();
}

async function getAccessToken() {
  loadTokens();

  if (!tokens) return null;

  if (Date.now() < tokens.expiresAt) {
    return tokens.accessToken;
  }

  const clientId = getClientId();

  if (!clientId) {
    throw new Error("Spotify Client ID is missing. Add it in DailyView Settings.");
  }

  if (!tokens.refreshToken) {
    tokens = null;
    saveTokens();
    return null;
  }

  try {
    const body = await requestToken({
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
      client_id: clientId
    });

    applyTokenResponse(body);
    return tokens.accessToken;
  } catch (error) {
    // Only invalid_grant means the refresh token is no longer valid.
    // Other HTTP 400 errors must not destroy the saved login.
    if (error.code === "invalid_grant") {
      tokens = null;
      saveTokens();
    }

    throw error;
  }
}

// ---------- login: Authorization Code + PKCE ----------

const base64Url = buffer =>
  buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

function connect() {
  if (loginInProgress) return loginInProgress;

  const clientId = getClientId();

  if (!clientId) {
    return Promise.resolve({
      connected: false,
      configured: false,
      error: "Add your Spotify Client ID in DailyView Settings, then click Connect Spotify."
    });
  }

  loginInProgress = new Promise(resolve => {
    const verifier = base64Url(crypto.randomBytes(64));
    const challenge = base64Url(
      crypto.createHash("sha256").update(verifier).digest()
    );
    const state = base64Url(crypto.randomBytes(16));

    let finished = false;
    let timeout = null;

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, REDIRECT_URI);

      if (url.pathname !== "/callback") {
        res.writeHead(404).end("Not found");
        return;
      }

      const code = url.searchParams.get("code");
      const providerError = url.searchParams.get("error");
      const returnedState = url.searchParams.get("state");

      if (providerError || !code || returnedState !== state) {
        const detail = providerError
          ? `Spotify authorization was declined (${providerError}).`
          : "Spotify returned an invalid login response. Please try connecting again.";

        res.writeHead(400, {
          "Content-Type": "text/plain; charset=utf-8"
        });
        res.end(`${detail} You can close this tab.`);

        finish({
          connected: false,
          configured: true,
          error: detail
        });
        return;
      }

      try {
        const body = await requestToken({
          grant_type: "authorization_code",
          code,
          redirect_uri: REDIRECT_URI,
          client_id: clientId,
          code_verifier: verifier
        });

        applyTokenResponse(body);

        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8"
        });

        res.end(
          "<!doctype html><meta charset=\"utf-8\"><title>Spotify connected</title>" +
          "<body style=\"font:16px Segoe UI,sans-serif;background:#101318;color:#f2f4f7;display:grid;place-items:center;height:100vh\">" +
          "<h2>Spotify is connected to DailyView. You can close this tab.</h2></body>"
        );

        finish({
          connected: true,
          configured: true
        });
      } catch (error) {
        console.warn(
          "[Spotify] Authorization code exchange failed:",
          error.message
        );

        res.writeHead(500, {
          "Content-Type": "text/plain; charset=utf-8"
        });

        res.end(
          `Spotify could not finish connecting: ${error.message}. You can close this tab.`
        );

        finish({
          connected: false,
          configured: true,
          error: error.message
        });
      }
    });

    function finish(result) {
      if (finished) return;

      finished = true;

      if (timeout) clearTimeout(timeout);

      server.close();
      loginInProgress = null;
      resolve(result);
    }

    server.on("error", error => {
      console.warn("[Spotify] Login server error:", error.message);

      const message = error.code === "EADDRINUSE"
        ? `Port ${REDIRECT_PORT} is already in use. Close the other DailyView instance and try again.`
        : `Could not start Spotify's local login listener: ${error.message}`;

      finish({
        connected: false,
        configured: true,
        error: message
      });
    });

    server.listen(REDIRECT_PORT, "127.0.0.1", () => {
      const authUrl = new URL(AUTH_URL);

      authUrl.search = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: REDIRECT_URI,
        code_challenge_method: "S256",
        code_challenge: challenge,
        state,
        scope: SCOPES
      }).toString();

      timeout = setTimeout(() => {
        finish({
          connected: false,
          configured: true,
          error: "Spotify login timed out. Click Connect Spotify and complete the browser login within three minutes."
        });
      }, LOGIN_TIMEOUT_MS);

      Promise.resolve(shell.openExternal(authUrl.toString())).catch(error => {
        finish({
          connected: false,
          configured: true,
          error: `Could not open your browser: ${error.message}`
        });
      });
    });
  });

  return loginInProgress;
}

// ---------- now playing ----------

function pickArt(images) {
  if (!Array.isArray(images) || images.length === 0) return "";

  const sorted = [...images].sort(
    (a, b) => (a.width || 0) - (b.width || 0)
  );

  return (
    sorted.find(image => (image.width || 0) >= 200) ||
    sorted[sorted.length - 1]
  ).url || "";
}

async function getNowPlaying() {
  const configured = Boolean(getClientId());

  if (!configured) {
    return {
      configured: false,
      connected: false,
      error: "Spotify is not configured. Add your Client ID in DailyView Settings."
    };
  }

  let accessToken;

  try {
    accessToken = await getAccessToken();
  } catch (error) {
    loadTokens();

    return {
      configured,
      connected: Boolean(tokens),
      error: error.message
    };
  }

  if (!accessToken) {
    return {
      configured,
      connected: false
    };
  }

  try {
    const response = await fetch(API_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (response.status === 204) {
      return {
        configured,
        connected: true,
        track: null
      };
    }

    if (response.status === 401) {
      // Keep the refresh token. The next poll can refresh the access token.
      if (tokens) tokens.expiresAt = 0;

      return {
        configured,
        connected: true,
        error: "Spotify access token expired; refreshing login."
      };
    }

    if (response.status === 429) {
      const retryAfter =
        Number(response.headers.get("retry-after")) || 30;

      return {
        configured,
        connected: true,
        error: "Spotify is rate limiting requests.",
        retryAfterMs: retryAfter * 1000
      };
    }

    if (response.status === 403) {
      return {
        configured,
        connected: true,
        error: "Spotify denied playback access. Check that the app has the playback scopes requested by DailyView."
      };
    }

    if (!response.ok) {
      return {
        configured,
        connected: true,
        error: `Spotify playback request failed (HTTP ${response.status}).`
      };
    }

    const data = await response.json();
    const item = data.item;

    if (!item) {
      return {
        configured,
        connected: true,
        track: null
      };
    }

    const isEpisode = data.currently_playing_type === "episode";

    return {
      configured,
      connected: true,
      track: {
        title: item.name || "Unknown title",
        artist: isEpisode
          ? item.show?.name || "Podcast"
          : (item.artists || [])
              .map(artist => artist.name)
              .join(", "),
        artUrl: pickArt(
          isEpisode ? item.images : item.album?.images
        ),
        playing: Boolean(data.is_playing),
        progressMs: Number(data.progress_ms) || 0,
        durationMs: Number(item.duration_ms) || 0
      }
    };
  } catch (error) {
    return {
      configured,
      connected: true,
      error: error.message || "Spotify request failed."
    };
  }
}

function disconnect() {
  tokens = null;
  tokensLoaded = true;
  saveTokens();

  return {
    connected: false,
    configured: Boolean(getClientId())
  };
}

module.exports = {
  connect,
  getNowPlaying,
  disconnect
};
