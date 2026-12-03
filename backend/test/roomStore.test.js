import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, getRoom, publicRoom, removeParticipant } from '../src/services/roomStore.js';

test('creates a room with a host and exposes a safe public view', () => {
  const room = createRoom({ hostId: 'host-socket', hostName: 'Host', media: { type: 'url', url: 'https://example.test/movie.mp4', title: 'movie.mp4' } });
  assert.equal(getRoom(room.id), room);
  const view = publicRoom(room);
  assert.equal(view.participants.length, 1);
  assert.equal(view.participants[0].isHost, true);
  assert.equal(view.hostName, 'Host');
});

test('removes participants and promotes a remaining participant when host leaves', () => {
  const room = createRoom({ hostId: 'host', hostName: 'Host', media: null });
  room.participants.set('guest', { id: 'guest', name: 'Guest', joinedAt: Date.now(), isHost: false });
  removeParticipant(room, 'host');
  assert.equal(room.hostId, 'guest');
  assert.equal(room.hostName, 'Guest');
  assert.equal(room.participants.get('guest').isHost, true);
});
