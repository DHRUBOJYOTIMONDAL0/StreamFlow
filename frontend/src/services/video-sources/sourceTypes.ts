import type { VideoSourceKind } from '../../types';

export type SourceCapabilities = {
  canPlay: boolean;
  canPause: boolean;
  canSeek: boolean;
  canChangePlaybackRate: boolean;
};

export type DetectedVideoSource = {
  kind: VideoSourceKind;
  url: string;
  title: string;
  provider?: string;
  videoId?: string;
  playlistId?: string;
  driveFileId?: string;
  embedUrl?: string;
  externalUrl?: string;
  capabilities: SourceCapabilities;
  message?: string;
};

export type SourceProvider = {
  id: string;
  label: string;
  match: (url: URL) => boolean;
  detect: (url: URL) => DetectedVideoSource | null;
};
