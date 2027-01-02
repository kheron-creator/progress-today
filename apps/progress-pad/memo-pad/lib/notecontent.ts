// MemoPad Notes: "✦ Content". A glass sheet with four ways in:
//   💡 Idea: a topic typed or said aloud (🎤, lib/dictate.ts)
//   📓 Journal: pick entries from your Pad (journal, reflections, gratitude, done, quotes) from the last 14 days
//   📝 This note: the note that's open
//   📋 Paste: paste a finished script, then ▶ Teleprompter (and keep it as a note if you like)
// Claude writes a video script, 60s reel, caption post or LinkedIn post from it (api/content). The result is
// editable, and can be copied, saved as a new note, or opened in the Teleprompter.
import { at } from './base';
import { track } from './analytics';

export type Entry = { id: string; kind: string; date: string; text: string };
type Source = 'idea' | 'journal' | 'note' | 'paste';
type Ctx = {
  token: () => Promise<string>;
  toast: (t: string, warn?: boolean, ms?: number) => void;
  saveAsNote: (title: string, text: string) => Promise<boolean>;
  prompter: (text: string, title: string) => void;
  /** the signed-in person's own Pad entries from the last 14 days (newest first) */
  entries?: () => Promise<Entry[]>;
};

const KINDS = [
  { k: 'script', label: 'Video script', pre: 'Script' },
  { k: 'reel', label: '60s reel', pre: 'Reel' },
  { k: 'caption', label: 'Caption post', pre: 'Caption' },
  { k: 'linkedin', label: 'LinkedIn post', pre: 'LinkedIn' },
];
const ENTRY_KINDS = [['journal', 'Journal'], ['reflections', 'Reflections'], ['gratitude', 'Gratitude'], ['done', 'Done'], ['quotes', 'Quotes']];
const ERR: Record<string, string> = {
  sign_in: 'Please sign in again to make content.',
  not_configured: 'The AI isn’t set up on this site yet.',
  bad_key: 'The AI key on this site needs checking.',
  busy: 'Claude is busy right now. Try again in a minute.',
  refused: 'Claude couldn’t write that one. Try a different steer.',
  empty: 'Give it a little more to work with first.',
};
const MAX_ENTRY = 1500, MAX_ALL = 12000; // the same caps the server applies
const escH = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const words = (t: string) => (String(t).match(/\S+/g) || []).length;
const mins = (n: number) => { const s = Math.max(1, Math.round(n / 150 * 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const dayLbl = (d: string) => { try { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
const PICK_HINT = 'Tick the entries to use (one good one is plenty).';

let live: HTMLElement | null = null;

export function openContent(opts: { note?: { title: string; text: string } | null; source?: Source }, ctx: Ctx) {
  live?.remove();
  const note = opts.note && opts.note.text.trim() ? opts.note : null;
  let src: Source = opts.source || (note ? 'note' : 'idea'); if (src === 'note' && !note) src = 'idea';
  if (src === 'journal' && !ctx.entries) src = 'idea';
  let kind = localStorage.getItem('mp.nckind') || 'script'; if (!KINDS.some(x => x.k === kind)) kind = 'script';
  let busy = false, ac: AbortController | null = null, made = '';
  let entries: Entry[] | null = null, entErr = '', ekind = '';
  const picked = new Set<string>();

  const el = document.createElement('div'); live = el;
  el.className = 'ncx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Make content');
  const tabs: [Source, string][] = [['idea', '💡 Idea']];
  if (ctx.entries) tabs.push(['journal', '📓 Journal']);
  if (note) tabs.push(['note', '📝 This note']);
  tabs.push(['paste', '📋 Paste a script']);
  el.innerHTML = `<div class="ncsheet">
    <div class="nchd"><h2>✦ Content</h2><button type="button" class="ncclose" data-a="close" aria-label="Close">✕</button></div>
    <div class="ncsrc" role="tablist" aria-label="Start from">${tabs.map(([k, l]) => `<button type="button" role="tab" data-src="${k}">${l}</button>`).join('')}</div>
    <div class="ncpane" data-pane="idea"><textarea class="ncideatx" rows="3" maxlength="3000" placeholder="What do you want to talk about? A thought, a lesson, a story from this week…" aria-label="Your idea or topic"></textarea></div>
    <div class="ncpane" data-pane="journal"><div class="ncek" role="group" aria-label="Show">${[['', 'All'], ...ENTRY_KINDS].map(([k, l]) => `<button type="button" data-ek="${k}">${l}</button>`).join('')}</div><div class="ncents"></div><div class="ncpick"></div></div>
    <div class="ncpane" data-pane="note"><div class="ncfrom">From <b>${escH(note?.title || 'this note')}</b>${note ? ` · ${words(note.text)} words` : ''}</div></div>
    <div class="ncpane" data-pane="paste"><textarea class="ncpaste" rows="8" maxlength="20000" placeholder="Paste your script here. Blank lines between paragraphs make a tidy outline." aria-label="Paste a script"></textarea>
      <div class="ncacts"><button type="button" data-a="psave">Save as note</button><button type="button" class="nctp" data-a="ptp">▶ Teleprompter</button></div></div>
    <div class="ncmake">
      <div class="nclbl">Make a…</div>
      <div class="ncchips" role="radiogroup" aria-label="What to make">${KINDS.map(x => `<button type="button" role="radio" data-k="${x.k}">${x.label}</button>`).join('')}</div>
      <input type="text" class="ncextra" maxlength="300" placeholder="Anything to add? e.g. for new starters, end with a question" aria-label="Extra instruction (optional)" autocomplete="off">
      <button type="button" class="ncgo" data-a="go">✦ Make it</button>
    </div>
    <div class="ncout" hidden>
      <div class="ncmeta"><span class="ncwc"></span><button type="button" class="nclink" data-a="again">↻ Try again</button></div>
      <textarea class="nctext" aria-label="Your content (you can edit it)" spellcheck="true"></textarea>
      <div class="ncacts"><button type="button" data-a="copy">Copy</button><button type="button" data-a="save">Save as note</button><button type="button" class="nctp" data-a="tp">▶ Teleprompter</button></div>
    </div>
  </div>`;
  document.body.appendChild(el);
  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const ta = $('.nctext') as HTMLTextAreaElement, extra = $('.ncextra') as HTMLInputElement, idea = $('.ncideatx') as HTMLTextAreaElement, paste = $('.ncpaste') as HTMLTextAreaElement;
  // 🎤 beside the idea box (the browser's own speech recognition; explains the keyboard mic where there is none)
  import('./dictate').then(m => m.addMic(idea)).catch(() => {});

  const paintKinds = () => el.querySelectorAll('[data-k]').forEach(b => { const on = (b as HTMLElement).dataset.k === kind; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  const pickTxt = () => { $('.ncpick').textContent = picked.size ? `${picked.size} picked` : PICK_HINT; };
  const paintEntries = () => {
    el.querySelectorAll('[data-ek]').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.ek === ekind));
    const L = $('.ncents');
    if (entErr) { L.innerHTML = `<div class="ncempty">${escH(entErr)}</div>`; return; }
    if (!entries) { L.innerHTML = '<div class="ncempty">Loading your Pad…</div>'; return; }
    const shown = entries.filter(x => !ekind || x.kind === ekind);
    L.innerHTML = shown.length ? shown.map(x => `<label class="ncent${picked.has(x.id) ? ' on' : ''}"><input type="checkbox" data-eid="${escH(x.id)}"${picked.has(x.id) ? ' checked' : ''}><span><small>${escH(dayLbl(x.date))} · ${escH(ENTRY_KINDS.find(k => k[0] === x.kind)?.[1] || x.kind)}</small>${escH(x.text.length > 220 ? x.text.slice(0, 220).replace(/\s+\S*$/, '') + '…' : x.text)}</span></label>`).join('')
      : '<div class="ncempty">Nothing here from the last 14 days.</div>';
    pickTxt();
  };
  async function loadEntries() {
    if (entries || entErr || !ctx.entries) return paintEntries();
    paintEntries();
    try { entries = await ctx.entries(); } catch (e: any) { entErr = 'Could not load your Pad entries: ' + (e?.message || e); }
    if (live === el) paintEntries();
  }
  const paintSrc = () => {
    el.querySelectorAll('[data-src]').forEach(b => { const on = (b as HTMLElement).dataset.src === src; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    el.querySelectorAll('[data-pane]').forEach(p => { (p as HTMLElement).hidden = (p as HTMLElement).dataset.pane !== src; });
    $('.ncmake').hidden = src === 'paste';
    if (src === 'paste') $('.ncout').hidden = true;
    if (src === 'journal') loadEntries();
  };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, innerHeight * 0.5) + 'px'; };
  const count = () => { const n = words(ta.value); $('.ncwc').textContent = `${n} words · about ${mins(n)} to say`; };
  paintKinds(); paintSrc();

  // what gets sent: the idea, the note, or the picked entries (each capped, and the lot capped)
  function payload(): Record<string, unknown> | null {
    if (src === 'idea') return idea.value.trim() ? { source: 'idea', title: '', text: idea.value.trim() } : null;
    if (src === 'note') return note ? { source: 'note', title: note.title, text: note.text } : null;
    if (src === 'journal') {
      let left = MAX_ALL; const out: { kind: string; date: string; text: string }[] = [];
      for (const x of (entries || []).filter(y => picked.has(y.id))) { if (left <= 0) break; const t = x.text.slice(0, Math.min(MAX_ENTRY, left)); left -= t.length; out.push({ kind: x.kind, date: x.date, text: t }); }
      return out.length ? { source: 'journal', title: '', text: '', entries: out } : null;
    }
    return null;
  }
  const titleBase = () => (src === 'note' ? note?.title : '') || made || (src === 'journal' ? 'From my journal' : 'Idea');

  async function go() {
    if (busy) return;
    const body = payload();
    if (!body) return ctx.toast(src === 'journal' ? 'Tick at least one entry first.' : src === 'idea' ? 'Type or say your idea first.' : 'Nothing to work from yet.', true);
    busy = true;
    const g = $('.ncgo'); g.classList.add('busy'); g.textContent = 'Writing in your voice…';
    ac = new AbortController();
    try {
      const tok = await ctx.token(); if (!tok) throw new Error('sign_in');
      const r = await fetch(at('/api/content'), { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ kind, extra: extra.value, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.text) throw new Error(j.error || 'failed');
      made = j.title || ''; ta.value = j.text; $('.ncout').hidden = false; grow(); count();
      g.textContent = '✦ Make another'; track('Memo Pad: Made Content', { kind, source: src });
      requestAnimationFrame(() => $('.ncout').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      g.textContent = '✦ Make it';
      ctx.toast(ERR[err?.message] || 'Could not make that just now. Please try again.', true);
    } finally { busy = false; g.classList.remove('busy'); ac = null; }
  }
  const pre = () => KINDS.find(x => x.k === kind)?.pre || 'Script';
  const close = () => { ac?.abort(); el.remove(); if (live === el) live = null; document.removeEventListener('keydown', onKey, true); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && live === el && !document.querySelector('.tp')) { e.preventDefault(); e.stopPropagation(); close(); } // the teleprompter on top handles its own Esc
  };
  document.addEventListener('keydown', onKey, true);
  const saveBtn = async (b: HTMLButtonElement, title: string, text: string) => {
    if (!text) return; b.disabled = true; const ok = await ctx.saveAsNote(title, text); b.disabled = false;
    if (ok) { const was = b.textContent; b.textContent = 'Saved ✓'; setTimeout(() => { b.textContent = was; }, 2000); }
  };

  el.addEventListener('change', e => {
    const c = (e.target as HTMLElement).closest('[data-eid]') as HTMLInputElement; if (!c) return;
    if (c.checked) picked.add(c.dataset.eid); else picked.delete(c.dataset.eid);
    c.closest('.ncent')?.classList.toggle('on', c.checked); pickTxt();
  });
  el.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    if (t === el) return close(); // tap outside the sheet
    const sv = (t.closest('[data-src]') as HTMLElement)?.dataset.src as Source; if (sv) { src = sv; paintSrc(); return; }
    const ek = (t.closest('[data-ek]') as HTMLElement)?.dataset.ek; if (ek != null) { ekind = ek; paintEntries(); return; }
    const k = (t.closest('[data-k]') as HTMLElement)?.dataset.k; if (k) { kind = k; localStorage.setItem('mp.nckind', k); paintKinds(); return; }
    const a = (t.closest('[data-a]') as HTMLElement)?.dataset.a; if (!a) return;
    if (a === 'close') return close();
    if (a === 'go' || a === 'again') return go();
    if (a === 'copy') { navigator.clipboard.writeText(ta.value).then(() => ctx.toast('Copied ✓', false, 1500), () => ctx.toast('Could not copy that.', true)); return; }
    if (a === 'save') return saveBtn(t.closest('button') as HTMLButtonElement, `${pre()}: ${titleBase()}`, ta.value.trim());
    if (a === 'tp') { if (ta.value.trim()) ctx.prompter(ta.value.trim(), `${pre()}: ${titleBase()}`); return; }
    const pasted = paste.value.trim(), ptitle = 'Script: ' + (pasted.split('\n')[0].trim().split(/\s+/).slice(0, 6).join(' ') || 'Pasted');
    if (a === 'psave') { if (!pasted) return ctx.toast('Paste your script first.', true); return saveBtn(t.closest('button') as HTMLButtonElement, ptitle, pasted); }
    if (a === 'ptp') { if (!pasted) return ctx.toast('Paste your script first.', true); ctx.prompter(pasted, ptitle); return; }
  });
  ta.addEventListener('input', () => { grow(); count(); });
  extra.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  return close;
}
