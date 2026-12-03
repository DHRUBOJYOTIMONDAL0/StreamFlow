import { useEffect, useRef, useState } from 'react';
import { Film, Link2, MonitorPlay, Upload, Users, Video } from 'lucide-react';
import { uploadVideo } from '../lib/api';
import type { MediaSource } from '../types';
import { detectVideoSource, mediaFromDetected } from '../services/video-sources/sourceDetector';
import type { Socket } from 'socket.io-client';

type Props = { socket: Socket; onRoom: (roomId: string, host: boolean) => void };
export function Home({ socket, onRoom }: Props) {
  const [url, setUrl] = useState(''); const [name, setName] = useState(''); const [file, setFile] = useState<File | null>(null); const [roomCode, setRoomCode] = useState(''); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!file) { setPreviewUrl(''); return; } const objectUrl = URL.createObjectURL(file); setPreviewUrl(objectUrl); return () => URL.revokeObjectURL(objectUrl); }, [file]);
  async function getMedia(): Promise<MediaSource> {
    if (file) {
      validateVideoFile(file);
      return await uploadVideo(file);
    }
    const trimmed = url.trim();
    if (!trimmed) throw new Error('Paste a video URL or choose a local video file.');
    const detected = detectVideoSource(trimmed);
    return mediaFromDetected(detected);
  }
  async function createRoom() {
    setError(''); if (!name.trim()) return setError('Enter your display name first.');
    setLoading(true);
    try {
      const media = await getMedia();
      if (!socket.connected) socket.connect();
      const onConnectError = () => { socket.off('connect', create); setLoading(false); setError('Could not connect to the StreamFlow server. Check the deployed backend URL and try again.'); };
      const create = () => socket.emit('room:create', { name: name.trim(), media }, (result: any) => {
        socket.off('connect_error', onConnectError);
        setLoading(false); if (!result?.ok) return setError(result?.error || 'Could not create room.');
        sessionStorage.setItem('sf-host-room', result.room.id); sessionStorage.setItem('sf-host-socket', result.selfId); sessionStorage.setItem('sf-name', name.trim()); sessionStorage.setItem('sf-room-state', JSON.stringify(result.room));
        onRoom(result.room.id, true);
      });
      if (socket.connected) create(); else { socket.once('connect', create); socket.once('connect_error', onConnectError); }
    } catch (e) { setLoading(false); setError(e instanceof Error ? e.message : 'Could not start room.'); }
  }
  function joinRoom() {
    setError(''); if (!name.trim()) return setError('Enter your display name first.');
    const id = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!id) return setError('Enter a room code.');
    sessionStorage.setItem('sf-name', name.trim()); onRoom(id, false);
  }
  return <main className="home-page">
    <header className="topbar"><a className="brand" href="/"><span className="brand-mark"><Film size={20}/></span>Stream<span>Flow</span></a><div className="topbar-note"><span className="status-dot"/> Real-time watch party</div></header>
    <section className="hero"><div className="eyebrow"><span/> YOUR PRIVATE CINEMA</div><h1>Watch together.<br/><em>Stay connected.</em></h1><p className="hero-copy">Bring your own video, invite your friends, and enjoy the moment together — wherever you are.</p>
      <div className="start-card">
        <div className="card-title"><div className="card-icon"><MonitorPlay size={19}/></div><div><h2>Start a watch party</h2><p>Choose a video and create your room.</p></div></div>
        <label className="field-label">VIDEO SOURCE</label>
        <div className="url-field"><Link2 size={18}/><input value={url} onChange={e => { setUrl(e.target.value); setFile(null); }} placeholder="Paste YouTube, Vimeo, Google Drive, MP4, HLS or an approved embed URL…"/></div>
        <div className="or-divider"><span>OR</span></div>
        <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska,.mkv" hidden onChange={e => { setFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setUrl(''); }}/>
        <button className={`file-picker ${file ? 'selected' : ''}`} onClick={() => fileRef.current?.click()}><Upload size={18}/><span>{file ? file.name : 'Choose a video from your computer'}</span><small>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : 'Downloads · Desktop · Any folder'}</small></button>
        {previewUrl && <video className="file-preview" src={previewUrl} muted controls preload="metadata" aria-label="Selected video preview" />}
        <label className="field-label">YOUR DISPLAY NAME</label>
        <input className="text-field" value={name} onChange={e => setName(e.target.value)} maxLength={28} placeholder="Enter your name"/>
        <button className="primary-button" disabled={loading} onClick={createRoom}><Video size={18}/>{loading ? 'Preparing your room…' : 'Create watch room'}</button>
        <div className="fine-print">Host supplies the video. Friends join with your room link.</div>
      </div>
      <div className="join-card"><div className="join-heading"><Users size={18}/><div><strong>Joining a friend?</strong><small>Enter the room code they shared with you.</small></div></div><div className="join-row"><input className="text-field" value={roomCode} onChange={e => setRoomCode(e.target.value)} placeholder="ROOM CODE"/><button className="secondary-button" onClick={joinRoom}>Join room</button></div></div>
      {error && <div className="error-banner">{error}</div>}
    </section>
    <footer className="home-footer">STREAMFLOW <span>•</span> WATCH TOGETHER, FROM ANYWHERE</footer>
  </main>;
}

function validateVideoFile(file: File) {
  const allowedExtensions = /\.(mp4|webm|ogg|ogv|mov|m4v|mkv)$/i;
  if (!file.type.startsWith('video/') && !allowedExtensions.test(file.name)) throw new Error('Choose a supported video file such as MP4, WebM, OGG or MOV.');
  const maxMb = Number(import.meta.env.VITE_MAX_UPLOAD_MB || 1024);
  if (file.size > maxMb * 1024 * 1024) throw new Error(`This video exceeds the ${maxMb} MB upload limit.`);
}
