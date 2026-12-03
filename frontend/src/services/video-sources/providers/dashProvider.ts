import type { SourceProvider } from '../sourceTypes';
import { pathExtension } from '../urlParser';

export const dashProvider: SourceProvider = {
  id: 'dash', label: 'MPEG-DASH stream',
  match: url => pathExtension(url) === 'mpd',
  detect: url => pathExtension(url) === 'mpd' ? { kind: 'dash', url: url.href, title: 'MPEG-DASH stream', capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true } } : null
};
