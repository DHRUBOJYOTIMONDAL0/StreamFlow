export function parseVideoUrl(value: string): URL {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS video URLs are supported.');
  return url;
}

export function hostIs(url: URL, ...hosts: string[]) {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  return hosts.includes(host);
}

export function pathExtension(url: URL) {
  const path = url.pathname.toLowerCase();
  const match = path.match(/\.([a-z0-9]+)$/);
  return match?.[1] || '';
}
