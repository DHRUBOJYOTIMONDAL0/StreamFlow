import { useEffect, useRef, useState } from 'react';
import { PlayerError } from './PlayerError';
import { PlayerLoading } from './PlayerLoading';
import type { PlayerController, PlayerProps } from './playerTypes';
export function IframePlayer({ embedUrl, externalUrl, provider, ...props }: PlayerProps & { embedUrl?: string; externalUrl?: string; provider?: string; message?: string }) {
  const frame = useRef<HTMLIFrameElement>(null); const [loaded, setLoaded] = useState(false); const [timedOut, setTimedOut] = useState(false); const supported = !!embedUrl;
  const markLoaded = () => { setLoaded(true); const controller: PlayerController = { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false, play: () => undefined, pause: () => undefined, seek: () => undefined, setPlaybackRate: () => undefined, getCurrentTime: () => 0, getDuration: () => 0 }; props.onReady(controller); };
  if (!supported) return <PlayerError message={props.message || `${provider || 'This provider'} does not expose an approved embed for this URL.`} externalUrl={externalUrl}/>;
  if (timedOut) return <PlayerError message={`The ${provider || 'embedded'} page did not finish loading. It may block iframe embedding or require an approved origin.`} externalUrl={externalUrl}/>;
  return <>{!loaded && <PlayerLoading label={`Loading ${provider || 'embedded'} player…`}/>}<iframe ref={frame} className="external-player" src={embedUrl} title={`${provider || 'Video'} player`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" onLoad={markLoaded} onError={() => props.onError(`The ${provider || 'embedded'} player could not be loaded.`)}/><IframeTimeout active={!loaded} onTimeout={() => setTimedOut(true)}/></>;
}

function IframeTimeout({ active, onTimeout }: { active: boolean; onTimeout: () => void }) {
  useEffect(() => { if (!active) return; const timer = window.setTimeout(onTimeout, 10000); return () => window.clearTimeout(timer); }, [active, onTimeout]);
  return null;
}
