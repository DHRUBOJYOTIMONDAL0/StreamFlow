import type { SourceProvider } from '../sourceTypes';
import { pathExtension } from '../urlParser';

const extensions = new Set(['mp4', 'webm', 'ogg', 'ogv', 'mov', 'm4v']);
export const directVideoProvider: SourceProvider = {
  id: 'direct', label: 'Direct video',
  match: url => extensions.has(pathExtension(url)),
  detect: url => extensions.has(pathExtension(url)) ? { kind: 'direct', url: url.href, title: url.hostname, capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true } } : null
};
