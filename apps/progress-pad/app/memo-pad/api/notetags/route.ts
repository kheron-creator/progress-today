// MemoPad Notes: automatic tags. The page sends a few untagged notes (title + opening text);
// Claude gives each one to three short tags, reusing the person's existing tags where they fit.
// Signed-in users only. Needs ANTHROPIC_API_KEY (already set for PT).
import Anthropic from '@anthropic-ai/sdk';
import { anthropicKey, fromOurSite, json, readBody, signedIn } from '@/memo-pad/lib/server/request';
export const maxDuration = 60;

const s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const tagClean = t => String(t || '').toLowerCase().replace(/^#/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
const OUT = { type: 'object', additionalProperties: false, required: ['notes'], properties: {
  notes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['i', 'tags'], properties: { i: { type: 'integer' }, tags: { type: 'array', items: { type: 'string' } } } } },
} };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  if (!(await signedIn(req))) return json(401, { error: 'sign_in' });

  const b = await readBody(req);
  const notes = (Array.isArray(b?.notes) ? b.notes : []).slice(0, 40).map((x, i) => `${i}. ${s(x, 600)}`).join('\n');
  if (!notes) return json(200, { notes: [] });
  const known = [...new Set((Array.isArray(b?.known) ? b.known : []).map(tagClean).filter(Boolean))].slice(0, 80);
  try {
    const client = new Anthropic({ apiKey: anthropicKey() });
    const msg = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: OUT } },
      system: 'You file notes for a personal notes app, the way a tidy assistant would. Tags are short, lowercase, one or two words joined by a hyphen, no #.',
      messages: [{ role: 'user', content: `Their tags so far: ${known.length ? known.join(', ') : '(none yet)'}\n\nNotes (number. title and opening text):\n${notes}\n\nGive every note 1 to 3 tags that say what it's about (topic, project, person or kind of note, e.g. concept, recipe, how-to, client, faith, business-idea). Reuse their existing tags whenever one fits, so similar notes share tags. i = the note's number.` }],
    });
    if (msg.stop_reason === 'refusal') return json(422, { error: 'refused' });
    const out = JSON.parse(msg.content.filter(x => x.type === 'text').map(x => x.text).join(''));
    return json(200, { notes: (out.notes || []).filter(x => Number.isInteger(x.i)).map(x => ({ i: x.i, tags: [...new Set((x.tags || []).map(tagClean).filter(t => t.length > 1))].slice(0, 3) })) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: 'busy' });
    if (e instanceof Anthropic.APIError) return json(502, { error: 'claude', status: e.status });
    return json(500, { error: 'failed' });
  }
}
