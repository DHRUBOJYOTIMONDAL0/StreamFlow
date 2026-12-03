import { useEffect, useRef, useState } from 'react';
import type { MediaSource, PlaybackState } from '../types';
import { detectVideoSource } from '../services/video-sources/sourceDetector';
import { IframePlayer } from './player/IframePlayer';
import { NativeVideoPlayer } from './player/NativeVideoPlayer';
import { PlayerControls } from './player/PlayerControls';
import { PlayerError } from './player/PlayerError';
import { YouTubePlayer } from './player/YouTubePlayer';
import type { PlayerController } from './player/playerTypes';

type Props = { media: MediaSource; isHost: boolean; playback: PlaybackState; onCommand: (state: Partial<PlaybackState>) => void; onError: (message: string) => void };
export function VideoPlayer({ media, isHost, playback, onCommand, onError }: Props) {
  const [controller, setController] = useState<PlayerController | null>(null); const [status, setStatus] = useState<'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'unsupported' | 'error'>('loading'); const shell = useRef<HTMLDivElement>(null);
  const source = (() => { try { return media.kind || media.type === 'local' ? { kind: media.kind || 'local' as const, url: media.url, title: media.title, provider: media.provider, videoId: media.videoId, playlistId: media.playlistId, driveFileId: media.driveFileId, embedUrl: media.embedUrl, externalUrl: media.externalUrl, capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true }, message: undefined } : detectVideoSource(media.url); } catch { return { kind: 'unsupported' as const, url: media.url, title: media.title, externalUrl: media.externalUrl || media.url, capabilities: { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false }, message: 'The media URL is malformed.' }; } })();
  useEffect(() => { setController(null); setStatus(source.kind === 'webpage' || source.kind === 'unsupported' ? 'unsupported' : 'loading'); }, [media.url, media.kind, source.kind]);
  const playerProps = { isHost, playback, onReady: (next: PlayerController) => { setController(next); setStatus('ready'); }, onStatus: (next: 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'error') => setStatus(next), onEvent: onCommand, onError: (message: string) => { setStatus('error'); onError(message); } };
  let player: JSX.Element;
  if (source.kind === 'youtube') player = <YouTubePlayer {...playerProps} videoId={source.videoId} playlistId={source.playlistId}/>;
  else if (source.kind === 'direct' || source.kind === 'local' || source.kind === 'hls' || source.kind === 'dash') player = <NativeVideoPlayer {...playerProps} url={source.url} kind={source.kind}/>;
  else if (source.kind === 'vimeo' || source.kind === 'dailymotion' || source.kind === 'google-drive' || source.kind === 'archive' || source.kind === 'embed') player = <IframePlayer {...playerProps} embedUrl={source.embedUrl} externalUrl={source.externalUrl} provider={source.provider} message={source.message}/>;
  else player = <PlayerError message={source.message || 'This source is not supported.'} externalUrl={source.externalUrl || source.url}/>;
  const statusLabel = status === 'loading' ? 'Loading player' : status === 'ready' ? 'Ready to play' : status === 'playing' ? 'Playing' : status === 'paused' ? 'Paused' : status === 'buffering' ? 'Buffering' : status === 'error' ? 'Network error' : 'Unsupported embedding';
  return <div className="video-shell" ref={shell}><div className="player-source-badge">{source.provider || source.title} · {statusLabel}</div><div className="player-surface">{player}</div><PlayerControls controller={controller} isHost={isHost} playback={playback} onCommand={onCommand} onError={message => { setStatus('error'); onError(message); }} fullscreen={() => shell.current?.requestFullscreen()}/>{!isHost && <div className="guest-lock">Host controls playback</div>}</div>;
}
