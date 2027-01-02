// MemoPad Notes: "✦ Make content". Turns a note (a journal entry, an idea, a voice note) into a
// video script, a 60-second reel script, a caption post or a LinkedIn post.
// Kheron (the owner, or a MemoPad admin) gets their own Progress Today voice and frameworks; everyone else gets
// a neutral, warm voice of their own with no Progress Today branding.
// It can start from a note, an idea (typed or dictated) or entries picked from their Pad journal (sent as text, capped).
// Scripts come back as plain spoken words, ready for the Teleprompter.
// Signed-in users only. Needs ANTHROPIC_API_KEY (already set for Write for me and PT).
import Anthropic from '@anthropic-ai/sdk';
import { anthropicKey, fromOurSite, isOwner, json, readBody, userId } from '@/memo-pad/lib/server/request';
export const maxDuration = 90;

const s = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);

const NEVER = `Never use: hashtags inside scripts, emojis inside scripts, stage directions in brackets, "In today's video", "smash that like button", "let's dive in", "game-changer", "unlock", "journey", "level up".`;
// shared by both voices: honest, private, kind
const CARE = `- Honest: no made-up statistics, studies, quotes or stories. Use what is in the note; keep their real details, phrases and moments.
- Keep private details private: no full names of other people, no addresses, no health or money specifics unless the note is clearly meant to share them. Soften anything raw into something kind and shareable.`;

const KHERON = `You turn Kheron's own notes into content for Progress Today, their personal-progress brand behind MemoPad and Progress Pad.
Write in their voice:
- Warm, direct and encouraging, like a friend who believes in you and tells you the truth.
- UK English spelling and phrasing (realise, colour, programme, mum).
- Short, punchy sentences. Plenty of one-line paragraphs. Plain everyday words. No jargon, no hype, no guru talk.
- Practical: always land on one small, doable step the viewer can take today.
- Faith-friendly: comfortable with gratitude, purpose and faith where the note points that way, never preachy, never forced.
${CARE}
Their frameworks, to weave in only where they fit the note naturally (never list them all, never explain more than the note does):
- The Six Life Pillars: mentally, emotionally, professionally, physically, socially, romantically.
- POWERFUL: their eight pillars for organising energy and tasks: Pipeline, Organising, Client Work, Editing, Refocus, Freelancers/Finance, Upskilling, Lifestyle.
- The "T" (their way of laying out the day's plan and progress).
- The Done List: writing down your wins, however small.
- Their sign-off question: "Did you get the message?"
${NEVER}`;

// everyone else: their own voice, drawn from how the note is written; no Progress Today branding or Kheron's frameworks
const NEUTRAL = `You turn someone's own notes into content they can post or film.
Write so it sounds like them:
- Match the voice of the note itself: its words, rhythm and warmth. Where the note gives little to go on, be warm, clear and encouraging.
- Match their spelling: UK English if the note uses it, otherwise follow the note.
- Short, clear sentences and plenty of white space. Plain everyday words. No jargon, no hype.
- Practical: land on one small, doable takeaway for the reader or viewer.
${CARE}
- Don't name or promote any brand, app or framework unless the note does.
${NEVER}`;

const KIND = {
  script: {
    label: 'video script',
    ask: `Write a talking-head video script of about 300 to 450 words (2 to 3 minutes spoken).
Shape: a hook in the first line that names the feeling or problem; the story or insight from the note; what it means for the viewer; one small step to take today; close with a short call to action (and their own sign-off line, if you were given one).
It goes straight onto a teleprompter: only the words to say aloud, in short paragraphs (a blank line between them). No headings, no labels like "Hook:", no bullet points, no brackets.`,
  },
  reel: {
    label: '60-second reel script',
    ask: `Write a 60-second vertical-video (reel) script: 130 to 160 words.
First line is a scroll-stopping hook of under 12 words. Then quick, one-breath lines. One clear idea, one small step, a short call to action at the end.
It goes straight onto a teleprompter: only the words to say aloud, one line per breath, a blank line between beats. No headings, labels, emojis or brackets.`,
  },
  caption: {
    label: 'caption post',
    ask: `Write an Instagram caption post: 80 to 180 words.
First line is a hook that works on its own before "more". Then short lines with white space, the heart of the note, one small step, and a question or call to action that invites a comment.
A few emojis are fine where they add warmth (at most 3). Finish with 3 to 6 relevant hashtags on their own last line.`,
  },
  linkedin: {
    label: 'LinkedIn post',
    ask: `Write a LinkedIn post: 150 to 260 words.
Open with a one-line hook. Short paragraphs of one or two sentences. Share the lesson from the note in a grounded, professional but human way, link it to work and growth, give one practical takeaway, and end with a question for the comments.
No emojis at the start of lines, at most 3 hashtags on the last line.`,
  },
};

