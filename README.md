# StreamFlow — Watch Together

A modular watch-party starter built with React + TypeScript, Node.js + Express, Socket.IO and WebRTC. It supports direct video URLs, host-uploaded local video files, room invitations, synchronized host playback, ephemeral room chat, and draggable/resizable webcam tiles.

> This is a production-oriented starter, not a fully audited production service. Read `docs/PRODUCTION_NOTES.md` before public deployment.

## Features

- Purple dark responsive interface.
- Host enters a display name and supplies a video URL or selects a local file.
- Host creates a room and shares `/room/ROOMCODE` with friends.
- Guests enter a display name and join the same room.
- Maximum **6 participants total**: one host plus up to five friends.
- Host-controlled play, pause, seek and playback speed synchronization.
- Live Socket.IO chat (session-only; messages are not persisted).
- Camera/microphone permission request when a participant joins; independent camera and mic toggles.
- WebRTC mesh signaling for participant media. A TURN server is strongly recommended for reliable internet connectivity.
- Webcam tiles can be dragged and resized in the player area.
- Local video upload is streamed from the backend using normal HTTP byte-range support.
- Universal source detection routes direct MP4/WebM/OGG/MOV, HLS, MPEG-DASH where the browser supports it, YouTube, Vimeo, Dailymotion (with a configured official Player ID), Internet Archive and explicitly allowlisted iframe providers to the appropriate player.
- No MongoDB and no account system.

## Requirements

- Node.js 20 LTS or newer (Node 22 LTS recommended).
- npm 10 or newer.
- Modern browser with WebRTC support.

## Local setup (macOS / Windows / Linux)

1. Extract the ZIP.
2. Open the `StreamFlow` folder in VS Code.
3. Copy `backend/.env.example` to `backend/.env` and, when needed, `frontend/.env.example` to `frontend/.env`.
4. Install dependencies from the project root:

   ```bash
   npm install
   ```

5. Start frontend and backend together:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:5173`.

Backend health check: `http://localhost:4000/api/health`.

## Create a watch party

1. Paste a direct video URL (MP4/WebM or compatible HLS) **or** click **Choose a video from your computer**.
2. Select your Downloads/Desktop video using the browser file picker. The file is uploaded to the backend's temporary upload folder so remote guests can access it. The browser cannot share a local path directly.
3. Enter your display name.
4. Click **Create watch room**.
5. Use **Invite friends** to copy the room link.
6. Friends open the link, enter their names and join.
7. The browser asks each participant for camera and microphone permission. If denied, video and chat still work.

## Environment variables

See `.env.example`:

- `PORT`: backend port (default 4000)
- `CLIENT_ORIGIN`: allowed frontend origin(s), comma-separated
- `MAX_UPLOAD_MB`: local video upload cap (default 1024 MB; lower it for constrained hosts)
- `UPLOAD_DIR`: upload directory (default `./uploads`)
- `ROOM_TTL_MINUTES`: room inactivity expiry (default 240 minutes)
- `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`: optional TURN server credentials

Frontend build variables:

- `VITE_API_URL` and `VITE_SOCKET_URL`: backend origins when they differ from the frontend origin.
- `VITE_DAILYMOTION_PLAYER_ID`: required by Dailymotion's current official web embed flow.
- `VITE_EMBED_ALLOWLIST`: optional comma-separated domains whose operators explicitly permit iframe embedding. Unknown web pages are never treated as direct media and are never proxied.

## Tests

```bash
npm test
```

The included Node.js unit tests cover in-memory room creation and host promotion. They do not replace browser/WebRTC end-to-end tests.

## Build

```bash
npm run build
```

## Deployment overview

- Deploy `frontend` as a static site or serve its `dist` directory through a web server.
- Deploy `backend` as a persistent Node web service.
- Set `CLIENT_ORIGIN` to the exact deployed frontend origin.
- Set `VITE_API_URL` and `VITE_SOCKET_URL` in the frontend build environment if frontend and backend use different domains.
- Configure HTTPS and a TURN provider.
- Use durable object storage (S3-compatible storage, Cloudflare R2, etc.) for uploaded media in production. Render's local filesystem may be ephemeral and is not suitable for permanent user media.

See `docs/PRODUCTION_NOTES.md` for limitations, security requirements and scaling notes.

## Existing project

The original uploaded project is preserved under `legacy-original/` for reference. Its original unrestricted proxy is not carried into the new runtime because an unrestricted URL proxy creates serious SSRF and abuse risks.

## Custom layout controls

- Drag webcam tiles within the video stage.
- Resize each webcam tile with its small range control.
- Show/hide chat, move it left or right, and adjust its width.
- Chat and webcam layout positions are currently per-session UI state; persistent saved layout presets are a follow-up feature.
