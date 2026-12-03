import type { SourceProvider } from '../sourceTypes';
import { hostIs } from '../urlParser';

const configuredHosts = (import.meta.env.VITE_EMBED_ALLOWLIST || '').split(',').map((host: string) => host.trim().toLowerCase().replace(/^www\./, '')).filter(Boolean);
const knownArchive = (url: URL) => hostIs(url, 'archive.org') && url.pathname.startsWith('/details/');
export const genericEmbedProvider: SourceProvider = {
  id: 'embed', label: 'Official website embed',
  match: () => true,
  detect: url => { const host = url.hostname.replace(/^www\./, '').toLowerCase(); if (knownArchive(url)) { const id = url.pathname.split('/')[2]; return { kind: 'archive', url: url.href, embedUrl: `https://archive.org/embed/${encodeURIComponent(id)}`, externalUrl: url.href, title: `Internet Archive · ${id}`, provider: 'Internet Archive', capabilities: { canPlay: true, canPause: true, canSeek: true, canChangePlaybackRate: false } }; } if (configuredHosts.includes(host)) return { kind: 'embed', url: url.href, embedUrl: url.href, externalUrl: url.href, title: host, provider: host, capabilities: { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false }, message: 'This site is allowlisted for iframe embedding, but playback controls depend on the site.' }; return { kind: 'webpage', url: url.href, externalUrl: url.href, title: host, provider: host, capabilities: { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false }, message: 'This is a third-party webpage, but its domain is not configured for approved iframe embedding. Add it to VITE_EMBED_ALLOWLIST only if the site permits embedding.' }; }
};
