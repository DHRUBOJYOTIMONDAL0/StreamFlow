# Production readiness and known limitations

This repository is a modular MVP / production-oriented starter. It is not a security-audited, high-availability production service.

## Media uploads

- The host chooses a file through the browser file picker. The browser cannot grant a website arbitrary access to Downloads/Desktop paths.
- The selected file is uploaded to the backend, and guests stream it from the backend's `/media` endpoint. Express static serving supports HTTP byte ranges for seeking.
- The upload directory is local and temporary. On many cloud platforms, including typical Render web-service filesystems, local files can be lost on redeploy/restart and storage is limited. Use private object storage with signed URLs and lifecycle cleanup for production.
- The current upload endpoint applies a configurable size limit and MIME allowlist. MIME types can be spoofed; production must inspect file signatures, scan uploads, enforce quotas, authenticate hosts, and isolate media processing.
- A single Node process is assumed. Uploaded files and room state are not shared across multiple instances.

## Room state and limits

- Rooms, participant presence and chat messages live in server memory only. They disappear when the process restarts or the room expires. This is intentional because the requested first version does not use MongoDB.
- Maximum room size is six participants total (one host + five friends).
- Host handoff is basic; the new host can control playback, but the UI's host metadata may require a refresh in edge cases.
- For multiple backend instances, add Redis for shared room state / Socket.IO adapter and a shared object store for media. Redis is not a permanent database replacement for user accounts; it is optional ephemeral coordination.

## WebRTC

- The sample uses a mesh topology and a public STUN server. For six participants, each browser can have up to five peer connections; upstream bandwidth and CPU load can become significant.
- STUN alone does not work on every network. Configure a reputable TURN provider with credentials and monitor relay bandwidth.
- For larger rooms, use an SFU such as LiveKit, mediasoup or Janus instead of full mesh.
- Camera and microphone permission must be granted by each user. Browsers require HTTPS except on localhost. The app requests camera/audio on room entry but cannot force permission or override device settings.
- Users should be clearly informed before audio/video is shared. Add explicit consent and privacy controls before public release.

## Video source compatibility

- Direct MP4/WebM and browser-supported formats are the most reliable.
- HLS is supported through hls.js when the source allows cross-origin access; Safari may use native HLS.
- DASH is not enabled in this starter; integrate dash.js as a separate adapter before claiming DASH support.
- Third-party site URLs are not equivalent to video-file URLs. Only providers that permit iframe embedding or provide an authorized playback integration can be supported. DRM, login walls, CSP/X-Frame-Options and provider restrictions cannot be bypassed.
- The unrestricted proxy in the original project was intentionally removed. Do not reintroduce an arbitrary URL proxy; it can enable SSRF, internal network access and abuse. If a provider integration is needed, implement strict host allowlists and redirect/IP validation.

## Security work required before public launch

- Add rate limits to upload, room creation, join and chat events.
- Add room invitation secrets / access control and abuse reporting.
- Authenticate hosts for uploads and enforce per-user/per-room quotas.
- Validate MIME by file signature, virus-scan uploads, and clean expired objects.
- Use secure cookies/tokens if accounts are introduced; do not trust display names as identities.
- Restrict CORS to exact production origins; configure CSP rather than disabling it globally.
- Add structured logging without logging private media URLs or personal data.
- Add automated tests, dependency scanning, monitoring, backups for any persistent data, and operational alerts.
- Do not expose development error details to public users.

## Render / free hosting caveat

Free instances may sleep, restart, have limited CPU/memory/storage, and interrupt long-lived WebSocket sessions. This can terminate rooms and local uploads. Use an always-on service for real watch parties and object storage for local media. TURN relay traffic may incur separate costs.
