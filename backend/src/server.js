import express from 'express';
import http from 'node:http';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from 'socket.io';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import { config } from './config/env.js';
import mediaRoutes from './routes/mediaRoutes.js';
import { registerSocketHandlers } from './sockets/registerSocketHandlers.js';
import { cleanupRooms } from './services/roomStore.js';

const app = express(); const server = http.createServer(app);
const allowedOrigins = config.clientOrigin.split(',').map((v) => v.trim().replace(/\/$/, '')).filter(Boolean);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST'], credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'streamflow-server', time: new Date().toISOString() }));
app.use('/api/media', mediaRoutes);
const uploadRoot = path.resolve(process.cwd(), config.uploadDir);
const mediaTypes = { '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogg': 'video/ogg', '.ogv': 'video/ogg', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v', '.mkv': 'video/x-matroska' };
app.get('/media/:filename', async (req, res, next) => {
  try {
    const filename = decodeURIComponent(req.params.filename);
    if (!filename || path.basename(filename) !== filename) return res.status(400).json({ error: 'Invalid media filename.' });
    const fullPath = path.join(uploadRoot, filename);
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) return res.status(404).end();
    const size = stat.size;
    const rangeHeader = req.headers.range;
    let start = 0; let end = size - 1; let status = 200;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (!match) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      if (!match[1] && match[2]) { const suffixLength = Number(match[2]); if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return res.status(416).set('Content-Range', `bytes */${size}`).end(); start = Math.max(size - suffixLength, 0); }
      else { if (match[1]) start = Number(match[1]); if (match[2]) end = Number(match[2]); }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || start >= size) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      end = Math.min(end, size - 1); status = 206;
    }
    res.status(status).set({ 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'Content-Type': mediaTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream', 'Content-Length': String(end - start + 1) });
    if (status === 206) res.set('Content-Range', `bytes ${start}-${end}/${size}`);
    createReadStream(fullPath, { start, end }).on('error', next).pipe(res);
  } catch (error) {
    if (error?.code === 'ENOENT') return res.status(404).end();
    next(error);
  }
});
app.use('/media', express.static(uploadRoot, { acceptRanges: true, fallthrough: false, setHeaders(res) { res.setHeader('Cache-Control', 'private, max-age=3600'); } }));
app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `Video exceeds the configured upload limit (${Math.round(config.maxUploadBytes / 1024 / 1024)} MB).` });
  if (err) return res.status(400).json({ error: err.message || 'Request failed.' });
  res.status(500).json({ error: 'Unexpected server error.' });
});
const io = new Server(server, { cors: { origin: allowedOrigins, methods: ['GET', 'POST'], credentials: true }, maxHttpBufferSize: 1e6, pingInterval: 25000, pingTimeout: 20000 });
registerSocketHandlers(io);
setInterval(() => cleanupRooms(config.roomTtlMs), 60_000).unref();
async function cleanupOldUploads() {
  try {
    const files = await fs.readdir(uploadRoot, { withFileTypes: true });
    for (const file of files) {
      if (!file.isFile()) continue;
      const fullPath = path.join(uploadRoot, file.name);
      const stat = await fs.stat(fullPath);
      if (Date.now() - stat.mtimeMs > 24 * 60 * 60 * 1000) await fs.unlink(fullPath).catch(() => {});
    }
  } catch (error) { console.warn('Upload cleanup warning:', error.message); }
}
cleanupOldUploads();
setInterval(cleanupOldUploads, 60 * 60 * 1000).unref();
server.listen(config.port, () => console.log(`StreamFlow API + Socket.IO listening on http://localhost:${config.port}`));
