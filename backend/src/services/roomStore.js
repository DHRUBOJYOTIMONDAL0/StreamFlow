import { randomBytes } from 'node:crypto';

const rooms = new Map();
const makeId = () => randomBytes(8).toString('hex').toUpperCase();

export function createRoom({ hostId, hostName, media }) {
  let id;
  do { id = makeId(); } while (rooms.has(id));
  const room = {
    id, hostId, hostName, media: media || null,
    playback: { paused: true, currentTime: 0, playbackRate: 1, updatedAt: Date.now() },
    participants: new Map([[hostId, { id: hostId, name: hostName, joinedAt: Date.now(), isHost: true }]]),
    messages: [], createdAt: Date.now(), lastActivity: Date.now()
  };
  rooms.set(id, room);
  return room;
}
export const getRoom = (id) => rooms.get(String(id || '').toUpperCase());
export function publicRoom(room) {
  return { id: room.id, hostName: room.hostName, media: room.media, playback: room.playback, participants: [...room.participants.values()].map(({ id, name, isHost }) => ({ id, name, isHost })) };
}
export function removeParticipant(room, socketId) {
  const participant = room.participants.get(socketId);
  room.participants.delete(socketId);
  room.lastActivity = Date.now();
  if (participant?.isHost && room.participants.size) {
    const next = room.participants.values().next().value;
    next.isHost = true; room.hostId = next.id; room.hostName = next.name;
  }
  if (!room.participants.size) rooms.delete(room.id);
  return participant;
}
export function cleanupRooms(ttlMs) {
  const now = Date.now();
  for (const [id, room] of rooms) if (now - room.lastActivity > ttlMs) rooms.delete(id);
}
