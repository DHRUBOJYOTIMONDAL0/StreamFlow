import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import type { PlaybackState } from '../../types';
import { resolveMediaUrl } from '../../lib/api';
import { PlayerLoading } from './PlayerLoading';
import type { PlayerController, PlayerProps } from './playerTypes';

type NativeStatus = 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'error';

export function NativeVideoPlayer({ url, kind, ...props }: PlayerProps & { url: string; kind: 'direct' | 'local' | 'hls' | 'dash' }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const suppress = useRef(false);
  const [status, setStatus] = useState<NativeStatus>('loading');
  const [ready, setReady] = useState(false);
  const resolvedUrl = resolveMediaUrl(url);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setReady(false); setStatus('loading');
    let active = true;
    let metadataLoaded = false;
    const report = (next: NativeStatus) => { setStatus(next); props.onStatus?.(next); };
    const fail = (message: string) => { if (!active) return; report('error'); props.onError(message); };
    const controller: PlayerController = {
      canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true,
      play: () => video.play(), pause: () => video.pause(),
      seek: seconds => { video.currentTime = seconds; },
      setPlaybackRate: rate => { video.playbackRate = rate; },
      setMuted: muted => { video.muted = muted; },
      getCurrentTime: () => video.currentTime || 0,
      getDuration: () => Number.isFinite(video.duration) ? video.duration : 0,
      destroy: () => { hlsRef.current?.destroy(); video.pause(); video.removeAttribute('src'); video.load(); }
    };
    const markReady = () => {
      if (!active || metadataLoaded) return;
      metadataLoaded = true; setReady(true); report('ready'); props.onReady(controller);
    };
    const onLoadedMetadata = () => markReady();
    const onCanPlay = () => markReady();
    const onPlaying = () => report('playing');
    const onPause = () => { if (!video.ended) report('paused'); };
    const onWaiting = () => report('buffering');
    const onError = () => fail('The uploaded video could not be decoded or streamed. Check the file codec and backend media URL.');
    const onPlay = () => { if (props.isHost && !suppress.current) props.onEvent({ paused: false, currentTime: video.currentTime }); };
    const onHostPause = () => { if (props.isHost && !suppress.current) props.onEvent({ paused: true, currentTime: video.currentTime }); };
    const onSeeked = () => { if (props.isHost && !suppress.current) props.onEvent({ currentTime: video.currentTime }); };

    hlsRef.current?.destroy(); hlsRef.current = null;
    video.pause(); video.removeAttribute('src'); video.load();
    video.addEventListener('loadedmetadata', onLoadedMetadata); video.addEventListener('canplay', onCanPlay); video.addEventListener('playing', onPlaying); video.addEventListener('pause', onPause); video.addEventListener('waiting', onWaiting); video.addEventListener('stalled', onWaiting); video.addEventListener('error', onError); video.addEventListener('play', onPlay); video.addEventListener('pause', onHostPause); video.addEventListener('seeked', onSeeked);

    if (kind === 'hls' && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true }); hlsRef.current = hls;
      hls.loadSource(resolvedUrl); hls.attachMedia(video); hls.on(Hls.Events.ERROR, (_event, data) => { if (data.fatal) fail(`HLS playback error: ${data.details}`); });
    } else {
      if (kind === 'dash' && !video.canPlayType('application/dash+xml')) fail('This browser cannot play MPEG-DASH natively. Use a browser with Media Source support or an authorized MP4/HLS source.');
      video.src = resolvedUrl;
    }
    const timeout = window.setTimeout(() => { if (!metadataLoaded) fail('The video did not load metadata within 15 seconds. Check the upload, media URL and backend connection.'); }, 15000);
    return () => {
      active = false; window.clearTimeout(timeout); hlsRef.current?.destroy(); hlsRef.current = null;
      video.removeEventListener('loadedmetadata', onLoadedMetadata); video.removeEventListener('canplay', onCanPlay); video.removeEventListener('playing', onPlaying); video.removeEventListener('pause', onPause); video.removeEventListener('waiting', onWaiting); video.removeEventListener('stalled', onWaiting); video.removeEventListener('error', onError); video.removeEventListener('play', onPlay); video.removeEventListener('pause', onHostPause); video.removeEventListener('seeked', onSeeked);
    };
  }, [resolvedUrl, kind]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || props.isHost || !ready) return;
    suppress.current = true; video.currentTime = props.playback.currentTime; video.playbackRate = props.playback.playbackRate;
    const result = props.playback.paused ? video.pause() : video.play();
    Promise.resolve(result).finally(() => { suppress.current = false; });
  }, [props.playback.updatedAt, props.isHost, ready]);

  return <>{status === 'buffering' && <PlayerLoading label="Buffering video…"/>}{!ready && status !== 'error' && status !== 'buffering' && <PlayerLoading label="Loading video metadata…"/>}<video ref={videoRef} className="player-video" playsInline /></>;
}
