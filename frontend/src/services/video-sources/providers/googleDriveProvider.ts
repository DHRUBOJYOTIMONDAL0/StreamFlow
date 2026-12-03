import type { SourceProvider } from '../sourceTypes';

const DRIVE_HOSTS = new Set(['drive.google.com', 'www.drive.google.com', 'docs.google.com', 'www.docs.google.com']);
const FILE_ID = /^[A-Za-z0-9_-]{10,200}$/;

export function extractGoogleDriveFileId(url: URL): string | null {
  if (!DRIVE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const pathMatch = url.pathname.match(/\/file\/d\/([^/]+)/i);
  const candidate = pathMatch?.[1] || url.searchParams.get('id');
  return candidate && FILE_ID.test(candidate) ? candidate : null;
}

export const googleDriveProvider: SourceProvider = {
  id: 'google-drive',
  label: 'Google Drive',
  match: url => DRIVE_HOSTS.has(url.hostname.toLowerCase()),
  detect: url => {
    const driveFileId = extractGoogleDriveFileId(url);
    if (!driveFileId) return null;
    const previewUrl = `https://drive.google.com/file/d/${driveFileId}/preview`;
    return {
      kind: 'google-drive',
      url: previewUrl,
      title: 'Google Drive video',
      provider: 'Google Drive',
      driveFileId,
      embedUrl: previewUrl,
      externalUrl: url.href,
      capabilities: { canPlay: false, canPause: false, canSeek: false, canChangePlaybackRate: false },
      message: 'Google Drive controls are provided by the embedded preview.'
    };
  }
};
