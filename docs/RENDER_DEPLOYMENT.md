# Render deployment outline

Use two Render services so the React client and persistent Node/Socket.IO server can be deployed independently.

## 1. Push the project to GitHub

1. Create a GitHub repository.
2. From the project root run:

   ```bash
   git init
   git add .
   git commit -m "Initial StreamFlow watch party"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPOSITORY_URL
   git push -u origin main
   ```

## 2. Deploy the backend Web Service

Create a Render **Web Service** connected to the repository:

- Root Directory: `backend`
- Runtime: Node
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/api/health`

Environment variables:

```text
PORT=10000
CLIENT_ORIGIN=https://YOUR-FRONTEND.onrender.com
MAX_UPLOAD_MB=1024
UPLOAD_DIR=./uploads
ROOM_TTL_MINUTES=240
```

Use the actual port assigned by the platform if it requires a fixed port; the server also reads `PORT` from the environment.

## 3. Deploy the frontend Static Site

Create a Render **Static Site** connected to the same repository:

- Root Directory: `frontend`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`

Environment variables (set before the build):

```text
VITE_API_URL=https://YOUR-BACKEND.onrender.com
VITE_SOCKET_URL=https://YOUR-BACKEND.onrender.com
VITE_TURN_URL=YOUR_TURN_URL
VITE_TURN_USERNAME=YOUR_TURN_USERNAME
VITE_TURN_CREDENTIAL=YOUR_TURN_CREDENTIAL
VITE_DAILYMOTION_PLAYER_ID=YOUR_DAILYMOTION_PLAYER_ID
# Optional; only add domains whose operators permit iframe embedding.
VITE_EMBED_ALLOWLIST=
```

Add a rewrite rule for client-side routing:

- Source: `/*`
- Destination: `/index.html`
- Action: Rewrite

After the frontend URL is known, update the backend `CLIENT_ORIGIN` to that exact URL and redeploy the backend.

## 4. Important deployment caveats

- Use HTTPS. Browser webcam/microphone permissions require a secure context except on localhost.
- Socket.IO requires WebSocket support. Use an always-on backend for reliable rooms; sleeping/restarting instances disconnect participants.
- A TURN server is strongly recommended. STUN-only connections will fail on some networks. TURN relay traffic may cost extra.
- The current upload folder is local temporary storage. For reliable hosted local-file sharing, attach durable storage where supported or replace the upload route with private object storage (S3-compatible/R2) and signed URLs. Do not treat an ephemeral free-tier filesystem as permanent storage.
- A single backend instance is assumed. Multiple instances require shared ephemeral room coordination (for example Redis + Socket.IO adapter) and shared media storage.
- Check the current hosting provider's request-size, disk, bandwidth, timeout and WebSocket limits before enabling large uploads.
