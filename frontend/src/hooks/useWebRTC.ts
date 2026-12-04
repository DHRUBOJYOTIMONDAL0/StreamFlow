import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { Participant } from '../types';

type RemotePeer = { id: string; name: string; stream: MediaStream };
type Signal = RTCSessionDescriptionInit | { candidate: RTCIceCandidateInit };

const configuredTurn = import.meta.env.VITE_TURN_URL;
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    ...(configuredTurn ? [{ urls: configuredTurn, username: import.meta.env.VITE_TURN_USERNAME || '', credential: import.meta.env.VITE_TURN_CREDENTIAL || '' }] : [])
  ]
};

export function useWebRTC(socket: Socket, selfId: string, participants: Participant[], localStream: MediaStream | null) {
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const remoteStreams = useRef(new Map<string, MediaStream>());
  const pendingCandidates = useRef(new Map<string, RTCIceCandidateInit[]>());
  const waitingSignals = useRef<Array<{ from: string; signal: Signal }>>([]);
  const [remotePeers, setRemotePeers] = useState<RemotePeer[]>([]);

  useEffect(() => {
    if (!selfId) return;
    // Keep listening while getUserMedia is still opening. The other peer may
    // send its offer first, especially on mobile devices.
    if (!localStream) {
      const waitForMedia = (payload: { from: string; signal: Signal }) => waitingSignals.current.push(payload);
      socket.on('webrtc:signal', waitForMedia);
      return () => { socket.off('webrtc:signal', waitForMedia); };
    }
    let disposed = false;

    const removePeer = (peerId: string, pc?: RTCPeerConnection) => {
      if (pc && peers.current.get(peerId) !== pc) return;
      if (!pc) peers.current.get(peerId)?.close();
      peers.current.delete(peerId);
      remoteStreams.current.delete(peerId);
      pendingCandidates.current.delete(peerId);
      setRemotePeers(current => current.filter(peer => peer.id !== peerId));
    };

    const createPeer = (peerId: string, peerName: string) => {
      const existing = peers.current.get(peerId);
      if (existing && existing.connectionState !== 'failed' && existing.connectionState !== 'closed') return existing;
      if (existing) removePeer(peerId, existing);

      const pc = new RTCPeerConnection(ICE_SERVERS);
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
      pc.onicecandidate = event => {
        if (event.candidate) socket.emit('webrtc:signal', { to: peerId, signal: { candidate: event.candidate.toJSON() } });
      };
      pc.ontrack = event => {
        const stream = remoteStreams.current.get(peerId) || new MediaStream();
        if (!stream.getTracks().some(track => track.id === event.track.id)) stream.addTrack(event.track);
        remoteStreams.current.set(peerId, stream);
        setRemotePeers(current => [...current.filter(peer => peer.id !== peerId), { id: peerId, name: peerName, stream }]);
      };
      pc.onconnectionstatechange = () => {
        if (['failed', 'closed'].includes(pc.connectionState)) removePeer(peerId, pc);
        if (pc.connectionState === 'disconnected') window.setTimeout(() => {
          if (pc.connectionState === 'disconnected') removePeer(peerId, pc);
        }, 5000);
      };
      peers.current.set(peerId, pc);
      return pc;
    };

    const flushCandidates = async (peerId: string, pc: RTCPeerConnection) => {
      const queued = pendingCandidates.current.get(peerId) || [];
      pendingCandidates.current.delete(peerId);
      for (const candidate of queued) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); }
        catch (error) { console.warn('WebRTC ICE candidate error', error); }
      }
    };

    const onSignal = async ({ from, signal }: { from: string; signal: Signal }) => {
      if (disposed) return;
      // A signal can arrive in the same event loop turn as room:state. Do not
      // drop it just because the participant list has not rendered yet.
      const person = participants.find(participant => participant.id === from);
      const pc = createPeer(from, person?.name || 'Participant');
      try {
        if ('candidate' in signal) {
          if (!pc.remoteDescription) pendingCandidates.current.set(from, [...(pendingCandidates.current.get(from) || []), signal.candidate]);
          else await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          return;
        }
        if (signal.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          await flushCandidates(from, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('webrtc:signal', { to: from, signal: pc.localDescription });
        } else if (signal.type === 'answer' && pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          await flushCandidates(from, pc);
        }
      } catch (error) { console.warn('WebRTC signaling error', error); }
    };

    socket.on('webrtc:signal', onSignal);
    const queuedSignals = waitingSignals.current.splice(0);
    queuedSignals.forEach(signal => { void onSignal(signal); });
    participants.filter(participant => participant.id !== selfId && selfId.localeCompare(participant.id) < 0).forEach(async participant => {
      const pc = createPeer(participant.id, participant.name);
      if (pc.signalingState !== 'stable') return;
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:signal', { to: participant.id, signal: pc.localDescription });
      } catch (error) { console.warn('WebRTC offer error', error); }
    });

    return () => { disposed = true; socket.off('webrtc:signal', onSignal); };
  }, [socket, selfId, participants, localStream]);

  useEffect(() => () => {
    peers.current.forEach(pc => pc.close());
    peers.current.clear();
    remoteStreams.current.clear();
    pendingCandidates.current.clear();
  }, []);

  return remotePeers;
}
