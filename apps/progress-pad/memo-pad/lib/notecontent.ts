// MemoPad Notes: "✦ Make content". A glass sheet over the note: pick what to make (video script, 60s reel,
// caption post, LinkedIn post), add an optional steer, and Claude writes it from the note in Kheron's voice
// (api/content). The result is editable, and can be copied, saved as a new note, or opened in the Teleprompter.
import { at } from './base';
import { track } from './analytics';

type Ctx = {
  token: () => Promise<string>;
  toast: (t: string, warn?: boolean, ms?: number) => void;
  saveAsNote: (title: string, text: string) => Promise<boolean>;
  prompter: (text: string, title: string) => void;
};

const KINDS = [
  { k: 'script', label: 'Video script', pre: 'Script' },
  { k: 'reel', label: '60s reel script', pre: 'Reel' },
  { k: 'caption', label: 'Caption post', pre: 'Caption' },
  { k: 'linkedin', label: 'LinkedIn post', pre: 'LinkedIn' },
];
const ERR: Record<string, string> = {
  sign_in: 'Please sign in again to make content.',
  not_configured: 'The AI isn’t set up on this site yet.',
  bad_key: 'The AI key on this site needs checking.',
  busy: 'Claude is busy right now. Try again in a minute.',
  refused: 'Claude couldn’t write that one. Try a different steer.',
  empty: 'Write a little more in the note first.',
};
const escH = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const words = (t: string) => (String(t).match(/\S+/g) || []).length;
const mins = (n: number) => { const s = Math.max(1, Math.round(n / 150 * 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let live: HTMLElement | null = null;

export function openContent(note: { title: string; text: string }, ctx: Ctx) {
  live?.remove();
  let kind = localStorage.getItem('mp.nckind') || 'script'; if (!KINDS.some(x => x.k === kind)) kind = 'script';
  let busy = false, ac: AbortController | null = null, made = '';
  const el = document.createElement('div'); live = el;
  el.className = 'ncx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Make content from this note');
  el.innerHTML = `<div class="ncsheet">
    <div class="nchd"><h2>✦ Make content</h2><button type="button" class="ncclose" data-a="close" aria-label="Close">✕</button></div>
    <div class="ncfrom">From <b>${escH(note.title || 'this note')}</b>, in your voice</div>
    <div class="ncchips" role="radiogroup" aria-label="What to make">${KINDS.map(x => `<button type="button" role="radio" data-k="${x.k}">${x.label}</button>`).join('')}</div>
    <input type="text" class="ncextra" maxlength="300" placeholder="Anything to add? e.g. for new starters, end with a question" aria-label="Extra instruction (optional)" autocomplete="off">
    <button type="button" class="ncgo" data-a="go">✦ Make it</button>
    <div class="ncout" hidden>
      <div class="ncmeta"><span class="ncwc"></span><button type="button" class="nclink" data-a="again">↻ Try again</button></div>
      <textarea class="nctext" aria-label="Your content (you can edit it)" spellcheck="true"></textarea>
      <div class="ncacts"><button type="button" data-a="copy">Copy</button><button type="button" data-a="save">Save as note</button><button type="button" class="nctp" data-a="tp">▶ Teleprompter</button></div>
    </div>
  </div>`;
  document.body.appendChild(el);
  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const ta = $('.nctext') as HTMLTextAreaElement, extra = $('.ncextra') as HTMLInputElement;
  const paintKinds = () => el.querySelectorAll('[data-k]').forEach(b => { const on = (b as HTMLElement).dataset.k === kind; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, innerHeight * 0.5) + 'px'; };
  const count = () => { const n = words(ta.value); $('.ncwc').textContent = `${n} words · about ${mins(n)} to say`; };
  paintKinds();

  async function go() {
    if (busy) return; busy = true;
    const g = $('.ncgo'); g.classList.add('busy'); g.textContent = 'Writing in your voice…';
    ac = new AbortController();
    try {
      const tok = await ctx.token(); if (!tok) throw new Error('sign_in');
      const r = await fetch(at('/api/content'), { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ kind, extra: extra.value, title: note.title, text: note.text }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.text) throw new Error(j.error || 'failed');
      made = j.title || ''; ta.value = j.text; $('.ncout').hidden = false; grow(); count();
      g.textContent = '✦ Make another'; track('Memo Pad: Made Content', { kind });
      requestAnimationFrame(() => $('.ncout').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      g.textContent = '✦ Make it';
      ctx.toast(ERR[err?.message] || 'Could not make that just now. Please try again.', true);
    } finally { busy = false; g.classList.remove('busy'); ac = null; }
  }
  const pre = () => KINDS.find(x => x.k === kind)?.pre || 'Script';
  const close = () => { ac?.abort(); el.remove(); if (live === el) live = null; document.removeEventListener('keydown', onKey, true); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && live === el && !document.querySelector('.tp')) { // the teleprompter on top handles its own Esc
    e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);

  el.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    if (t === el) return close(); // tap outside the sheet
    const k = (t.closest('[data-k]') as HTMLElement)?.dataset.k; if (k) { kind = k; localStorage.setItem('mp.nckind', k); paintKinds(); return; }
    const a = (t.closest('[data-a]') as HTMLElement)?.dataset.a;
    if (a === 'close') return close();
    if (a === 'go' || a === 'again') return go();
    if (a === 'copy') { navigator.clipboard.writeText(ta.value).then(() => ctx.toast('Copied ✓', false, 1500), () => ctx.toast('Could not copy that.', true)); return; }
    if (a === 'save') { const b = t.closest('button') as HTMLButtonElement; b.disabled = true;
      const ok = await ctx.saveAsNote(`${pre()}: ${note.title || made || 'Untitled'}`, ta.value.trim()); b.disabled = false;
      if (ok) { b.textContent = 'Saved ✓'; setTimeout(() => { b.textContent = 'Save as note'; }, 2000); } return; }
    if (a === 'tp') { if (!ta.value.trim()) return; ctx.prompter(ta.value.trim(), `${pre()}: ${note.title || made}`); return; }
  });
  ta.addEventListener('input', () => { grow(); count(); });
  extra.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  return close;
}
