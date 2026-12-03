import type { SourceProvider } from '../sourceTypes';
import { hostIs } from '../urlParser';
const playerId = import.meta.env.VITE_DAILYMOTION_PLAYER_ID as string | undefined;
export const dailymotionProvider: SourceProvider = {
  id: 'dailymotion', label: 'Dailymotion',
  match: url => hostIs(url, 'dailymotion.com', 'dai.ly'),
  detect: url => { const match = url.hostname.replace(/^www\./, '') === 'dai.ly' ? url.pathname.match(/\/([^/]+)/) : url.pathname.match(/(?:video|embed\/video)\/([^_/?]+)/); if (!match) return null; const videoId = match[1]; return { kind: 'dailymotion', url: url.href, externalUrl: url.href, embedUrl: playerId ? `https://geo.dailymotion.com/player/${encodeURIComponent(playerId)}.html?video=${encodeURIComponent(videoId)}` : undefined, title: `Dailymotion video ${videoId}`, provider: 'Dailymotion', videoId, capabilities: { canPlay: !!playerId, canPause: !!playerId, canSeek: !!playerId, canChangePlaybackRate: false }, message: playerId ? undefined : 'Dailymotion now requires a Player ID. Set VITE_DAILYMOTION_PLAYER_ID to enable its official embed.' }; }
};
