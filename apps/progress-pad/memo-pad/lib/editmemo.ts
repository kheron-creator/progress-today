// Edit a memo (Kheron, 30 Dec): see the whole track, drag chapter bars, select a part and delete it,
// shorten long pauses, and record more (at the playhead, or at the end to carry on).
// Feature switch: edit_memo (on for staging and previews, off on the live site until Kheron says).
//
// How it works: the memo is decoded once into one mono buffer. Every edit changes a list of pieces of
// that buffer (and of any new recordings), so nothing is copied until Save. Chapters and caption words
// move with each cut or insert, so they stay in step with the voice. Save renders the pieces into one
// MP3 and hands it to main.ts, which replaces the memo's audio.

import { affirmMap } from './affirm';

type Word = { text: string; start: number; end: number; p?: 1 };
type Chap = { t: number; title: string };
type Seg = { src: number; a: number; b: number; g?: number }; // samples [a, b) of sources[src], played at gain g (1 if unset)
type State = { segs: Seg[]; chapters: Chap[]; words: Word[]; added: boolean; lines?: number[] };

export type EditResult = { pcm: Float32Array; sr: number; chapters: Chap[]; words: Word[]; added: boolean };
type Opts = {
  blobOf: (t: any) => Promise<Blob>; // the memo's audio file
  pauseMain: () => void;
  apply: (t: any, r: EditResult, onP: (msg: string) => void) => Promise<void>; // encode, upload, replace (main.ts)
  toast: (msg: string, warn?: boolean) => void;
};

const COLS = ['#FFB000', '#E10195', '#5197A8', '#EB7100', '#FFCD5E', '#B3D5DD'];
const PPS = 100; // display peaks per second
const fmt = (s: number, tenth = false) => { s = Math.max(0, s); const m = Math.floor(s / 60), x = s - m * 60; return m + ':' + (tenth ? x.toFixed(1).padStart(4, '0') : String(Math.floor(x)).padStart(2, '0')); };
const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const pickType = () => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => window.MediaRecorder?.isTypeSupported?.(t)) || '';

// ---------- pure edit helpers (also used by the tests) ----------
export function segLen(segs: Seg[]) { let n = 0; for (const s of segs) n += s.b - s.a; return n; }
/** cut samples [x0, x1) of the edited audio out of the piece list */
export function cutSegs(segs: Seg[], x0: number, x1: number): Seg[] {
  const out: Seg[] = []; let pos = 0;
  for (const s of segs) {
    const L = s.b - s.a, s0 = pos, s1 = pos + L; pos = s1;
    if (s1 <= x0 || s0 >= x1) { out.push({ ...s }); continue; }
    if (s0 < x0) out.push({ ...s, b: s.a + (x0 - s0) });
    if (s1 > x1) out.push({ ...s, a: s.a + (x1 - s0) });
  }
  return out;
}
/** put a new piece in at sample x of the edited audio */
export function insertSegs(segs: Seg[], x: number, piece: Seg): Seg[] {
  const out: Seg[] = []; let pos = 0, done = false;
  for (const s of segs) {
    const L = s.b - s.a, s0 = pos, s1 = pos + L; pos = s1;
    if (!done && x <= s0) { out.push(piece); done = true; }
    if (!done && x > s0 && x < s1) { out.push({ ...s, b: s.a + (x - s0) }, piece, { ...s, a: s.a + (x - s0) }); done = true; continue; }
    out.push({ ...s });
  }
  if (!done) out.push(piece);
  return out;
}
/** split pieces at sample x of the edited audio, so a range can get its own volume */
export function splitAt(segs: Seg[], x: number): Seg[] {
  const out: Seg[] = []; let pos = 0;
  for (const s of segs) { const L = s.b - s.a, s0 = pos; pos += L; if (x > s0 && x < s0 + L) out.push({ ...s, b: s.a + (x - s0) }, { ...s, a: s.a + (x - s0) }); else out.push({ ...s }); }
  return out;
}
/** multiply the volume of samples [x0, x1) by f(old gain) */
export function gainRange(segs: Seg[], x0: number, x1: number, f: (g: number) => number): Seg[] {
  const out = splitAt(splitAt(segs, x0), x1); let pos = 0;
  for (const s of out) { const s0 = pos; pos += s.b - s.a; if (s0 >= x0 && pos <= x1) s.g = f(s.g ?? 1); }
  return out;
}
/** chapters and words after cutting seconds [t0, t1) */
export function cutTimes(chapters: Chap[], words: Word[], t0: number, t1: number) {
  const d = t1 - t0, mv = (t: number) => (t >= t1 ? t - d : t > t0 ? t0 : t);
  const ch: Chap[] = [];
  for (const c of chapters) { const t = mv(c.t); if (!ch.some(x => Math.abs(x.t - t) < 0.05)) ch.push({ ...c, t }); }
  // a word is only dropped when it sits wholly in the cut: a word whose timing reaches into a cut pause (captions often
  // stretch a short "I" back into the silence) keeps its place, so captions and the pauses between lines stay right
  const w = words.filter(x => !(x.start >= t0 - 0.01 && x.end <= t1 + 0.01)).map(x => ({ ...x, start: mv(x.start), end: Math.max(mv(x.start), mv(x.end)) }));
  return { chapters: ch.sort((a, b) => a.t - b.t), words: w };
}
/** chapters and words after putting `len` seconds in at `at` */
export function insertTimes(chapters: Chap[], words: Word[], at: number, len: number) {
  const ch = chapters.map(c => ({ ...c, t: c.t > at || (c.t === at && at > 0) ? c.t + len : c.t }));
  const w = words.map(x => x.start >= at ? { ...x, start: x.start + len, end: x.end + len } : x.end > at ? (x.end - at > at - x.start ? { ...x, start: x.start + len, end: x.end + len } : { ...x, end: at }) : x);
  return { chapters: ch, words: w };
}
/** long pauses in a loudness envelope (one value per `step` seconds): [start, end] in seconds */
export function findPauses(env: Float32Array, step: number, minPause = 0.9) {
  const s = Array.from(env).sort((a, b) => a - b), q = (f: number) => s[Math.min(s.length - 1, Math.floor(f * s.length))] || 0;
  const floor = q(0.1), loud = q(0.9), thr = Math.max(0.004, floor + (loud - floor) * 0.1);
  const out: [number, number][] = []; let run = -1;
  for (let i = 0; i <= env.length; i++) {
    const quiet = i < env.length && env[i] < thr;
    if (quiet && run < 0) run = i;
    if (!quiet && run >= 0) { if ((i - run) * step >= minPause) out.push([run * step, i * step]); run = -1; }
  }
  return out;
}

