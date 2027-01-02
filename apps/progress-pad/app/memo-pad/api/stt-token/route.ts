// Teleprompter "🎙 Voice (live)": a single-use ElevenLabs token for Scribe v2 Realtime speech-to-text.
// The browser opens wss://api.elevenlabs.io/v1/speech-to-text/realtime?token=… with it, so the API key never leaves
// the server. A token works once and expires after 15 minutes (ElevenLabs: POST /v1/single-use-token/realtime_scribe).
// Same Vercel environment variable as /api/tts and /api/transcribe (ELEVENLABS_API_KEY). Signed-in MemoPad users only.
import { fromOurSite, json, signedIn } from '@/memo-pad/lib/server/request';

export const maxDuration = 20;

export async function POST(req: Request) {
  const key = (process.env.ELEVENLABS_API_KEY || '').replace(/^\s*ELEVENLABS_API_KEY\s*=\s*/, '').replace(/[\s"']/g, '');
  if (!key) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  if (!(await signedIn(req))) return json(401, { error: 'sign_in' });
  // one take is rarely longer than half an hour; the session closes itself after that
  const r = await fetch('https://api.elevenlabs.io/v1/single-use-token/realtime_scribe?max_session_duration_seconds=1800', {
    method: 'POST', headers: { 'xi-api-key': key },
  }).catch(() => null);
  if (!r) return json(502, { error: 'unreachable' });
  if (r.status === 401 || r.status === 403) return json(503, { error: 'bad_key', status: r.status });
  if (!r.ok) { const detail = (await r.text().catch(() => '')).slice(0, 300); return json(502, { error: 'elevenlabs', status: r.status, detail }); }
  const j = await r.json().catch(() => ({}));
  if (!j?.token) return json(502, { error: 'no_token' });
  return json(200, { token: j.token, model: 'scribe_v2_realtime' }, { 'Cache-Control': 'no-store' });
}
