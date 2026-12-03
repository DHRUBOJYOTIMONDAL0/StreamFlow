import type { SourceProvider } from '../sourceTypes';
import { hostIs } from '../urlParser';
export const vimeoProvider: SourceProvider = {
  id: 'vimeo', label: 'Vimeo',
  match: url => hostIs(url, 'vimeo.com', 'player.vimeo.com'),
  detect: url => { const match = url.pathname.match(/(?:video\/)?(\d+)/); if (!match) return null; const videoId = match[1]; return { kind: 'vimeo', url: url.href, externalUrl: url.href, embedUrl: `https://player.vimeo.com/video/${videoId}`, title: `Vimeo video ${videoId}`, provider: 'Vimeo', videoId, capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: true } }; }
};
