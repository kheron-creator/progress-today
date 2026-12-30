// Transcribe a memo with ElevenLabs Scribe, so captions come back in about a minute on any device (phones too).
// The browser sends a short-lived link to the memo's audio (a signed Supabase link, or one of our own hosted files);
// ElevenLabs downloads it itself, so big files never pass through this function.
// Uses the same Vercel environment variable as /api/tts (ELEVENLABS_API_KEY). Signed-in MemoPad users only.
import { fromOurSite, json, readBody, signedIn } from '@/memo-pad/lib/server/request';

export const maxDuration = 300;

const SUPABASE_HOSTS = /^[a-z0-9]+\.supabase\.co$/;

export async function POST(req: Request) {
  const key = (process.env.ELEVENLABS_API_KEY || '').replace(/[\s"']/g, '');
  if (!key) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  if (!(await signedIn(req))) return json(401, { error: 'sign_in' });
  const body = await readBody(req);
  let url: URL;
  try { url = new URL(String(body?.url || '')); } catch { return json(400, { error: 'url' }); }
  const ours = [req.headers.get('host'), req.headers.get('x-forwarded-host')].includes(url.host);
  if (url.protocol !== 'https:' || !(ours || SUPABASE_HOSTS.test(url.host))) return json(400, { error: 'url' });

  // source_url is the current name; older accounts only know cloud_storage_url, so try that if the first is refused
  let r: Response | null = null, detail = '';
  for (const field of ['source_url', 'cloud_storage_url']) {
    const form = new FormData();
    form.append('model_id', 'scribe_v2');
    form.append(field, url.toString());
    form.append('timestamps_granularity', 'word');
    form.append('tag_audio_events', 'false');
    r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: form });
    if (r.ok) break;
    detail = (await r.text().catch(() => '')).slice(0, 300);
    if (r.status !== 400 && r.status !== 422) break;
  }
  if (!r || !r.ok) return json(502, { error: 'elevenlabs', status: r?.status, detail });
  const out = await r.json().catch(() => null);
  const words = (out?.words || [])
    .filter((w: any) => w && w.type === 'word' && String(w.text || '').trim())
    .map((w: any) => ({ text: String(w.text).trim(), start: +w.start || 0, end: +w.end || +w.start || 0 }));
  return json(200, { words, language: out?.language_code || null });
}
