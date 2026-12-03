# DailyView: connecting Reclaim and Google Calendar

DailyView stays in demo mode until you add credentials. Then it syncs every 60 seconds.

## Reclaim (tasks, habits, start work, mark done)
1. Open https://app.reclaim.ai/settings/developer and generate an API key.
2. Put it in `reclaim-config.json`:  { "apiKey": "your-key" }
3. Run `npm run check-reclaim` to confirm it can read your tasks and habits.

## Google Calendar (the real schedule, read-only)
1. https://console.cloud.google.com -> new project -> enable "Google Calendar API".
2. OAuth consent screen: External, then publish it ("In production"). Leaving it on
   "Testing" makes Google expire the login every 7 days.
3. Credentials -> Create OAuth client ID -> "Desktop app".
4. Put the client ID and secret in `google-config.json`.
5. `npm start`, click "Connect Google Calendar" (top right of the calendar), approve once.
   Google shows an "unverified app" warning for your own project; that is expected.

Optional in google-config.json: "excludeCalendars": ["Holidays in United States"]

## Spotify
See spotify-config.json (client ID only, redirect URI http://127.0.0.1:8888/callback).

The line at the top right of the calendar shows sync status ("Reclaim ✓ · Google ✓ · 2:41 PM")
and any error text.
