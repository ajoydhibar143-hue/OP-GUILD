# OP-GUILD

Guild glory bot — OP GUILD Glory Tracker.

CSV-upload based guild dashboard. An administrator supplies Glory values; the app does not log into Free Fire, automate gameplay, or collect game data directly.

## Features

- Overall Glory leaderboard
- Group 1 and Group 2 roster panels (target: 4 players each)
- Player name, UID, group, and Glory
- Admin-key protected CSV upload
- Glory update history
- Dashboard refreshes every 60 seconds
- Health check at `/api/health`

## Run locally

Requires Node.js 20+.

```bash
npm install
```

Set an admin key before starting:

```bash
# Linux/macOS
ADMIN_KEY="replace-with-a-long-random-secret" npm start
```

On Windows PowerShell:

```powershell
$env:ADMIN_KEY="replace-with-a-long-random-secret"
npm start
```

Open `http://localhost:3000`.

## CSV format

The CSV must contain these headers:

```csv
name,uid,glory,group
Player One,123456789,2500,1
Player Two,987654321,2300,2
```

Use group `1` or `2` (also accepts `Group 1` / `Group 2`). Uploading a CSV updates players by UID and records each imported Glory value in history. Only valid rows are imported.

## Deploy to Render

This repository includes `render.yaml` for creating the web service. In Render, create a **Blueprint Instance** for this repository, then set the secret `ADMIN_KEY` when prompted. Use a long, private value; never commit the real key to GitHub.

The app listens on Render's `PORT` and exposes `/api/health` as its health check. The database is stored in `data/db.json`. Some hosting plans use ephemeral local storage, which can lose data on restart or redeploy. Use a service with persistent storage or configure a persistent database before relying on the tracker long-term. GitHub stores the project code; it is not the live server.

## Security

- Keep `ADMIN_KEY` in the hosting provider's environment settings, not in source control.
- The admin key is sent in the `x-admin-key` request header. Use HTTPS in production.
- The app's local database and uploaded CSV files are excluded from Git by `.gitignore`.
