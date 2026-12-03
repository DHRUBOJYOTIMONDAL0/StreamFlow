import type { MediaSource } from '../../types';
import type { DetectedVideoSource } from './sourceTypes';
import { parseVideoUrl } from './urlParser';
import { sourceRegistry } from './sourceRegistry';

export function detectVideoSource(value: string): DetectedVideoSource {
  const url = parseVideoUrl(value);
  for (const provider of sourceRegistry) if (provider.match(url)) { const source = provider.detect(url); if (source) return source; }
  return { kind: 'unsupported', url: url.href, title: url.hostname, externalUrl: url.href, capabilities: { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false }, message: 'This URL is not a recognized media source or approved webpage embed.' };
}

export function mediaFromDetected(source: DetectedVideoSource): MediaSource {
  return { type: 'url', url: source.url, title: source.title, kind: source.kind, provider: source.provider, externalUrl: source.externalUrl, embedUrl: source.embedUrl, videoId: source.videoId, playlistId: source.playlistId, driveFileId: source.driveFileId };
}