const MAX_ALL = 12000, MAX_ENTRY = 1500, MAX_ENTRIES = 30; // what the page sends is capped the same way
const OUT = { type: 'object', additionalProperties: false, required: ['title', 'text'], properties: { title: { type: 'string' }, text: { type: 'string' } } };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  const uid = await userId(req);
  if (!uid) return json(401, { error: 'sign_in' });
  const SYSTEM = (await isOwner(req, uid)) ? KHERON : NEUTRAL;

  const b = await readBody(req);
  const kind = KIND[b?.kind] ? b.kind : 'script';
  // where it comes from: a note, an idea typed or said aloud, or entries picked from their Pad (each capped, and the lot)
  const source = b?.source === 'idea' || b?.source === 'journal' ? b.source : 'note';
  const KINDS = ['journal', 'reflections', 'gratitude', 'done', 'quotes'];
  let left = MAX_ALL;
  const entries = source !== 'journal' ? [] : (Array.isArray(b?.entries) ? b.entries : []).slice(0, MAX_ENTRIES).map(x => {
    const t = s(x?.text, Math.min(MAX_ENTRY, Math.max(0, left))); left -= t.length;
    const k = KINDS.includes(x?.kind) ? x.kind : 'journal', d = /^\d{4}-\d{2}-\d{2}$/.test(x?.date) ? x.date : '';
    return t ? `[${d ? d + ' · ' : ''}${k}]\n${t}` : '';
  }).filter(Boolean);
  const note = source === 'journal' ? entries.join('\n\n') : s(b?.text, MAX_ALL);
  if (note.length < 8) return json(400, { error: 'empty' });
  const title = s(b?.title, 120).replace(/\n/g, ' ');
  const extra = s(b?.extra, 400).replace(/\n/g, ' ');
  const ask = [
    KIND[kind].ask,
    extra && `Their extra instruction for this one: ${extra}`,
    `Also give a short title for it (2 to 7 words, no quotation marks).`,
    source === 'journal'
      ? `Their own journal entries (private writing: find the one thread worth sharing, keep what's personal private, and write from that):\n<entries>\n${note}\n</entries>`
      : source === 'idea'
        ? `Their idea or topic (build it out in their voice; keep to what they said, don't invent personal stories):\n<idea>\n${note}\n</idea>`
        : `The note${title ? ` ("${title}")` : ''}:\n<note>\n${note}\n</note>`,
  ].filter(Boolean).join('\n\n');

  try {
    const client = new Anthropic({ apiKey: anthropicKey() });
    const msg = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: OUT } },
      system: SYSTEM,
      messages: [{ role: 'user', content: ask }],
    });
    if (msg.stop_reason === 'refusal') return json(422, { error: 'refused' });
    const out = JSON.parse(msg.content.filter(x => x.type === 'text').map(x => x.text).join(''));
    const text = String(out.text || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 8000);
    if (!text) return json(502, { error: 'empty_reply' });
    return json(200, { kind, label: KIND[kind].label, title: s(out.title, 80).replace(/^["'“”]+|["'“”]+$/g, ''), text });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: 'busy' });
    if (e instanceof Anthropic.AuthenticationError) return json(503, { error: 'bad_key' });
    if (e instanceof Anthropic.APIError) return json(502, { error: 'claude', status: e.status });
    return json(500, { error: 'failed' });
  }
}
