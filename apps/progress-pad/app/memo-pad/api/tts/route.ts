// ElevenLabs text to speech for MemoPad Create. Runs on Vercel so the API key never reaches the browser.
// Needs the Vercel environment variable ELEVENLABS_API_KEY. No sign-in needed: it only answers requests
// from MemoPad's own pages, only with the voices listed here, and only short texts (one affirmation line at a time).
import { fromOurSite, json, readBody } from '@/memo-pad/lib/server/request';

const VOICES = {
  JBFqnCBsd6RMkjVDRZzb: 'George', Xb7hH8MSUJpSbSDYk0k2: 'Alice', EXAVITQu4vr4xnSDxMaL: 'Sarah',
  nPczCjzI2devNBz1zQrb: 'Brian', SAz9YHcvj6GT2YYXdXww: 'River', bIHbv24MWmeRgasZH58o: 'Will',
};
const MAX_CHARS = 2500; // long prayers are one line too

// How many voice credits are left this month, so the Reader can check before a long MP3
export async function GET() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return json(503, { error: 'not_configured' });
  const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': key } }).catch(() => null);
  if (!r?.ok) return json(502, { error: 'elevenlabs' });
  const s = await r.json();
  return json(200, { left: Math.max(0, (s.character_limit || 0) - (s.character_count || 0)), limit: s.character_limit || 0, resets: s.next_character_count_reset_unix || null }, { 'Cache-Control': 'no-store' });
}

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  const body = await readBody(req);
  const text = String(body?.text || '').trim(), voice = String(body?.voice || '');
  const speed = Math.min(1.2, Math.max(0.7, +body?.speed || 1)); // ElevenLabs allows 0.7 to 1.2
  // the lines before and after: ElevenLabs uses them so each line flows on naturally (not read like a fresh start)
  const prev = String(body?.prev || '').slice(-500), next = String(body?.next || '').slice(0, 500);
  if (!VOICES[voice]) return json(400, { error: 'voice' });
  if (!text || text.length > MAX_CHARS) return json(400, { error: 'text', max: MAX_CHARS });
  const call = vs => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: vs, ...(prev ? { previous_text: prev } : {}), ...(next ? { next_text: next } : {}) }),
  });
  const smooth = { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true };
  let r = await call({ ...smooth, speed });
  if ((r.status === 400 || r.status === 422) && speed !== 1) r = await call(smooth); // pace not accepted: read at normal pace
  if (!r.ok) {
    const detail = await r.text().catch(() => '');
    if (/quota_exceeded/.test(detail)) return json(402, { error: 'quota', detail: detail.slice(0, 300) }); return json(502, { error: 'elevenlabs', status: r.status, detail: detail.slice(0, 300) });
  }
  const audio = await r.arrayBuffer();
  return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
}
