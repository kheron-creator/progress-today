// ElevenLabs Music for MemoPad Create: makes a short instrumental beat (it loops under the voice).
// Uses the same Vercel environment variable as /api/tts (ELEVENLABS_API_KEY).
// Music costs more credits than speech, so only signed-in MemoPad users can ask for it,
// the prompt is kept short, and every beat is instrumental and 1 to 3 minutes long.
import { fromOurSite, json, readBody, signedIn } from '@/memo-pad/lib/server/request';

export const maxDuration = 120;

const LENGTHS = [60, 90, 120, 180]; // seconds you can ask for; 90 is the default (Create)
const MAX_PROMPT = 300;

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  if (!(await signedIn(req))) return json(401, { error: 'sign_in' });
  const body = await readBody(req);
  const ask = String(body?.prompt || '').trim().slice(0, MAX_PROMPT);
  if (!ask) return json(400, { error: 'prompt' });
  const feel = body?.mood === 'upbeat' ? 'Upbeat, positive and danceable with a steady groove' : 'Calm and steady, gentle dynamics';
  const secs = LENGTHS.includes(+body?.seconds) ? +body.seconds : 90;
  const prompt = `${ask}. Instrumental only, no vocals. ${feel}, made to play under spoken affirmations, no sudden drops.`;
  const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ prompt, music_length_ms: secs * 1000, model_id: 'music_v1', force_instrumental: true }),
  });
  if (!r.ok) { const detail = await r.text().catch(() => ''); return json(502, { error: 'elevenlabs', status: r.status, detail: detail.slice(0, 300) }); }
  const audio = await r.arrayBuffer();
  return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
}
