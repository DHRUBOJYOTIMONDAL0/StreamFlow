import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { Participant } from '../types';

type RemotePeer = { id: string; name: string; stream: MediaStream };
const configuredTurn = import.meta.env.VITE_TURN_URL;
const ICE_SERVERS: RTCConfiguration = { iceServers: [
  { urls: 'stun:stun.l.google.com:19302' },
  ...(configuredTurn ? [{ urls: configuredTurn, username: import.meta.env.VITE_TURN_USERNAME || '', credential: import.meta.env.VITE_TURN_CREDENTIAL || '' }] : [])
] };

export function useWebRTC(socket: Socket, selfId: string, participants: Participant[], localStream: MediaStream | null) {
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const [remotePeers, setRemotePeers] = useState<RemotePeer[]>([]);
  useEffect(() => {
    if (!selfId || !localStream) return;
    const createPeer = (peerId: string, peerName: string) => {
      let pc = peers.current.get(peerId);
      if (pc) return pc;
      pc = new RTCPeerConnection(ICE_SERVERS);
      localStream.getTracks().forEach(track => pc!.addTrack(track, localStream));
      pc.onicecandidate = event => { if (event.candidate) socket.emit('webrtc:signal', { to: peerId, signal: { candidate: event.candidate } }); };
      pc.ontrack = event => {
        const stream = event.streams[0];
        setRemotePeers(current => [...current.filter(peer => peer.id !== peerId), { id: peerId, name: peerName, stream }]);
      };
      pc.onconnectionstatechange = () => {
        if (['failed', 'closed', 'disconnected'].includes(pc!.connectionState)) {
          setRemotePeers(current => current.filter(peer => peer.id !== peerId));
        }
      };
      peers.current.set(peerId, pc);
      return pc;
    };
    const onSignal = async ({ from, signal }: { from: string; signal: RTCSessionDescriptionInit | { candidate: RTCIceCandidateInit } }) => {
      const person = participants.find(p => p.id === from); if (!person) return;
      const pc = createPeer(from, person.name);
      try {
        if ('candidate' in signal) await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        else if (signal.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
          socket.emit('webrtc:signal', { to: from, signal: pc.localDescription });
        } else if (signal.type === 'answer') await pc.setRemoteDescription(new RTCSessionDescription(signal));
      } catch (error) { console.warn('WebRTC signaling error', error); }
    };
    socket.on('webrtc:signal', onSignal);
    participants.filter(p => p.id !== selfId && selfId.localeCompare(p.id) < 0).forEach(async p => {
      const pc = createPeer(p.id, p.name);
      if (pc.signalingState !== 'stable') return;
      try { const offer = await pc.createOffer(); await pc.setLocalDescription(offer); socket.emit('webrtc:signal', { to: p.id, signal: pc.localDescription }); } catch (error) { console.warn('WebRTC offer error', error); }
    });
    return () => {
      socket.off('webrtc:signal', onSignal);
    };
  }, [socket, selfId, participants, localStream]);
  useEffect(() => () => { peers.current.forEach(pc => pc.close()); peers.current.clear(); }, []);
  return remotePeers;
}
