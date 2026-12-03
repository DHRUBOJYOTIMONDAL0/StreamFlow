import type { PlaybackState } from '../../types';

export type PlayerCapabilities = { canPlay: boolean; canPause: boolean; canSeek: boolean; canChangePlaybackRate: boolean };
export type PlayerController = PlayerCapabilities & {
  play: () => void | Promise<void>;
  pause: () => void | Promise<void>;
  seek: (seconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  setMuted?: (muted: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy?: () => void;
};
export type PlayerProps = { isHost: boolean; playback: PlaybackState; onReady: (controller: PlayerController) => void; onEvent: (event: Partial<PlaybackState>) => void; onError: (message: string) => void; onStatus?: (status: 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'error') => void; };
