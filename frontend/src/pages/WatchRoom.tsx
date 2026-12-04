import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Link2, LogOut, MessageCircle, Mic, MicOff, Users, Video, VideoOff, Wifi } from 'lucide-react';
import type { Socket } from 'socket.io-client';
import { ChatPanel } from '../components/ChatPanel';
import { VideoPlayer } from '../components/VideoPlayer';
import { WebcamTile } from '../components/WebcamTile';
import { useWebRTC } from '../hooks/useWebRTC';
import type { ChatMessage, Participant, PlaybackState, RoomState } from '../types';

type Props = { socket: Socket; roomId: string; onExit: () => void };
export function WatchRoom({ socket, roomId, onExit }: Props) {
  const [room, setRoom] = useState<RoomState | null>(null); const [selfId, setSelfId] = useState(''); const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [name, setName] = useState(sessionStorage.getItem('sf-name') || ''); const [joinError, setJoinError] = useState(''); const [joining, setJoining] = useState(false); const [cameraOn, setCameraOn] = useState(true); const [micOn, setMicOn] = useState(true); const [localStream, setLocalStream] = useState<MediaStream | null>(null); const [mediaError, setMediaError] = useState(''); const [mediaRetry, setMediaRetry] = useState(0); const [chatOpen, setChatOpen] = useState(true); const [chatSide, setChatSide] = useState<'left' | 'right'>('right'); const [chatWidth, setChatWidth] = useState(320); const [copied, setCopied] = useState(false); const [playerError, setPlayerError] = useState('');
  const storedHostRoom = sessionStorage.getItem('sf-host-room'); const storedHostSocket = sessionStorage.getItem('sf-host-socket');
  const storedAsHost = !!(storedHostRoom === roomId && storedHostSocket && storedHostSocket === socket.id);
  const isHost = room ? room.participants.some(person => person.id === selfId && person.isHost) : storedAsHost;
  const participants: Participant[] = room?.participants || [];
  const remotePeers = useWebRTC(socket, selfId, participants, localStream);
  const playback = room?.playback || { paused: true, currentTime: 0, playbackRate: 1, updatedAt: 0 };
  const playbackRef = useRef(playback); playbackRef.current = playback;

  useEffect(() => {
    const onState = (state: RoomState) => { setRoom(state); setPlayerError(''); };
    const onSync = (state: PlaybackState) => setRoom(current => current ? { ...current, playback: state } : current);
    const onChanged = ({ media, playback: nextPlayback }: { media: RoomState['media']; playback: PlaybackState }) => setRoom(current => current ? { ...current, media, playback: nextPlayback } : current);
    const onMessage = (message: ChatMessage) => setMessages(current => [...current, message]);
    const onError = (message: string) => setJoinError(message);
    const onConnectError = () => setJoinError('Could not connect to the StreamFlow server. Check the backend deployment and try again.');
    const onLeft = () => setMediaError('A participant left the room.');
    socket.on('room:state', onState); socket.on('video:sync', onSync); socket.on('video:changed', onChanged); socket.on('chat:message', onMessage); socket.on('room:error', onError); socket.on('connect_error', onConnectError); socket.on('participant:left', onLeft);
    if (!socket.connected) socket.connect();
    const enter = () => {
      if (isHost) {
        const saved = sessionStorage.getItem('sf-room-state');
        if (saved) { try { setRoom(JSON.parse(saved)); setSelfId(socket.id || ''); } catch { setJoinError('Could not restore the host room.'); } }
        else setJoinError('Host room is no longer active. Create a new room.');
      } else if (name.trim()) {
        setJoining(true); socket.emit('room:join', { roomId, name: name.trim() }, (result: any) => {
          setJoining(false); if (!result?.ok) return setJoinError(result?.error || 'Unable to join room.');
          setRoom(result.room); setSelfId(result.selfId); sessionStorage.setItem('sf-name', name.trim());
        });
      }
    };
    if (socket.connected) enter(); else socket.once('connect', enter);
    return () => { socket.off('room:state', onState); socket.off('video:sync', onSync); socket.off('video:changed', onChanged); socket.off('chat:message', onMessage); socket.off('room:error', onError); socket.off('connect_error', onConnectError); socket.off('participant:left', onLeft); socket.off('connect', enter); };
  }, [socket, roomId, isHost]);

  useEffect(() => {
    if (!room || localStream) return;
    let active = true;
    const getMedia = async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser does not support camera and microphone access.');
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (combinedError) {
        // Keep the working device when a camera or microphone is blocked/busy.
        const tracks: MediaStreamTrack[] = [];
        try { tracks.push(...(await navigator.mediaDevices.getUserMedia({ video: true })).getVideoTracks()); } catch { /* camera unavailable */ }
        try { tracks.push(...(await navigator.mediaDevices.getUserMedia({ audio: true })).getAudioTracks()); } catch { /* microphone unavailable */ }
        if (!tracks.length) throw combinedError;
        return new MediaStream(tracks);
      }
    };
    getMedia().then(stream => {
      if (!active) { stream.getTracks().forEach(track => track.stop()); return; }
      setLocalStream(stream);
      setCameraOn(stream.getVideoTracks().length > 0);
      setMicOn(stream.getAudioTracks().length > 0);
      setMediaError('');
    }).catch(() => {
      if (active) setMediaError('Camera/microphone access is unavailable. Allow both permissions in your browser, use HTTPS (or localhost), then retry.');
    });
    return () => { active = false; };
  }, [room?.id, localStream, mediaRetry]);
  useEffect(() => { if (localStream) localStream.getVideoTracks().forEach(track => track.enabled = cameraOn); }, [cameraOn, localStream]);
  useEffect(() => { if (localStream) localStream.getAudioTracks().forEach(track => track.enabled = micOn); }, [micOn, localStream]);
  useEffect(() => () => localStream?.getTracks().forEach(track => track.stop()), [localStream]);

  const sendCommand = useCallback((partial: Partial<PlaybackState>) => {
    if (!isHost) return;
    const currentPlayback = playbackRef.current;
    const next = { ...currentPlayback, ...partial, updatedAt: Date.now() };
    setRoom(current => current ? { ...current, playback: next } : current);
    socket.emit('video:command', next);
  }, [isHost, socket]);
  function sendChat(text: string) { socket.emit('chat:send', { text }); }
  async function copyInvite() { await navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
  function leave() { socket.emit('room:leave'); sessionStorage.removeItem('sf-host-room'); sessionStorage.removeItem('sf-host-socket'); sessionStorage.removeItem('sf-room-state'); onExit(); }

  if (!room) return <main className="join-page"><div className="join-modal"><div className="brand-mark"><Users/></div><h1>Join watch party</h1><p>Room <strong>{roomId}</strong> · Enter the name your friends will see.</p><input className="text-field" value={name} onChange={e => setName(e.target.value)} maxLength={28} placeholder="Your display name"/><button className="primary-button" disabled={joining} onClick={() => { setJoinError(''); if (!name.trim()) return setJoinError('Enter your name.'); sessionStorage.setItem('sf-name', name.trim()); setJoining(true); if (!socket.connected) socket.connect(); socket.emit('room:join', { roomId, name: name.trim() }, (result: any) => { setJoining(false); if (!result?.ok) setJoinError(result?.error || 'Unable to join.'); else { setRoom(result.room); setSelfId(result.selfId); } }); }}>{joining ? 'Joining…' : 'Join room'}</button>{joinError && <div className="error-banner">{joinError}</div>}</div></main>;

  return <main className="room-page">
    <header className="room-topbar"><a className="brand" href="/" onClick={e => { e.preventDefault(); leave(); }}><span className="brand-mark"><ArrowLeft size={19}/></span>Stream<span>Flow</span></a><div className="room-title"><span className="live-dot"/> ROOM {room.id}</div><div className="room-actions"><span className="participant-count"><Users size={15}/>{participants.length}/6</span><button className="outline-button" onClick={copyInvite}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'Copied' : 'Invite friends'}</button><button className="icon-button" onClick={leave} title="Leave room"><LogOut size={17}/></button></div></header>
    <div className={`room-layout ${chatSide === 'left' ? 'chat-left' : ''}`} style={{ gridTemplateColumns: chatOpen ? (chatSide === 'right' ? `minmax(0, 1fr) ${chatWidth}px` : `${chatWidth}px minmax(0, 1fr)`) : 'minmax(0, 1fr)' }}>
      <section className="main-stage">
        <div className="stage-heading"><div><span className="eyebrow">NOW WATCHING</span><h1>{room.media?.title || 'Shared video'}</h1></div><div className="host-label">{room.hostName} <span>HOST</span></div></div>
        <div className="player-and-cameras">
          {room.media && <VideoPlayer media={room.media} isHost={participants.some(p => p.id === selfId && p.isHost)} playback={playback} onCommand={sendCommand} onError={setPlayerError}/>}
          {localStream && <WebcamTile name={name || participants.find(p => p.id === selfId)?.name || 'You'} stream={localStream} self cameraOn={cameraOn} micOn={micOn} onCamera={() => setCameraOn(v => !v)} onMic={() => setMicOn(v => !v)}/>}
          {remotePeers.map((peer, index) => <WebcamTile key={peer.id} name={peer.name} stream={peer.stream} initialPosition={{ x: 210 + (index % 3) * 200, y: 12 + Math.floor(index / 3) * 145 }}/>) }
        </div>
        {playerError && <div className="notice-banner">{playerError}</div>}
        {mediaError && <div className="notice-banner"><span>{mediaError}</span><button className="media-retry" onClick={() => { setMediaError(''); setMediaRetry(value => value + 1); }}>Enable camera &amp; mic</button></div>}
        <div className="stage-toolbar"><div className="toolbar-left"><span className="connection-indicator"><Wifi size={14}/> Connected</span><span className="source-label">{room.media?.type === 'local' ? 'HOST UPLOADED VIDEO' : `${room.media?.provider || room.media?.kind || 'ONLINE VIDEO SOURCE'}`}</span></div><div className="toolbar-right"><button className={`control-pill ${cameraOn ? 'active' : ''}`} onClick={() => setCameraOn(v => !v)}>{cameraOn ? <Video size={15}/> : <VideoOff size={15}/>} Camera</button><button className={`control-pill ${micOn ? 'active' : ''}`} onClick={() => setMicOn(v => !v)}>{micOn ? <Mic size={15}/> : <MicOff size={15}/>} Mic</button><button className={`control-pill ${chatOpen ? 'active' : ''}`} onClick={() => setChatOpen(v => !v)}><MessageCircle size={15}/> Chat</button>{chatOpen && <button className="control-pill" onClick={() => setChatSide(v => v === 'right' ? 'left' : 'right')}>Move chat {chatSide === 'right' ? 'left' : 'right'}</button>}</div></div>
        <div className="participant-strip"><div className="section-label">IN THIS ROOM</div>{participants.map(person => <div className="participant-chip" key={person.id}><span className="avatar">{person.name.slice(0, 1).toUpperCase()}</span><span>{person.name}{person.id === selfId ? ' (you)' : ''}</span>{person.isHost && <small>HOST</small>}</div>)}</div>
      </section>
      {chatOpen && <div className="chat-column" style={{ width: '100%' }}><div className="chat-resize"><span>CHAT PANEL WIDTH</span><input type="range" min="260" max="480" step="10" value={chatWidth} onChange={e => setChatWidth(Number(e.target.value))} aria-label="Resize chat panel"/></div><ChatPanel messages={messages} onSend={sendChat} selfId={selfId}/></div>}
    </div>
  </main>;
}
