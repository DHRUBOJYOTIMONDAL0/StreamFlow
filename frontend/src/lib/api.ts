const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export async function uploadVideo(file: File) {
  const form = new FormData(); form.append('video', file);
  let response: Response;
  try { response = await fetch(`${API_BASE}/api/media/upload`, { method: 'POST', body: form }); }
  catch { throw new Error('The upload server could not be reached. Check that the backend is running.'); }
  const body = await response.text();
  let data: { error?: string; media?: unknown } = {};
  try { data = JSON.parse(body); } catch { /* The server may have returned an HTML/proxy error. */ }
  if (!response.ok) throw new Error(data.error || `Video upload failed (${response.status}).`);
  if (!data.media) throw new Error('The upload completed without a media URL.');
  return data.media as { type: 'local'; kind: 'local'; title: string; url: string; size: number; mimeType: string };
}
export function resolveMediaUrl(url: string) {
  if (/^(?:https?:|blob:|data:)/i.test(url)) return url;
  const api = import.meta.env.VITE_API_URL || window.location.origin;
  return new URL(url, api.endsWith('/') ? api : `${api}/`).href;
}
