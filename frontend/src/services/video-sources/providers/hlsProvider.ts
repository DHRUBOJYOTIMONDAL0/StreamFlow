import type { SourceProvider } from '../sourceTypes';
import { pathExtension } from '../urlParser';

export const hlsProvider: SourceProvider = {
  id: 'hls', label: 'HLS stream',
  match: url => pathExtension(url) === 'm3u8',
  detect: url => pathExtension(url) === 'm3u8' ? { kind: 'hls', url: url.href, title: 'HLS stream', capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true } } : null
};
