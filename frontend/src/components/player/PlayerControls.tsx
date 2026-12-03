import { Maximize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PlaybackState } from '../../types';
import type { PlayerController } from './playerTypes';

export function PlayerControls({ controller, isHost, playback, onCommand, onError, fullscreen }: { controller: PlayerController | null; isHost: boolean; playback: PlaybackState; onCommand: (state: Partial<PlaybackState>) => void; onError: (message: string) => void; fullscreen: () => void }) {
  const [muted, setMuted] = useState(false); const [time, setTime] = useState(0); const [duration, setDuration] = useState(0);
  useEffect(() => { const update = () => { setTime(controller?.getCurrentTime() || 0); setDuration(controller?.getDuration() || 0); }; update(); const timer = window.setInterval(update, 500); return () => window.clearInterval(timer); }, [controller]);
  const command = (partial: Partial<PlaybackState>) => { if (isHost) onCommand(partial); };
  const run = (action: () => void | Promise<void>) => { try { Promise.resolve(action()).catch(() => onError('The player rejected this command.')); } catch { onError('The player rejected this command.'); } };
  return <div className="video-controls">
    <button disabled={!isHost || !controller?.canSeek} title="Back 10 seconds" onClick={() => { const next = Math.max(0, time - 10); run(() => controller!.seek(next)); command({ currentTime: next }); }}><RotateCcw size={17}/></button>
    <button disabled={!isHost || !controller?.canPlay} title="Play or pause" onClick={() => { if (playback.paused) { run(() => controller!.play()); command({ paused: false, currentTime: controller!.getCurrentTime() }); } else { run(() => controller!.pause()); command({ paused: true, currentTime: controller!.getCurrentTime() }); } }}>{playback.paused ? <Play size={18}/> : <Pause size={18}/>}</button>
    <button disabled={!isHost || !controller?.canSeek} title="Forward 10 seconds" onClick={() => { const next = Math.min(duration || Infinity, time + 10); run(() => controller!.seek(next)); command({ currentTime: next }); }}><RotateCw size={17}/></button>
    <span className="time-readout">{formatTime(time)} / {formatTime(duration)}</span>
    <input disabled={!isHost || !controller?.canSeek} aria-label="Playback position" type="range" min="0" max={duration || 100} value={Math.min(time, duration || 100)} onChange={e => { const next = Number(e.target.value); run(() => controller!.seek(next)); command({ currentTime: next }); }}/>
    <button disabled={!isHost || !controller?.canChangePlaybackRate} title="Playback speed" onClick={() => { const current = playback.playbackRate || 1; const next = current >= 2 ? 0.5 : +(current + 0.25).toFixed(2); run(() => controller!.setPlaybackRate(next)); command({ playbackRate: next }); }}>{playback.playbackRate || 1}x</button>
    <button title="Mute" onClick={() => { const next = !muted; setMuted(next); controller?.setMuted?.(next); }}>{muted ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button><button title="Fullscreen" onClick={fullscreen}><Maximize size={17}/></button>
  </div>;
}
function formatTime(seconds: number) { if (!Number.isFinite(seconds)) return '0:00'; return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`; }
