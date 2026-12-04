import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Mic, MicOff, Video, VideoOff, Grip } from 'lucide-react';
export function WebcamTile({ name, stream, self = false, cameraOn = true, micOn = true, onCamera, onMic, initialPosition = { x: 12, y: 12 } }: { name: string; stream: MediaStream | null; self?: boolean; cameraOn?: boolean; micOn?: boolean; onCamera?: () => void; onMic?: () => void; initialPosition?: { x: number; y: number } }) {
  const videoRef = useRef<HTMLVideoElement>(null); const [position, setPosition] = useState(initialPosition); const [size, setSize] = useState({ w: 190, h: 132 }); const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    if (stream) video.play().catch(() => { /* playback can wait for a user gesture */ });
    return () => { video.pause(); video.srcObject = null; };
  }, [stream]);
  function pointerDown(e: ReactPointerEvent) { if ((e.target as HTMLElement).closest('button,input')) return; drag.current = { x: e.clientX, y: e.clientY, left: position.x, top: position.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
  function pointerMove(e: ReactPointerEvent) { if (!drag.current) return; setPosition({ x: Math.max(0, drag.current.left + e.clientX - drag.current.x), y: Math.max(0, drag.current.top + e.clientY - drag.current.y) }); }
  return <div className="webcam-tile" style={{ left: position.x, top: position.y, width: size.w, height: size.h }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={() => { drag.current = null; }}>
    {stream && cameraOn ? <video ref={videoRef} autoPlay playsInline muted={self}/> : <div className="camera-placeholder"><span>{name.slice(0, 1).toUpperCase()}</span><small>{cameraOn ? 'Camera unavailable' : 'Camera off'}</small></div>}
    <div className="webcam-name"><Grip size={13}/>{name}{self ? ' · You' : ''}</div>
    {self && <div className="webcam-actions"><button title="Toggle camera" onClick={onCamera}>{cameraOn ? <Video size={14}/> : <VideoOff size={14}/>}</button><button title="Toggle microphone" onClick={onMic}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>}</button></div>}
    <input className="webcam-resize" type="range" min="140" max="320" value={size.w} aria-label="Resize webcam" onChange={e => setSize({ w: Number(e.target.value), h: Math.round(Number(e.target.value) * .69) })}/>
  </div>;
}