export function initEditMemo(o: Opts) {
  document.body.insertAdjacentHTML('beforeend', `<div class="cv" id="edDlg"><div class="box eddlg" role="dialog" aria-labelledby="edH">
    <div class="edtop"><h3 id="edH">Edit memo</h3><span class="edttl" id="edTtl"></span></div>
    <p class="lead edlead" id="edLead">Tap a phrase to select it, then drag its white line up or down to change its volume. Drag across the wave to select more. Drag a coloured bar to move a chapter.</p>
    <div class="edtoolset" id="edTools" role="radiogroup" aria-label="Tool">
      <button type="button" role="radio" data-tool="pointer" class="on" title="Pointer: tap a phrase to select it, drag chapter bars and volume lines">↖ Pointer</button>
      <button type="button" role="radio" data-tool="marquee" title="Marquee: drag across the wave to select any part">⬚ Marquee</button>
      <button type="button" role="radio" data-tool="scissors" title="Scissors: tap a phrase or drag across a part to cut it out">✂ Scissors</button>
      <button type="button" role="radio" data-tool="move" title="Move: drag a line to move that bit. Tap the wave to add your own line.">⇆ Move</button>
      <button type="button" role="radio" data-tool="zoom" title="Zoom: tap to zoom in, drag across a part to fill the screen with it, Shift or Alt tap to zoom out">🔍 Zoom</button>
    </div>
    <div class="edmvmode" id="edMvMode" role="radiogroup" aria-label="What a drag moves" hidden>Dragging a line moves <button type="button" role="radio" data-m="after" class="on" aria-checked="true">this bit + everything after</button><button type="button" role="radio" data-m="one" aria-checked="false">only this bit</button></div>
    <div class="edwrap" id="edWrap"><canvas id="edCv"></canvas></div>
    <canvas id="edOv" class="edov" aria-hidden="true"></canvas>
    <div class="edrow edtime"><button type="button" class="edplay" id="edPlay" aria-label="Play">▶</button><span id="edClock">0:00 / 0:00</span><span class="edsel" id="edSel"></span>
      <span class="edzoom"><button type="button" id="edZo" aria-label="Zoom out">−</button><button type="button" id="edZi" aria-label="Zoom in">＋</button></span></div>
    <div class="edrow edtools">
      <button type="button" id="edDel" disabled>✂ Delete selection</button>
      <button type="button" id="edNorm" title="Brings quiet and loud phrases to the same level across the whole memo">Even out volume</button>
      <button type="button" id="edSil" title="Shortens gaps of 3 seconds or more to 1.5 seconds. Natural pauses stay.">Remove large gaps</button>
      <button type="button" id="edRec">● Record here</button>
      <span class="edpause" role="group" aria-label="Add a pause at the playhead">Add pause <button type="button" data-p="1">Short</button><button type="button" data-p="2">Medium</button><button type="button" data-p="4">Long</button></span>
      <button type="button" id="edRhythm" class="edai" title="AI listens for your intro, finds your natural rhythm after it, and gently evens out the spaces between affirmations. The words themselves are never stretched.">✨ Find my rhythm</button>
      <button type="button" id="edAddCh">＋ Chapter here</button>
      <button type="button" id="edUndo" disabled>↶ Undo</button>
    </div>
    <div class="edrecbar" id="edRecBar" hidden><i></i><span id="edRecT">0:00</span><span id="edRecMsg">Recording… it goes in at the playhead</span><button type="button" id="edRecStop">■ Stop</button></div>
    <h5>Chapters</h5>
    <div class="edch" id="edCh"></div>
    <div class="msg" id="edMsg"></div>
    <div class="acts"><button type="button" id="edClose">CANCEL</button><button type="button" class="go" id="edSave" disabled>SAVE CHANGES</button></div>
  </div></div>`);
  const $ = (id: string) => document.getElementById(id) as any;
  const dlg = $('edDlg'), wrap = $('edWrap') as HTMLDivElement, cv = $('edCv') as HTMLCanvasElement, cx = cv.getContext('2d')!, ov = $('edOv') as HTMLCanvasElement, ox = ov.getContext('2d')!;
  let track: any = null, sr = 44100, sources: Float32Array[] = [], srcPeaks: Float32Array[] = [], dispMax = 1, volBase: null | { segs: Seg[]; y0: number; db: number; lvl: number } = null, trackLvl = 0;
  let st: State = { segs: [], chapters: [], words: [], added: false }, undo: State[] = [], dirty = false;
  let peaks = new Float32Array(0), total = 0; // display peaks and length in seconds of the edited audio
  let head = 0, sel: [number, number] | null = null, zoom = 1, busy = false;
  let ac: AudioContext | null = null, playing: { nodes: AudioBufferSourceNode[]; t0: number; from: number; to: number } | null = null, raf = 0;
  const bufs = new Map<number, AudioBuffer>();
  const msg = (t: string) => ($('edMsg').textContent = t);

  // ---------- state ----------
  let grid: { t0: number; P: number } | null = null;
  let ver = 0, envCache: { ver: number; env: Float32Array } | null = null;
  function rebuild() {
    ver++; total = segLen(st.segs) / sr; if (!volBase) trackLvl = 0;
    const n = Math.max(1, Math.ceil(total * PPS)); peaks = new Float32Array(n); let k = 0;
    for (const s of st.segs) { const P = srcPeaks[s.src], i0 = Math.floor(s.a / sr * PPS), i1 = Math.ceil(s.b / sr * PPS), m = Math.pow(s.g ?? 1, 0.6) / dispMax; for (let i = i0; i < i1 && k < n; i++) peaks[k++] = (P[i] || 0) * m; }
    head = Math.min(head, total); if (sel) { sel = [Math.min(sel[0], total), Math.min(sel[1], total)]; if (sel[1] - sel[0] < 0.05) sel = null; }
    $('edUndo').disabled = !undo.length; $('edSave').disabled = !dirty || busy; paintSel(); renderCh(); draw();
  }
  function push(keepGrid = false) { volBase = null; if (!keepGrid) grid = null; undo.push({ segs: st.segs.map(s => ({ ...s })), chapters: st.chapters.map(c => ({ ...c })), words: st.words, added: st.added, lines: [...(st.lines || [])] }); if (undo.length > 40) undo.shift(); dirty = true; }
  function del(t0: number, t1: number) {
    t0 = Math.max(0, t0); t1 = Math.min(total, t1); if (t1 - t0 < 0.01) return;
    st.segs = cutSegs(st.segs, Math.round(t0 * sr), Math.round(t1 * sr));
    const r = cutTimes(st.chapters, st.words, t0, t1); st.chapters = r.chapters; st.words = r.words;
    if (st.lines) st.lines = st.lines.filter(t => t <= t0 || t >= t1).map(t => t >= t1 ? t - (t1 - t0) : t);
    if (!st.chapters.length || st.chapters[0].t > 0.01) st.chapters.unshift({ t: 0, title: st.chapters[0]?.title || 'Start' }), st.chapters.length > 1 && Math.abs(st.chapters[1].t) < 0.05 && st.chapters.splice(1, 1);
    total = segLen(st.segs) / sr;
  }
  function insLines(at: number, len: number) { if (st.lines) st.lines = st.lines.map(t => t > at ? t + len : t); }

  // ---------- drawing ----------
  const dpr = () => window.devicePixelRatio || 1;
  const W = () => wrap.clientWidth * zoom;
  const xOf = (t: number) => (total ? t / total : 0) * W();
  const tOf = (x: number) => Math.max(0, Math.min(total, (x / W()) * total));
  function draw() {
    const d = dpr(), w = W(), h = wrap.clientHeight || 150;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
    const view0 = wrap.scrollLeft - 20, view1 = wrap.scrollLeft + wrap.clientWidth + 20, mid = h / 2 + 8;
    // chapters: tinted bands, bar and a handle at the top
    st.chapters.forEach((c, k) => { const x0 = xOf(c.t), x1 = xOf(st.chapters[k + 1]?.t ?? total); cx.fillStyle = COLS[k % COLS.length]; cx.globalAlpha = 0.08; cx.fillRect(x0, 0, x1 - x0, h); cx.globalAlpha = 1; });
    if (sel) { const a = xOf(sel[0]), b = xOf(sel[1]), red = drag?.kind === 'cut'; cx.fillStyle = red ? 'rgba(255,90,110,.28)' : 'rgba(90,169,255,.22)'; cx.fillRect(a, 0, b - a, h); cx.fillStyle = red ? '#ff5a6e' : '#5AA9FF'; cx.fillRect(a - 1, 0, 2, h); cx.fillRect(b - 1, 0, 2, h); }
    const step = Math.max(1, Math.round(2)), n = peaks.length;
    for (let x = Math.max(0, Math.floor(view0)); x < Math.min(w, view1); x += step) {
      const i0 = Math.floor(x / w * n), i1 = Math.max(i0 + 1, Math.floor((x + step) / w * n)); let m = 0; for (let i = i0; i < i1 && i < n; i++) m = Math.max(m, peaks[i]);
      const t = x / w * total, inSel = sel && t >= sel[0] && t <= sel[1], ph = Math.max(1, Math.min(1, m) * (h - 30) * 0.95);
      cx.fillStyle = m > 1.02 ? '#ff6b7a' : inSel ? '#9fcbff' : t <= head ? '#25DD5F' : '#6b6b75'; cx.fillRect(x, mid - ph / 2, Math.max(1, step - 0.6), ph);
    }
    st.chapters.forEach((c, k) => {
      const x = xOf(c.t), col = COLS[k % COLS.length]; cx.fillStyle = col; cx.fillRect(x - 1, 0, 2, h);
      if (k > 0) { cx.beginPath(); cx.roundRect ? cx.roundRect(x - 9, 0, 18, 18, 5) : cx.rect(x - 9, 0, 18, 18); cx.fill(); cx.fillStyle = '#111'; cx.font = '700 11px Poppins, system-ui'; cx.textAlign = 'center'; cx.fillText(String(k + 1), x, 13); cx.textAlign = 'start'; }
    });
    if (grid && grid.P > 0.3) { cx.strokeStyle = 'rgba(37,221,95,.35)'; cx.lineWidth = 1; cx.setLineDash([2, 5]); for (let t = grid.t0; t < total; t += grid.P) { const x = xOf(t); if (x < view0 || x > view1) continue; cx.beginPath(); cx.moveTo(x, 22); cx.lineTo(x, h); cx.stroke(); } cx.setLineDash([]); }
    if (tool === 'move') for (const L of shownLines()) { const x = xOf(L.t); if (x < view0 || x > view1) continue; const on = !!mv && Math.abs(mv.x + mv.d - L.t) < 0.01, col = L.own ? '#FFC53D' : '#25DD5F'; cx.fillStyle = col; cx.globalAlpha = on ? 1 : 0.75; cx.fillRect(x - 1, 22, 2, h - 22); cx.beginPath(); cx.moveTo(x - 7, h - 14); cx.lineTo(x + 7, h - 14); cx.lineTo(x, h - 4); cx.closePath(); cx.fill(); cx.fillRect(x - 6, h - 18, 12, 4); cx.globalAlpha = 1; }
    const hx = xOf(head); cx.fillStyle = '#fff'; cx.fillRect(hx - 1, 0, 2, h);
    // CapCut-style volume: a dashed line for the rest of the track, and the selection's own line to drag up or down
    if (sel && sel[1] - sel[0] >= 0.1) {
      const db = selDb(), a = xOf(sel[0]), b = xOf(sel[1]), y0 = yOfDb(0, h), y = yOfDb(db, h);
      cx.setLineDash([4, 4]); cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(view0, y0); cx.lineTo(view1, y0); cx.stroke(); cx.setLineDash([]);
      cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(a, y); cx.lineTo(b, y); cx.stroke();
      const lab = (db >= 0 ? '+' : '') + db.toFixed(1) + ' dB', mx = Math.max(a + 4, Math.min(b - 4, (a + b) / 2)); cx.font = '700 11px Poppins, system-ui';
      const tw = cx.measureText('⇕ ' + lab).width + 14; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect ? cx.roundRect(mx - tw / 2, y - 10, tw, 20, 10) : cx.rect(mx - tw / 2, y - 10, tw, 20); cx.fill();
      cx.fillStyle = '#111'; cx.textAlign = 'center'; cx.fillText('⇕ ' + lab, mx, y + 4); cx.textAlign = 'start';
    }
    $('edClock').textContent = `${fmt(head, true)} / ${fmt(total, true)}`;
    drawOv();
  }
  function drawOv() {
    const d = dpr(), w = ov.clientWidth || 300, h = 26; if (ov.width !== Math.round(w * d)) { ov.width = Math.round(w * d); ov.height = Math.round(h * d); }
    ox.setTransform(d, 0, 0, d, 0, 0); ox.clearRect(0, 0, w, h); const n = peaks.length;
    for (let x = 0; x < w; x += 2) { const i0 = Math.floor(x / w * n), i1 = Math.max(i0 + 1, Math.floor((x + 2) / w * n)); let m = 0; for (let i = i0; i < i1 && i < n; i++) m = Math.max(m, peaks[i]); const ph = Math.max(1, m * h * 0.9); ox.fillStyle = '#55555e'; ox.fillRect(x, (h - ph) / 2, 1.4, ph); }
    if (zoom > 1) { const a = wrap.scrollLeft / W() * w, b = (wrap.scrollLeft + wrap.clientWidth) / W() * w; ox.strokeStyle = '#fff'; ox.lineWidth = 1.5; ox.strokeRect(a + 1, 1, b - a - 2, h - 2); }
    ox.fillStyle = '#fff'; ox.fillRect((total ? head / total : 0) * w - 1, 0, 2, h);
  }
  function paintSel() {
    $('edDel').disabled = !sel || busy;
    $('edSel').textContent = sel ? `Selected ${fmt(sel[0], true)}–${fmt(sel[1], true)} (${(sel[1] - sel[0]).toFixed(1)}s)` : '';
    $('edRec').textContent = sel ? '● Record over selection' : total - head < 0.3 ? '● Continue recording' : '● Record here';
  }
  function renderCh() {
    const L = $('edCh'); L.innerHTML = '';
    st.chapters.forEach((c, k) => {
      const end = st.chapters[k + 1]?.t ?? total, r = document.createElement('div'); r.className = 'edc'; r.style.setProperty('--c', COLS[k % COLS.length]);
      r.innerHTML = `<b>${k + 1}</b><input value="${esc(c.title)}" aria-label="Chapter name" maxlength="80"><span>${fmt(c.t)}</span><button type="button" data-a="sel" title="Select this chapter's audio">Select</button>${k ? '<button type="button" data-a="x" title="Remove this chapter marker (keeps the audio)" aria-label="Remove chapter marker">×</button>' : '<i></i>'}`;
      const inp = r.querySelector('input')!; inp.onchange = () => { const v = inp.value.trim(); if (v && v !== c.title) { push(); c.title = v; $('edSave').disabled = busy; } };
      (r.querySelector('[data-a=sel]') as HTMLElement).onclick = () => { sel = [c.t, end]; head = c.t; paintSel(); draw(); scrollTo(c.t); msg(`Chapter ${k + 1} selected. Delete it, record over it, or press play to hear it.`); };
      const x = r.querySelector('[data-a=x]') as HTMLElement | null; if (x) x.onclick = () => { push(); st.chapters.splice(k, 1); rebuild(); };
      L.appendChild(r);
    });
  }
  function scrollTo(t: number) { if (zoom <= 1) return; const x = xOf(t); if (x < wrap.scrollLeft + 30 || x > wrap.scrollLeft + wrap.clientWidth - 30) wrap.scrollLeft = x - wrap.clientWidth / 3; }

  // ---------- pointer: select, move chapter bars, set the playhead ----------
  // tools (Kheron 30 Dec, like Logic's tool menu but only the main ones)
  type Tool = 'pointer' | 'marquee' | 'scissors' | 'move' | 'zoom'; let tool: Tool = 'pointer';
  const TOOL_TIP: Record<Tool, string> = { pointer: 'Pointer: tap a phrase to select it. Drag its white line for volume, or drag a coloured bar to move a chapter.', marquee: 'Marquee: drag across the wave to select any part.', scissors: 'Scissors: tap a phrase or drag across a part to cut it out. Undo puts it back.', move: 'Move: drag a line left or right to move that bit (it snaps lightly to the beat). Double-tap a line and that bit jumps to the beat on its own. Tap the wave to add your own line.', zoom: 'Zoom: tap to zoom in, drag across a part to fill the screen with it. Shift or Alt tap zooms out.' };
  function setTool(t: Tool) { tool = t; wrap.dataset.tool = t; $('edTools').querySelectorAll('button').forEach((b: HTMLElement) => { const on = b.dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); $('edLead').textContent = TOOL_TIP[t]; ($('edMvMode') as HTMLElement).hidden = t !== 'move'; if (t === 'move' && !grid) { const b = findBeat(); if (typeof b !== 'string') grid = { t0: b.intro, P: b.P }; } draw(); }
  $('edTools').addEventListener('click', (e: Event) => { const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (b?.dataset.tool) setTool(b.dataset.tool as Tool); });
  let drag: null | { kind: 'sel' | 'ch' | 'edge' | 'vol' | 'scrub' | 'cut' | 'zoom'; k?: number; x0: number; t0: number; moved: boolean; edge?: 0 | 1 } = null;
  cv.addEventListener('pointerdown', e => {
    if (busy || rec) return; stopPlay();
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (tool === 'move') { moveDown(x, e.shiftKey || e.altKey); cv.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    if (tool === 'scissors' || tool === 'zoom') { drag = { kind: tool === 'zoom' ? 'zoom' : 'cut', x0: x, t0: tOf(x), moved: false }; (drag as any).alt = e.altKey || e.shiftKey; if (tool === 'scissors') sel = null; cv.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    let k = -1, best = 12; st.chapters.forEach((c, i) => { if (!i) return; const dx = Math.abs(xOf(c.t) - x); if (dx < best && (y < 28 || dx < 6)) { best = dx; k = i; } });
    const vh = sel && sel[1] - sel[0] >= 0.1 && x >= xOf(sel[0]) - 4 && x <= xOf(sel[1]) + 4 && Math.abs(y - yOfDb(selDb(), r.height)) < 14;
    if (vh && sel) { drag = { kind: 'vol', x0: x, t0: 0, moved: false }; volBase = { segs: st.segs.map(s => ({ ...s })), y0: y, db: selDb(), lvl: 0 }; }
    else if (k > 0) drag = { kind: 'ch', k, x0: x, t0: st.chapters[k].t, moved: false };
    else if (sel && Math.abs(xOf(sel[0]) - x) < 10) drag = { kind: 'edge', edge: 0, x0: x, t0: tOf(x), moved: false };
    else if (sel && Math.abs(xOf(sel[1]) - x) < 10) drag = { kind: 'edge', edge: 1, x0: x, t0: tOf(x), moved: false };
    else drag = { kind: tool === 'pointer' ? 'scrub' : 'sel', x0: x, t0: tOf(x), moved: false };
    cv.setPointerCapture(e.pointerId); e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    if (mv) { const r = cv.getBoundingClientRect(); moveDrag(e.clientX - r.left); return; }
    if (!drag) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, t = tOf(x);
    if (drag.kind === 'vol' && volBase && sel) {
      const y = e.clientY - r.top; if (Math.abs(y - volBase.y0) > 2) drag.moved = true; if (!drag.moved) return;
      if (!(drag as any).pushed) { const b = volBase; push(); volBase = b; (drag as any).pushed = true; }
      const per = 18 / (r.height / 2 - 22), want = Math.max(-30, Math.min(18, volBase.db + (volBase.y0 - y) * per)), dDb = want - volBase.db, f = Math.pow(10, dDb / 20);
      st.segs = gainRange(volBase.segs, Math.round(sel[0] * sr), Math.round(sel[1] * sr), g => g * f);
      const b = volBase; rebuild(); volBase = b; selDbKey = ''; return;
    }
    if (Math.abs(x - drag.x0) > 4) drag.moved = true; if (!drag.moved) return;
    if (drag.kind === 'ch') { const k = drag.k!, lo = st.chapters[k - 1].t + 0.3, hi = (st.chapters[k + 1]?.t ?? total) - 0.3; if (!(drag as any).pushed) { push(); (drag as any).pushed = true; } st.chapters[k].t = Math.max(lo, Math.min(hi, t)); head = st.chapters[k].t; }
    else if (drag.kind === 'scrub') { head = t; scrollTo(t); }
    else if (drag.kind === 'cut' || drag.kind === 'zoom') { sel = [Math.min(drag.t0, t), Math.max(drag.t0, t)]; }
    else if (drag.kind === 'edge' && sel) { sel[drag.edge!] = t; if (sel[0] > sel[1]) { sel = [sel[1], sel[0]]; drag.edge = drag.edge ? 0 : 1; } head = sel[0]; }
    else { sel = [Math.min(drag.t0, t), Math.max(drag.t0, t)]; head = sel[0]; }
    paintSel(); draw();
  });
  const up = (e: PointerEvent) => {
    if (mv || mvTap != null) { moveUp(); return; }
    if (!drag) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left;
    if (drag.kind === 'cut' || drag.kind === 'zoom') {
      const t = tOf(x), d = drag as any; let range: [number, number] | null = null;
      if (drag.moved && sel) range = [sel[0], sel[1]]; else if (!drag.moved) { const bk = blocks().find(([a, b]) => t >= a && t <= b); if (bk && drag.kind === 'cut') range = [bk[0], bk[1]]; }
      drag = null;
      if (d.kind === 'cut') { if (range && range[1] - range[0] >= 0.05) { push(); del(range[0], range[1]); sel = null; head = range[0]; rebuild(); msg(`Cut out ${(range[1] - range[0]).toFixed(1)} seconds. Undo puts it back.`); } else { sel = null; head = t; paintSel(); draw(); } return; }
      if (range && range[1] - range[0] >= 0.2) { sel = null; paintSel(); zoom = Math.max(1, Math.min(64, total / (range[1] - range[0]))); draw(); wrap.scrollLeft = xOf(range[0]); head = range[0]; draw(); }
      else { head = t; sel = null; paintSel(); setZoom(d.alt ? zoom / 2 : zoom * 2); }
      return;
    }
    if (drag.kind === 'scrub') { if (drag.moved) { drag = null; draw(); return; } }
    if (drag.kind === 'ch' && drag.moved) { snapChapter(drag.k!); renderCh(); $('edSave').disabled = busy; }
    else if (drag.kind === 'vol') { if (drag.moved) { const d = selDb(); msg(`Volume of the selection ${d >= 0 ? '+' : ''}${d.toFixed(1)} dB against the rest of the memo.${peakOver() ? ' Red bars are too loud and will be turned down a little when you save.' : ''}`); } volBase = null; }
    else if (!drag.moved) { const t = tOf(x), bk = tool === 'pointer' ? blocks().find(([a, b]) => t >= a && t <= b) : undefined; if (bk) { sel = [bk[0], bk[1]]; head = bk[0]; msg('Phrase selected. Drag its white line up or down to change its volume, or delete it.'); } else { head = t; sel = null; } paintSel(); }
    else if (sel && sel[1] - sel[0] < 0.05) { sel = null; paintSel(); }
    drag = null; draw();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // a chapter dropped in a pause moves to just before the voice starts again
  function snapChapter(k: number) {
    const c = st.chapters[k], i = Math.floor(c.t * PPS); const thr = quietThr();
    if ((peaks[i] ?? 1) >= thr) return;
    let j = i; while (j < peaks.length && peaks[j] < thr) j++;
    const t = Math.max(st.chapters[k - 1].t + 0.3, j / PPS - 0.15); if (j < peaks.length && t < (st.chapters[k + 1]?.t ?? total) - 0.3) { c.t = t; head = t; msg(`Chapter ${k + 1} moved to where the voice starts (${fmt(t, true)}).`); }
  }
  // loudness, one value per 20 ms, with each piece's volume applied
  function envOf() {
    if (envCache && envCache.ver === ver) return envCache.env;
    const step = 0.02, n = Math.ceil(total / step), env = new Float32Array(n), win = Math.round(step * sr);
    let pos = 0, i = 0, acc = 0, cnt = 0;
    for (const s of st.segs) { const A = sources[s.src], g2 = (s.g ?? 1) ** 2; for (let j = s.a; j < s.b; j += 2) { acc += A[j] * A[j] * g2; cnt++; if (++pos * 2 >= win) { if (i < n) env[i++] = Math.sqrt(acc / cnt); acc = 0; cnt = 0; pos = 0; } } }
    envCache = { ver, env: env.subarray(0, i) }; return envCache.env;
  }
  function speechThr(env: Float32Array) { const q = Array.from(env).sort((a, b) => a - b), f = (x: number) => q[Math.min(q.length - 1, Math.floor(x * q.length))] || 0; return Math.max(0.004, f(0.1) + (f(0.9) - f(0.1)) * 0.1); }
  // level of the voice in [t0, t1) (pauses left out), in dB
  function lvlOf(t0: number, t1: number) {
    const env = envOf(), thr = speechThr(env); let s2 = 0, n = 0;
    for (let i = Math.floor(t0 / 0.02); i < Math.min(env.length, Math.ceil(t1 / 0.02)); i++) if (env[i] >= thr) { s2 += env[i] * env[i]; n++; }
    return n ? 10 * Math.log10(s2 / n) : -90;
  }
  // speech blocks between pauses of 0.3 s or more: what a click selects, and what Even out volume levels
  function blocks(): [number, number][] {
    const env = envOf(), step = 0.02, pauses = findPauses(env, step, 0.3), out: [number, number][] = []; let a = 0;
    for (const [p0, p1] of pauses) { if (p0 - a >= 0.15) out.push([a, p0]); a = p1; }
    if (total - a >= 0.15) out.push([a, total]);
    return out;
  }
  const yOfDb = (db: number, h: number) => { const mid = h / 2 + 8; return mid - Math.max(-18, Math.min(18, db)) / 18 * (h / 2 - 22); };
  let selDbKey = '', selDbVal = 0;
  function selDb() { if (!sel) return 0; const k = ver + ':' + sel[0] + ':' + sel[1]; if (k !== selDbKey) { selDbKey = k; if (!trackLvl) trackLvl = lvlOf(0, total); selDbVal = Math.max(-40, lvlOf(sel[0], sel[1]) - trackLvl); } return selDbVal; }
  function quietThr() { const s = Array.from(peaks).sort((a, b) => a - b), q = (f: number) => s[Math.floor(f * (s.length - 1))] || 0; return q(0.1) + (q(0.9) - q(0.1)) * 0.12; }
  wrap.addEventListener('scroll', drawOvOnly);
  function drawOvOnly() { draw(); }
  ov.addEventListener('pointerdown', e => { const r = ov.getBoundingClientRect(), f = (e.clientX - r.left) / r.width; if (zoom > 1) wrap.scrollLeft = f * W() - wrap.clientWidth / 2; else { head = f * total; sel = null; paintSel(); draw(); } });
  function setZoom(z: number) { const t = head; zoom = Math.max(1, Math.min(64, z)); draw(); wrap.scrollLeft = xOf(t) - wrap.clientWidth / 2; draw(); }
  $('edZi').onclick = () => setZoom(zoom * 2); $('edZo').onclick = () => setZoom(zoom / 2);

  // ---------- playback (Web Audio, straight from the pieces) ----------
  function bufOf(i: number) {
    let b = bufs.get(i); if (b) return b;
    b = ac!.createBuffer(1, sources[i].length, sr); b.copyToChannel(sources[i] as Float32Array<ArrayBuffer>, 0); bufs.set(i, b); return b;
  }
  function play() {
    if (!total) return; stopPlay();
    ac = ac || new (window.AudioContext || (window as any).webkitAudioContext)(); ac.resume?.();
    const from = sel ? sel[0] : head >= total - 0.05 ? 0 : head, to = sel ? sel[1] : total, when = ac.currentTime + 0.05, nodes: AudioBufferSourceNode[] = [];
    let pos = 0;
    for (const s of st.segs) {
      const S = pos / sr, L = (s.b - s.a) / sr; pos += s.b - s.a;
      if (S + L <= from || S >= to) continue;
      const off = Math.max(0, from - S), dur = Math.min(S + L, to) - (S + off);
      const n = ac.createBufferSource(); n.buffer = bufOf(s.src); if ((s.g ?? 1) !== 1) { const gn = ac.createGain(); gn.gain.value = s.g!; n.connect(gn); gn.connect(ac.destination); } else n.connect(ac.destination); n.start(when + (S + off - from), s.a / sr + off, dur); nodes.push(n);
    }
    playing = { nodes, t0: when, from, to }; $('edPlay').textContent = '❚❚'; $('edPlay').setAttribute('aria-label', 'Pause');
    const loop = () => { if (!playing || !ac) return; const t = playing.from + Math.max(0, ac.currentTime - playing.t0); head = Math.min(t, playing.to); scrollTo(head); draw(); if (t >= playing.to) { stopPlay(); if (sel) head = sel[0]; draw(); return; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  function stopPlay() { cancelAnimationFrame(raf); if (playing) { playing.nodes.forEach(n => { try { n.stop(); } catch {} }); playing = null; } $('edPlay').textContent = '▶'; $('edPlay').setAttribute('aria-label', 'Play'); }
  $('edPlay').onclick = () => (playing ? stopPlay() : play());

  // ---------- tools ----------
  $('edDel').onclick = () => {
    if (!sel || busy) return; stopPlay(); push(); const [a, b] = sel; del(a, b); sel = null; head = a; rebuild();
    msg(`Deleted ${(b - a).toFixed(1)} seconds.`);
  };
  $('edSil').onclick = () => {
    if (busy || !total) return; stopPlay();
    const step = 0.02, env = envOf();
    // affirmations breathe: only large gaps (3 s or more) are touched, and each keeps 1.5 s so the natural pause and flow stay
    const BIG = 3, keep = 1.5, pauses = findPauses(env, step, 1.5);
    const cuts: [number, number][] = [];
    for (const [a, b] of pauses) {
      if (a <= 0.05) { if (b > 1.5) cuts.push([0, b - 0.6]); continue; } // a long wait before the voice starts
      if (b >= total - 0.05) { if (b - a > 2) cuts.push([a + 1.2, total]); continue; } // long silence after the last word
      if (b - a >= BIG) cuts.push([a + keep / 2, b - keep / 2]);
    }
    const valid = cuts.filter(([a, b]) => b - a > 0.05);
    if (!valid.length) { msg('No large gaps found (3 seconds or more). Natural pauses are left as they are. Select a part and delete it to cut by hand.'); return; }
    push(); let saved = 0; for (const [a, b] of valid.reverse()) { del(a, b); saved += b - a; } sel = null; rebuild();
    msg(`Shortened ${valid.length} large gap${valid.length > 1 ? 's' : ''} to a natural pause, ${saved.toFixed(1)} seconds removed. Shorter pauses were left alone.`);
  };
  // a short (1 s), medium (2 s) or long (4 s) pause, put in at the nearest quiet spot so no word is cut
  dlg.querySelectorAll('.edpause button').forEach((b: HTMLElement) => b.onclick = () => {
    if (busy || rec || !total) return; stopPlay();
    const len = +(b.dataset.p || 1), thr = quietThr(), i0 = Math.round(head * PPS);
    let at = head;
    if ((peaks[i0] ?? 0) >= thr) { for (let d = 1; d <= PPS * 0.6; d++) { if ((peaks[i0 + d] ?? 1) < thr) { at = (i0 + d) / PPS; break; } if ((peaks[i0 - d] ?? 1) < thr) { at = (i0 - d) / PPS; break; } } }
    at = Math.max(0, Math.min(total, at));
    push(); const n = Math.round(len * sr), i = sources.push(new Float32Array(n)) - 1; srcPeaks.push(new Float32Array(Math.ceil(len * PPS)));
    st.segs = insertSegs(st.segs, Math.round(at * sr), { src: i, a: 0, b: n });
    const r = insertTimes(st.chapters, st.words, at, len); st.chapters = r.chapters; st.words = r.words; insLines(at, len);
    head = at + len; sel = null; rebuild(); scrollTo(head);
    msg(`Added a ${b.textContent!.toLowerCase()} pause (${len} s) at ${fmt(at, true)}.${Math.abs(at - (i0 / PPS)) > 0.05 ? ' Moved to the nearest gap so no word is cut.' : ''}`);
  });
  // Even out volume: every phrase is brought to the memo's typical level (at most 3x louder or quieter), pauses untouched
  // Find my rhythm (Kheron 30 Dec): a loose quantise for spoken affirmations. The intro is left as it is; after it, the gap
  // before each affirmation is nudged so they start on the speaker's own beat (the typical time from one start to the next).
  // Only the spaces change: gaps are shortened from their middle or lengthened with their own room sound, never the words.
  function phrases(): [number, number][] {
    const out: [number, number][] = [];
    for (const b of blocks()) { const l = out[out.length - 1]; if (l && b[0] - l[1] < 0.45) l[1] = b[1]; else out.push([b[0], b[1]]); }
    return out;
  }
  function segsAt(t0: number, t1: number): Seg[] {
    const x0 = Math.round(t0 * sr), x1 = Math.round(t1 * sr), out: Seg[] = []; let pos = 0;
    for (const s of st.segs) { const L = s.b - s.a, s0 = pos; pos += L; const a = Math.max(x0, s0), b = Math.min(x1, pos); if (b > a) out.push({ ...s, a: s.a + (a - s0), b: s.a + (b - s0) }); }
    return out;
  }
  let silSrc = -1; // a short piece of digital silence, made once and reused when a gap has no room sound to copy
  function stretchGap(g0: number, g1: number, d: number) { // d > 0 lengthens the gap [g0, g1] by d seconds, d < 0 shortens it
    const mid = (g0 + g1) / 2;
    if (d < 0) { const cut = Math.min(-d, g1 - g0 - 0.25); if (cut > 0.02) del(mid - cut / 2, mid + cut / 2); return; }
    if (d < 0.02) return;
    let tone = segsAt(Math.max(g0 + 0.05, mid - 0.1), Math.min(g1 - 0.05, mid + 0.1));
    if (!segLen(tone)) { if (silSrc < 0) { silSrc = sources.push(new Float32Array(Math.round(0.5 * sr))) - 1; srcPeaks.push(new Float32Array(Math.ceil(0.5 * PPS))); } tone = [{ src: silSrc, a: 0, b: sources[silSrc].length }]; }
    const need = Math.round(d * sr); let x = Math.round(mid * sr), done = 0;
    while (done < need) for (const p of tone) { if (done >= need) break; const L = Math.min(p.b - p.a, need - done), piece = { ...p, b: p.a + L }; st.segs = insertSegs(st.segs, x, piece); x += L; done += L; }
    const r = insertTimes(st.chapters, st.words, mid, need / sr); st.chapters = r.chapters; st.words = r.words; insLines(mid, need / sr); total = segLen(st.segs) / sr;
  }
  // the speaker's own beat: where the intro ends and the typical time from one affirmation's start to the next
  function findBeat(): string | { ph: [number, number][]; on: number[]; start: number; P: number; intro: number } {
    const ph = phrases();
    if (ph.length < 5) return 'Not enough separate affirmations to find a rhythm yet (at least 5 with a pause between them).';
    const on = ph.map(p => p[0]), iv = on.slice(1).map((o, i) => o - on[i]);
    let start = 0;
    const m = st.words.length ? affirmMap(st.words) : null;
    if (m?.isAff && m.startT > 0.5) { const k = ph.findIndex(p => p[0] >= m.startT - 0.3); if (k > 0) start = k; }
    else for (let k = 0; k + 3 < iv.length; k++) { const w = iv.slice(k, k + 4), lo = Math.min(...w), hi = Math.max(...w); if (hi / lo <= 1.8) { start = k; break; } }
    const rest = iv.slice(start).sort((a, c) => a - c); if (rest.length < 3) return 'After the intro there aren\'t enough affirmations to find a rhythm.';
    return { ph, on, start, P: rest[Math.floor(rest.length / 2)], intro: start > 0 ? ph[start][0] : 0 };
  }
  $('edRhythm').onclick = () => {
    if (busy || rec || !total) return; stopPlay();
    const strength = 0.6; // loose: moves each space most of the way to the beat, keeps some of the speaker's own feel
    const fb = findBeat(); if (typeof fb === 'string') { msg(fb); return; }
    const { ph, on, start, P } = fb;
    // the new spacing for each affirmation after the intro: a whole number of beats, never closer than a short breath
    const dI: number[] = new Array(ph.length).fill(0);
    for (let i = start + 1; i < ph.length; i++) {
      const I = on[i] - on[i - 1], len = ph[i - 1][1] - ph[i - 1][0], want = Math.max(P * Math.max(1, Math.round(I / P)), len + 0.35);
      dI[i] = (want - I) * strength;
    }
    if (dI.every(d => Math.abs(d) < 0.03)) { msg('Your affirmations are already on a steady rhythm.'); return; }
    push();
    for (let i = ph.length - 1; i > start; i--) if (Math.abs(dI[i]) >= 0.03) stretchGap(ph[i - 1][1], ph[i][0], dI[i]);
    const intro = start > 0 ? ph[start][0] : 0; grid = { t0: intro, P }; sel = null; head = intro; rebuild(); grid = { t0: intro, P }; draw();
    const moved = dI.filter(d => Math.abs(d) >= 0.03).length;
    msg(`Found your rhythm: about one affirmation every ${P.toFixed(1)} s${start > 0 ? `, starting after the intro at ${fmt(intro)}` : ''}. Evened out ${moved} space${moved > 1 ? 's' : ''} gently; the green lines show the beat. Undo if it feels off.`);
  };
  // ---------- Move tool (Kheron 30 Dec): each bit starts at a line. Drag a line to move that bit (and, by choice, everything
  // after it), with a light snap to the beat. Double-tap a line and that bit alone jumps to the nearest beat. Tap the wave to
  // add your own line, to split a bit so the end of a sentence can come in earlier or a new sentence can start later.
  // Only silence is added or taken away, so a moved bit never covers speech.
  let mvMode: 'after' | 'one' = 'after', mvTap: number | null = null, biteCache: { ver: number; L: { t: number; own: boolean }[] } | null = null;
  let mv: null | { x: number; base: State; total: number; g0: number; e0: number; y: number; one: boolean; x0: number; d: number; pushed: boolean; L: { t: number; own: boolean }[]; snapped: boolean; capped: boolean } = null;
  $('edMvMode').addEventListener('click', (e: Event) => { const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!b) return; mvMode = b.dataset.m as 'after' | 'one'; $('edMvMode').querySelectorAll('button').forEach((x: HTMLElement) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); });
  function quietBefore(t: number) { const env = envOf(), thr = speechThr(env); let i = Math.min(env.length, Math.round(t / 0.02)) - 1; while (i >= 0 && env[i] < thr) i--; return Math.min(t, Math.max(0, (i + 1) * 0.02)); }
  function biteLines() {
    if (biteCache?.ver === ver) return biteCache.L;
    const L = phrases().slice(1).map(p => ({ t: p[0], own: false }));
    for (const t of st.lines || []) { const k = L.findIndex(l => Math.abs(l.t - t) < 0.15); if (k >= 0) L[k].own = true; else L.push({ t, own: true }); }
    L.sort((a, b) => a.t - b.t); biteCache = { ver, L }; return L;
  }
  function shownLines() { const m = mv; if (!m) return biteLines(); return m.L.map(l => ({ own: l.own, t: l.t === m.x || (l.t > m.x && !m.one) ? l.t + m.d : l.t })); }
  const copyState = (b: State): State => ({ segs: b.segs.map(s => ({ ...s })), chapters: b.chapters.map(c => ({ ...c })), words: b.words, added: b.added, lines: [...(b.lines || [])] });
  function lineNear(x: number) { const L = biteLines(); let k = -1, best = 12; L.forEach((l, i) => { const dx = Math.abs(xOf(l.t) - x); if (dx < best) { best = dx; k = i; } }); return k; }
  function startMove(k: number, one: boolean, x0: number) {
    const L = biteLines(), t = L[k].t, nx = L[k + 1]?.t;
    if (!grid) { const b = findBeat(); if (typeof b !== 'string') grid = { t0: b.intro, P: b.P }; }
    mv = { x: t, base: copyState(st), total, g0: quietBefore(t), e0: nx != null ? quietBefore(nx) : total, y: nx ?? total, one: one && nx != null, x0, d: 0, pushed: false, L: L.map(l => ({ ...l })), snapped: false, capped: false };
  }
  function fitMove(d: number) { // light snap to the beat, then keep a short breath so no words touch
    const m = mv!; m.snapped = false; m.capped = false;
    if (grid && grid.P > 0.3) { const tg = m.x + d, b = grid.t0 + Math.round((tg - grid.t0) / grid.P) * grid.P; if (b > 0 && Math.abs(tg - b) < Math.min(0.18, grid.P * 0.12)) { d = b - m.x; m.snapped = true; } }
    const lo = -Math.max(0, m.x - m.g0 - 0.12), hi = m.one ? Math.max(0, m.y - m.e0 - 0.12) : Infinity;
    if (d < lo) { d = lo; m.capped = true; m.snapped = false; } if (d > hi) { d = hi; m.capped = true; m.snapped = false; }
    return d;
  }
  function shiftGap(g0: number, g1: number, d: number) { if (d > 0) { stretchGap(g0, g1, d); return; } const c = Math.min(-d, g1 - g0); if (c > 0.005) { const mid = (g0 + g1) / 2; del(mid - c / 2, mid + c / 2); } }
  function applyMove(d: number) {
    const m = mv!; st = copyState(m.base); total = m.total; m.d = d;
    if (Math.abs(d) < 0.005) return;
    if (m.one) shiftGap(m.e0, m.y, -d); // later edit first, so the earlier times stay right
    shiftGap(m.g0, m.x, d);
  }
  function moveDown(x: number, flip: boolean) {
    const k = lineNear(x); if (k < 0) { mvTap = tOf(x); return; }
    startMove(k, flip ? mvMode !== 'one' : mvMode === 'one', x); draw();
  }
  function moveDrag(px: number) {
    const m = mv!; if (!m.pushed && Math.abs(px - m.x0) < 4) return;
    if (!m.pushed) { push(true); m.pushed = true; }
    const d = fitMove((px - m.x0) / W() * m.total); if (Math.abs(d - m.d) < 0.004 && m.d) return;
    applyMove(d); head = m.x + d; sel = null; rebuild();
  }
  function moveDone() {
    const m = mv!; mv = null;
    if (!m.pushed || Math.abs(m.d) < 0.005) { if (m.pushed) { const s = undo.pop(); if (s) st = s; } rebuild(); return; }
    rebuild();
    msg(`Moved that bit ${Math.abs(m.d).toFixed(2)} s ${m.d > 0 ? 'later' : 'earlier'}${m.snapped ? ', onto the beat' : ''}${m.one ? '; everything after it stayed where it was' : ', with everything after it'}.${m.capped ? ' It stopped there so no words overlap.' : ''} Undo puts it back.`);
  }
  function moveUp() {
    if (mv) { moveDone(); return; }
    let t = mvTap!; mvTap = null;
    const env = envOf(); let bi = Math.round(t / 0.02); for (let i = Math.max(0, bi - 12); i <= Math.min(env.length - 1, bi + 12); i++) if (env[i] < env[bi] * 0.9) bi = i; // nearest quiet dip, so the line falls between words
    t = Math.max(0.05, Math.min(total - 0.05, bi * 0.02 + 0.01));
    if (biteLines().some(l => Math.abs(l.t - t) < 0.15)) { head = t; draw(); return; }
    push(true); st.lines = [...(st.lines || []), t].sort((a, b) => a - b); head = t; rebuild();
    msg(`Line added at ${fmt(t, true)}. Drag it to move the bit after it. Undo removes it.`);
  }
  cv.addEventListener('dblclick', e => {
    if (tool !== 'move' || busy || rec) return; const r = cv.getBoundingClientRect(), k = lineNear(e.clientX - r.left); if (k < 0) return;
    startMove(k, true, 0); const m = mv!;
    if (!grid) { mv = null; msg('There isn\'t a steady enough rhythm here to snap to yet.'); return; }
    const b = grid.t0 + Math.round((m.x - grid.t0) / grid.P) * grid.P; let d = b - m.x;
    const lo = -Math.max(0, m.x - m.g0 - 0.12), hi = Math.max(0, m.y - m.e0 - 0.12); m.capped = d < lo || (m.one && d > hi); d = Math.max(lo, m.one ? Math.min(hi, d) : d);
    if (Math.abs(d) < 0.01) { mv = null; msg(m.capped ? 'That bit can\'t move closer to the beat without touching other words.' : 'That bit is already on the beat.'); return; }
    push(true); m.pushed = true; applyMove(d); m.snapped = !m.capped; head = m.x + d; moveDone();
  });
  $('edNorm').onclick = () => {
    if (busy || !total) return; stopPlay();
    const bk = blocks().filter(([a, b]) => b - a >= 0.3); if (bk.length < 2) { msg('Not enough separate phrases to even out.'); return; }
    const lv = bk.map(([a, b]) => lvlOf(a, b)), sorted = [...lv].filter(v => v > -80).sort((a, b) => a - b), target = sorted[Math.floor(sorted.length / 2)];
    push(); let segs = st.segs, moved = 0;
    bk.forEach(([a, b], i) => { if (lv[i] <= -80) return; const dDb = Math.max(-9.5, Math.min(9.5, target - lv[i])); if (Math.abs(dDb) < 1) return; moved++; const f = Math.pow(10, dDb / 20); segs = gainRange(segs, Math.round(a * sr), Math.round(b * sr), g => g * f); });
    if (!moved) { undo.pop(); msg('The volume is already even across the memo.'); return; }
    st.segs = segs; trackLvl = 0; rebuild();
    msg(`Evened out ${moved} phrase${moved > 1 ? 's' : ''} to the same level. Tap a phrase to fine-tune it by dragging its line.`);
  };
  $('edAddCh').onclick = () => {
    if (busy) return; if (st.chapters.some(c => Math.abs(c.t - head) < 0.5)) { msg('There is already a chapter here.'); return; }
    push(); st.chapters.push({ t: head, title: 'Chapter at ' + fmt(head) }); st.chapters.sort((a, b) => a.t - b.t); rebuild();
    const k = st.chapters.findIndex(c => c.t === head); ($('edCh').children[k]?.querySelector('input') as HTMLInputElement)?.focus();
  };
  $('edUndo').onclick = () => { const s = undo.pop(); if (!s) return; stopPlay(); st = s; dirty = true; rebuild(); msg('Undone.'); };

  // ---------- record more (at the playhead, over a selection, or at the end) ----------
  let rec: MediaRecorder | null = null, recStream: MediaStream | null = null, recTick = 0;
  $('edRec').onclick = async () => {
    if (busy || rec) return; stopPlay();
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) { msg('This browser can\'t record. Try Chrome or Safari.'); return; }
    try { recStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { msg('Microphone not allowed. Allow it in your browser settings, then try again.'); return; }
    const type = pickType(), chunks: Blob[] = [], at = sel ? sel[0] : head, over = sel ? [...sel] as [number, number] : null;
    rec = type ? new MediaRecorder(recStream, { mimeType: type }) : new MediaRecorder(recStream);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      recStream?.getTracks().forEach(t => t.stop()); recStream = null; clearInterval(recTick); $('edRecBar').hidden = true; dlg.classList.remove('recording');
      const blob = new Blob(chunks, { type: rec?.mimeType || type || 'audio/webm' }); rec = null;
      try {
        const pcm = await toMono(blob); if (pcm.length < sr * 0.3) { msg('That was too short to add.'); return; }
        push(); if (over) del(over[0], over[1]);
        const i = sources.push(pcm) - 1; srcPeaks.push(peaksOf(pcm));
        st.segs = insertSegs(st.segs, Math.round(at * sr), { src: i, a: 0, b: pcm.length });
        const len = pcm.length / sr, r = insertTimes(st.chapters, st.words, at, len); st.chapters = r.chapters; st.words = r.words; st.added = true; insLines(at, len);
        sel = [at, at + len]; head = at; rebuild(); scrollTo(at);
        msg(`Added ${len.toFixed(1)} seconds${over ? ' in place of the selection' : ''}. It's selected: press play to hear it. Captions are remade when you save.`);
      } catch { msg('Could not read that recording. Try again.'); }
    };
    rec.start(500); dlg.classList.add('recording'); $('edRecBar').hidden = false; $('edRecT').textContent = '0:00';
    $('edRecMsg').textContent = over ? 'Recording… it replaces the selection' : total - at < 0.3 ? 'Recording… carrying on from the end' : 'Recording… it goes in at the playhead';
    const t0 = performance.now(); recTick = window.setInterval(() => ($('edRecT').textContent = fmt((performance.now() - t0) / 1000)), 250);
  };
  $('edRecStop').onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); };

  async function toMono(blob: Blob) {
    const O = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
    const ab: AudioBuffer = await new O(1, 1, sr).decodeAudioData(await blob.arrayBuffer());
    if (ab.numberOfChannels === 1) return new Float32Array(ab.getChannelData(0));
    const a = ab.getChannelData(0), b = ab.getChannelData(1), out = new Float32Array(a.length); for (let i = 0; i < a.length; i++) out[i] = (a[i] + b[i]) / 2; return out;
  }
  function peaksOf(pcm: Float32Array) {
    const n = Math.ceil(pcm.length / sr * PPS), step = sr / PPS, out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; const a = Math.floor(i * step), b = Math.min(pcm.length, Math.floor((i + 1) * step)); for (let j = a; j < b; j += 4) { const v = Math.abs(pcm[j]); if (v > m) m = v; } out[i] = m; }
    for (let i = 0; i < n; i++) out[i] = Math.pow(out[i], 0.6); // true level, so louder and quieter parts show as they are
    return out;
  }
  // new recordings are scaled to the same display height as the memo
  function peakOver() { for (const v of peaks) if (v > 1.02) return true; return false; }
  function render() {
    const out = new Float32Array(segLen(st.segs)); let k = 0, mx = 0;
    for (const s of st.segs) { const A = sources[s.src].subarray(s.a, s.b), g = s.g ?? 1; if (g === 1) out.set(A, k); else for (let i = 0; i < A.length; i++) out[k + i] = A[i] * g; k += A.length; }
    for (let i = 0; i < out.length; i++) { const v = Math.abs(out[i]); if (v > mx) mx = v; }
    if (mx > 0.97) { const f = 0.97 / mx; for (let i = 0; i < out.length; i++) out[i] *= f; } // never clips: louder parts turn the whole memo down a touch
    return out;
  }

  // ---------- open, save, close ----------
  $('edSave').onclick = async () => {
    if (!track || !dirty || busy) return; stopPlay(); busy = true; $('edSave').disabled = true; paintSel(); dlg.classList.add('busy');
    try {
      await o.apply(track, { pcm: render(), sr, chapters: st.chapters, words: st.words, added: st.added }, m => msg(m));
      dirty = false; close(true);
    } catch (err: any) { msg('Could not save: ' + (err?.message || err) + '. Your edits are still here; try again.'); }
    finally { busy = false; dlg.classList.remove('busy'); $('edSave').disabled = !dirty; paintSel(); }
  };
  let armed = 0;
  $('edClose').onclick = () => {
    if (busy) return;
    if (dirty && Date.now() - armed > 4000) { armed = Date.now(); $('edClose').textContent = 'TAP AGAIN TO DISCARD'; setTimeout(() => ($('edClose').textContent = 'CANCEL'), 4000); return; }
    close(false);
  };
  function close(saved: boolean) {
    stopPlay(); if (rec) { rec.onstop = null; try { rec.stop(); } catch {} rec = null; recStream?.getTracks().forEach(t => t.stop()); clearInterval(recTick); }
    dlg.classList.remove('open', 'recording'); $('edRecBar').hidden = true; sources = []; srcPeaks = []; bufs.clear(); track = null;
    try { ac?.close(); } catch {} ac = null;
    if (saved) o.toast('Memo saved ✓');
  }
  addEventListener('resize', () => { if (dlg.classList.contains('open')) draw(); });
  addEventListener('keydown', e => {
    if (!dlg.classList.contains('open') || (e.target as HTMLElement).closest('input')) return;
    if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); $('edPlay').click(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); e.stopPropagation(); $('edDel').click(); }
    else if (e.key === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); $('edUndo').click(); }
  }, true);

  return async function open(t: any) {
    if (!t) return; o.pauseMain();
    track = t; undo = []; dirty = false; sel = null; head = 0; zoom = 1; setTool('pointer'); busy = true; sources = []; srcPeaks = []; silSrc = -1; bufs.clear();
    $('edTtl').textContent = t.title || ''; $('edClose').textContent = 'CANCEL'; dlg.classList.add('open', 'busy');
    st = { segs: [], chapters: [], words: [], added: false }; rebuild(); msg('Loading the memo…');
    try {
      const blob = await o.blobOf(t); if (track !== t) return;
      // long memos are edited at a lower sample rate to spare phone memory (the saved file is resampled anyway)
      sr = (t.duration || 0) > 1500 ? 22050 : 44100;
      const pcm = await toMono(blob); if (track !== t) return;
      sources = [pcm]; srcPeaks = [peaksOf(pcm)]; { let mx = 0; for (const v of srcPeaks[0]) if (v > mx) mx = v; dispMax = mx || 1; }
      const len = pcm.length / sr;
      const chapters = (t.chapters?.length ? t.chapters : [{ t: 0, title: 'Start' }]).map((c: Chap) => ({ t: Math.min(c.t, len), title: c.title }));
      st = { segs: [{ src: 0, a: 0, b: pcm.length }], chapters, words: (t.words || []).map((w: Word) => ({ ...w })), added: false };
      busy = false; dlg.classList.remove('busy'); rebuild();
      msg(t.chapters?.length > 1 ? 'Tip: drop a chapter bar in a pause and it moves to where the voice starts.' : '');
    } catch (err: any) { busy = false; dlg.classList.remove('busy'); msg('Could not open this memo for editing (' + (err?.message || err) + ').'); }
  };
}
