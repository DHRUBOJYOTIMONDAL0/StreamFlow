import { createRoom, getRoom, publicRoom, removeParticipant } from '../services/roomStore.js';

const cleanName = (value) => String(value || '').trim().replace(/[<>\u0000-\u001f]/g, '').slice(0, 28);
const cleanText = (value) => String(value || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 1000);
const driveHosts = new Set(['drive.google.com', 'www.drive.google.com', 'docs.google.com', 'www.docs.google.com']);
const driveIdPattern = /^[A-Za-z0-9_-]{10,200}$/;
const validMedia = (media) => {
  if (!media || typeof media !== 'object') return null;
  const url = String(media.url || '');
  if (media.type === 'local' && url.startsWith('/media/')) return { type: 'local', kind: 'local', url, title: String(media.title || 'Local video').slice(0, 160) };
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (media.kind === 'google-drive') {
      const driveId = String(media.driveFileId || '').trim();
      if (!driveIdPattern.test(driveId) || !driveHosts.has(parsed.hostname.toLowerCase()) || parsed.pathname !== `/file/d/${driveId}/preview`) return null;
      const previewUrl = `https://drive.google.com/file/d/${driveId}/preview`;
      const externalUrl = typeof media.externalUrl === 'string' ? new URL(media.externalUrl) : parsed;
      if (!['http:', 'https:'].includes(externalUrl.protocol) || !driveHosts.has(externalUrl.hostname.toLowerCase())) return null;
      return { type: 'url', kind: 'google-drive', provider: 'Google Drive', driveFileId: driveId, url: previewUrl, embedUrl: previewUrl, externalUrl: externalUrl.href, title: String(media.title || 'Google Drive video').slice(0, 160) };
    }
    return { type: 'url', kind: typeof media.kind === 'string' ? media.kind : undefined, provider: typeof media.provider === 'string' ? media.provider.slice(0, 80) : undefined, url: parsed.href, title: String(media.title || parsed.hostname).slice(0, 160) };
  } catch { return null; }
};

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('room:create', ({ name, media } = {}, ack = () => {}) => {
      const displayName = cleanName(name);
      const source = validMedia(media);
      if (!displayName) return ack({ ok: false, error: 'Enter your name.' });
      if (!source) return ack({ ok: false, error: 'Choose a supported video URL or upload a local video first.' });
      const room = createRoom({ hostId: socket.id, hostName: displayName, media: source });
      socket.join(room.id); socket.data.roomId = room.id;
      ack({ ok: true, room: publicRoom(room), selfId: socket.id });
      io.to(room.id).emit('room:state', publicRoom(room));
    });

    socket.on('room:join', ({ roomId, name } = {}, ack = () => {}) => {
      const room = getRoom(roomId); const displayName = cleanName(name);
      if (!displayName) return ack({ ok: false, error: 'Enter your name.' });
      if (!room) return ack({ ok: false, error: 'Room not found. The host may have left or the server may have restarted.' });
      if (room.participants.size >= 6) return ack({ ok: false, error: 'This room is full (maximum: host plus five friends).' });
      room.participants.set(socket.id, { id: socket.id, name: displayName, joinedAt: Date.now(), isHost: false });
      room.lastActivity = Date.now(); socket.join(room.id); socket.data.roomId = room.id;
      ack({ ok: true, room: publicRoom(room), selfId: socket.id });
      socket.to(room.id).emit('participant:joined', { id: socket.id, name: displayName });
      io.to(room.id).emit('room:state', publicRoom(room));
    });

    socket.on('video:command', (command = {}) => {
      const room = getRoom(socket.data.roomId); if (!room) return;
      const participant = room.participants.get(socket.id); if (!participant) return;
      if (!participant.isHost) return socket.emit('room:error', 'Only the host can control playback in this room.');
      const next = {
        paused: typeof command.paused === 'boolean' ? command.paused : room.playback.paused,
        currentTime: Number.isFinite(command.currentTime) ? Math.max(0, command.currentTime) : room.playback.currentTime,
        playbackRate: Number.isFinite(command.playbackRate) ? Math.min(2, Math.max(0.5, command.playbackRate)) : room.playback.playbackRate,
        updatedAt: Date.now()
      };
      room.playback = next; room.lastActivity = Date.now();
      socket.to(room.id).emit('video:sync', next);
    });

    socket.on('video:change', ({ media } = {}) => {
      const room = getRoom(socket.data.roomId); if (!room) return;
      if (!room.participants.get(socket.id)?.isHost) return;
      const source = validMedia(media); if (!source) return;
      room.media = source; room.playback = { paused: true, currentTime: 0, playbackRate: 1, updatedAt: Date.now() };
      io.to(room.id).emit('video:changed', { media: source, playback: room.playback });
    });

    socket.on('chat:send', ({ text } = {}) => {
      const room = getRoom(socket.data.roomId); if (!room) return;
      const participant = room.participants.get(socket.id); const message = cleanText(text);
      if (!participant || !message) return;
      const payload = { id: `${Date.now()}-${socket.id}`, senderId: socket.id, senderName: participant.name, text: message, createdAt: new Date().toISOString() };
      room.messages.push(payload); if (room.messages.length > 100) room.messages.shift();
      room.lastActivity = Date.now(); io.to(room.id).emit('chat:message', payload);
    });

    socket.on('webrtc:signal', ({ to, signal } = {}) => {
      if (typeof to !== 'string' || !signal || typeof signal !== 'object') return;
      const room = getRoom(socket.data.roomId); if (!room?.participants.has(to) || !room.participants.has(socket.id)) return;
      io.to(to).emit('webrtc:signal', { from: socket.id, signal });
    });

    socket.on('room:leave', () => leaveRoom(socket, io));
    socket.on('disconnect', () => leaveRoom(socket, io));
  });
}
function leaveRoom(socket, io) {
  const room = getRoom(socket.data.roomId); if (!room) return;
  const participant = removeParticipant(room, socket.id); socket.leave(room.id); delete socket.data.roomId;
  if (participant) io.to(room.id).emit('participant:left', { id: socket.id, name: participant.name });
  if (room.participants.size) io.to(room.id).emit('room:state', publicRoom(room));
}
