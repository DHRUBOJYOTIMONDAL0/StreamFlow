import type { SourceProvider } from '../sourceTypes';
import { hostIs } from '../urlParser';

function ids(url: URL) {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  const videoId = host === 'youtu.be' ? parts[0] : url.searchParams.get('v') || (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'v' ? parts[1] : undefined);
  const playlistId = url.searchParams.get('list') || undefined;
  return { videoId, playlistId };
}
export const youtubeProvider: SourceProvider = {
  id: 'youtube', label: 'YouTube',
  match: url => hostIs(url, 'youtube.com', 'm.youtube.com', 'youtu.be'),
  detect: url => { const { videoId, playlistId } = ids(url); if (!videoId && !playlistId) return null; return { kind: 'youtube', url: url.href, externalUrl: url.href, title: videoId ? `YouTube video ${videoId}` : 'YouTube playlist', provider: 'YouTube', videoId, playlistId, capabilities: { canPlay: true, canPause: true, canSeek: !!videoId, canChangePlaybackRate: !!videoId } }; }
};
