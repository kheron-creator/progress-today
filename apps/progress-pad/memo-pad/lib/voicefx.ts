// Voice clean-up and a simple EQ for your own memos (Kheron, 30 Dec): "Is there something I could press to optimise
// the voice, or a very basic EQ to take off a bit of bottom end?"
// It opens over the captions on the main page. One tap on "Optimise voice" sets a voice preset (low cut, less boom and
// boxiness, more clarity and air, even volume, quieter pauses). The graph shows the EQ: drag the dots up or down, and
// the low-cut dot left or right. Before / After plays the memo through it while you adjust. Save makes a new MP3 for
// the memo; the original file is kept, so "Restore original" always goes back.
// Everything runs on this device (Web Audio), so it costs nothing and works offline once the memo is loaded.
// Feature switch: voice_fx (on for staging and previews, off on the live site).

export type Fx = { cut: number; bass: number; body: number; clar: number; air: number; level: boolean; gate: boolean };
export const FLAT: Fx = { cut: 0, bass: 0, body: 0, clar: 0, air: 0, level: false, gate: false };
export const OPTIMISE: Fx = { cut: 90, bass: -3, body: -3, clar: 3, air: 2, level: true, gate: true };
const BANDS = [
  { k: 'bass', f: 120, type: 'lowshelf', q: 0.7, name: 'Bottom end' },
  { k: 'body', f: 350, type: 'peaking', q: 1.1, name: 'Boxiness' },
  { k: 'clar', f: 3000, type: 'peaking', q: 0.9, name: 'Clarity' },
  { k: 'air', f: 10000, type: 'highshelf', q: 0.7, name: 'Air' },
] as const;
const F0 = 40, F1 = 16000, DB = 12, CUT_MAX = 250;
const isFlat = (x: Fx) => !x.cut && !x.bass && !x.body && !x.clar && !x.air && !x.level && !x.gate;
const same = (a: Fx, b: Fx) => (Object.keys(FLAT) as (keyof Fx)[]).every(k => a[k] === b[k]);

// the processing chain, the same for listening and for saving
function chain(ctx: BaseAudioContext, fx: Fx) {
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.Q.value = 0.707;
  const bands = BANDS.map(b => { const n = ctx.createBiquadFilter(); n.type = b.type as BiquadFilterType; n.frequency.value = b.f; n.Q.value = b.q; return n; });
  const comp = ctx.createDynamicsCompressor(), make = ctx.createGain();
  hp.connect(bands[0]); bands.reduce((a, b) => (a.connect(b), b)); bands[3].connect(comp); comp.connect(make);
  const set = (x: Fx) => {
    hp.frequency.value = x.cut || 10;
    BANDS.forEach((b, i) => (bands[i].gain.value = (x as any)[b.k]));
    // "Even out volume": a gentle voice leveller with make-up gain; off = straight through
    comp.threshold.value = x.level ? -26 : 0; comp.ratio.value = x.level ? 3 : 1; comp.knee.value = 10;
    comp.attack.value = 0.006; comp.release.value = 0.22; make.gain.value = x.level ? 1.8 : 1;
  };
  set(fx);
  return { input: hp as AudioNode, output: make as AudioNode, hp, bands, set };
}

// "Quieten pauses": a gentle downward expander. Between phrases, room noise and hiss drop by up to 12 dB; speech is untouched.
export function quietenPauses(ab: AudioBuffer, ctx: BaseAudioContext): AudioBuffer {
  const sr = ab.sampleRate, n = ab.length, chs = [...Array(ab.numberOfChannels)].map((_, k) => ab.getChannelData(k));
  const win = Math.max(1, Math.floor(sr * 0.01)), W = Math.ceil(n / win), rms = new Float32Array(W);
  for (let w = 0; w < W; w++) { let s = 0; const a = w * win, b = Math.min(n, a + win); for (let i = a; i < b; i++) { let v = 0; for (const c of chs) v += c[i]; v /= chs.length; s += v * v; } rms[w] = Math.sqrt(s / (b - a)); }
  const sorted = Array.from(rms).filter(v => v > 1e-5).sort((a, b) => a - b);
  if (sorted.length < 20) return ab;
  const floor = sorted[Math.floor(sorted.length * 0.1)], thr = Math.max(floor * 3, 0.004), lo = 0.25;
  const g = new Float32Array(W); let cur = 1, hold = 0;
  for (let w = 0; w < W; w++) {
    if (rms[w] >= thr) hold = 15; else if (hold > 0) hold--; // keep 150 ms after speech so word endings aren't clipped
    const target = hold > 0 || rms[w] >= thr ? 1 : Math.max(lo, (rms[w] / thr) ** 2);
    cur += (target - cur) * (target > cur ? 0.6 : 0.08); g[w] = cur;
  }
  const out = ctx.createBuffer(ab.numberOfChannels, n, sr);
  chs.forEach((c, k) => { const o = out.getChannelData(k); for (let i = 0; i < n; i++) { const p = i / win, w = Math.min(W - 1, Math.floor(p)), w2 = Math.min(W - 1, w + 1), f = p - w; o[i] = c[i] * (g[w] + (g[w2] - g[w]) * f); } });
  return out;
}

// render the whole memo through the chain (for saving)
export async function renderFx(ab: AudioBuffer, fx: Fx, sr: number): Promise<AudioBuffer> {
  const O = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const off: OfflineAudioContext = new O(1, Math.ceil(ab.duration * sr), sr);
  const src = off.createBufferSource(); src.buffer = fx.gate ? quietenPauses(ab, off) : ab;
  const c = chain(off, fx); src.connect(c.input); c.output.connect(off.destination); src.start();
  return off.startRendering();
}

type Opts = {
  host: HTMLElement;                                    // where the panel sits (the captions area)
  current: () => any;                                   // the memo on screen
  canUse: (t: any) => boolean;                          // own memo, signed in, switch on
  source: (t: any) => Promise<Blob>;                    // the original audio (not an earlier clean-up)
  hasOriginal: (t: any) => Promise<boolean>;            // a kept original exists (the memo plays a cleaned copy)
  save: (t: any, ab: AudioBuffer, fx: Fx, onP: (x: number, msg: string) => void) => Promise<void>; // encode, upload, point the memo at it
  restore: (t: any) => Promise<void>;
  mainAudio: HTMLAudioElement;
  toast: (s: string, warn?: boolean) => void;
};

export function initVoiceFx(o: Opts) {
  o.host.insertAdjacentHTML('beforeend', `<div class="vfx" id="vfx" hidden role="dialog" aria-labelledby="vfxH">
    <div class="vfxin">
      <div class="vfxtop"><h3 id="vfxH">Voice</h3><button type="button" class="vfxx" id="vfxX" aria-label="Close">✕</button></div>
      <button type="button" class="vfxopt" id="vfxOpt">✨ Optimise voice</button>
      <div class="vfxgraph"><canvas id="vfxG" width="640" height="220" aria-label="EQ graph: drag the dots"></canvas><div class="vfxtip" id="vfxTip"></div></div>
      <div class="vfxrow">
        <label class="vfxsw"><input type="checkbox" id="vfxLevel"><span>Even out volume</span></label>
        <label class="vfxsw"><input type="checkbox" id="vfxGate"><span>Quieten pauses</span></label>
      </div>
      <div class="vfxrow vfxplay">
        <button type="button" class="vfxpp" id="vfxPlay" aria-label="Play">▶</button>
        <div class="vfxab" role="group" aria-label="Compare"><button type="button" data-ab="0">Before</button><button type="button" data-ab="1" class="on">After</button></div>
        <button type="button" class="vfxreset" id="vfxReset">Flat</button>
      </div>
      <div class="vfxmsg" id="vfxMsg"></div>
      <div class="vfxacts"><button type="button" class="vfxundo" id="vfxUndo" hidden>Restore original</button><button type="button" class="go" id="vfxSave">SAVE TO THIS MEMO</button></div>
      <p class="vfxnote">Your original recording is always kept.</p>
    </div></div>`);
  const $ = (id: string) => document.getElementById(id) as any;
  const box = $('vfx'), cv = $('vfxG') as HTMLCanvasElement, msg = (s: string) => ($('vfxMsg').textContent = s);
  let t: any = null, fx: Fx = { ...FLAT }, saved: Fx = { ...FLAT }, ab: AudioBuffer | null = null, gated: AudioBuffer | null = null;
  let ctx: AudioContext | null = null, c: ReturnType<typeof chain> | null = null, wet: GainNode | null = null, dry: GainNode | null = null;
  let src: AudioBufferSourceNode | null = null, src2: AudioBufferSourceNode | null = null, startedAt = 0, offset = 0, after = true, busy = false, raf = 0;
  const key = (id: string) => 'mp.vfx.' + id;
  const loadFx = (id: string): Fx => { try { return { ...FLAT, ...JSON.parse(localStorage.getItem(key(id)) || 'null') }; } catch { return { ...FLAT }; } };

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext; ctx = new AC() as AudioContext;
    c = chain(ctx, fx); wet = ctx.createGain(); dry = ctx.createGain();
    c.output.connect(wet).connect(ctx.destination); dry.connect(ctx.destination);
    wet.gain.value = after ? 1 : 0; dry.gain.value = after ? 0 : 1;
    return ctx;
  }
  const playing = () => !!src;
  function stopPreview(keepPos = true) {
    if (src) { if (keepPos && ctx) offset = Math.min((ab?.duration || 0), offset + ctx.currentTime - startedAt); try { src.onended = null; src.stop(); } catch {} src.disconnect(); src = null; }
    if (src2) { try { src2.stop(); } catch {} src2.disconnect(); src2 = null; }
    $('vfxPlay').textContent = '▶'; $('vfxPlay').setAttribute('aria-label', 'Play'); cancelAnimationFrame(raf);
  }
  function startPreview() {
    if (!ab) return; const x = ensureCtx(); x.resume();
    o.mainAudio.pause();
    if (offset >= ab.duration - 0.2) offset = 0;
    // After = through the chain (with quieter pauses if on); Before = the untouched original, in step
    const s = x.createBufferSource(); s.buffer = fx.gate && gated ? gated : ab; s.connect(c!.input);
    if (s.buffer !== ab) { const d = x.createBufferSource(); d.buffer = ab; d.connect(dry!); d.start(0, offset); src2 = d; } else s.connect(dry!);
    s.onended = () => { if (src === s) { src = null; offset = 0; stopPreview(false); } };
    s.start(0, offset); startedAt = x.currentTime; src = s;
    $('vfxPlay').textContent = '❚❚'; $('vfxPlay').setAttribute('aria-label', 'Pause');
  }
  // the source buffer changes when "Quieten pauses" turns on or off: restart at the same spot
  function swapSource() { if (playing()) { stopPreview(true); startPreview(); } }

  // ---------- the graph ----------
  const xOf = (f: number) => (Math.log(f / F0) / Math.log(F1 / F0)) * cv.width;
  const fOf = (x: number) => F0 * Math.pow(F1 / F0, x / cv.width);
  const yOf = (db: number) => cv.height / 2 - (db / DB) * (cv.height / 2 - 18);
  const dbOf = (y: number) => Math.round(((cv.height / 2 - y) / (cv.height / 2 - 18)) * DB);
  function draw() {
    const g = cv.getContext('2d'); if (!g) return; const W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.font = '600 18px system-ui'; g.fillStyle = 'rgba(255,255,255,.35)';
    [100, 1000, 10000].forEach(f => { const x = xOf(f); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 4, H - 6); });
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    // the curve: the real response of the filters
    const x0 = ensureCtx(); void x0; const N = 160, fr = new Float32Array(N), mag = new Float32Array(N), ph = new Float32Array(N), tot = new Float32Array(N).fill(1);
    for (let i = 0; i < N; i++) fr[i] = fOf((i / (N - 1)) * W);
    [c!.hp, ...c!.bands].forEach(n => { n.getFrequencyResponse(fr, mag, ph); for (let i = 0; i < N; i++) tot[i] *= mag[i]; });
    g.beginPath();
    for (let i = 0; i < N; i++) { const db = Math.max(-DB - 6, 20 * Math.log10(tot[i] || 1e-6)), x = (i / (N - 1)) * W, y = yOf(db); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = '#25DD5F'; g.lineWidth = 4; g.stroke();
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = 'rgba(37,221,95,.08)'; g.fill();
    // the dots
    dots().forEach(d => { g.beginPath(); g.arc(d.x, d.y, d.k === drag ? 15 : 12, 0, Math.PI * 2); g.fillStyle = d.k === 'cut' ? '#fff' : '#25DD5F'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#18181c'; g.stroke(); });
  }
  const dots = () => [
    { k: 'cut', x: xOf(Math.max(F0, fx.cut || F0)), y: yOf(0) },
    ...BANDS.map(b => ({ k: b.k as string, x: xOf(b.f), y: yOf((fx as any)[b.k]) })),
  ];
  let drag = '';
  const tip = (s: string) => ($('vfxTip').textContent = s);
  const describe = (k: string) => k === 'cut' ? (fx.cut ? `Low cut: below ${fx.cut} Hz removed` : 'Low cut: off (drag right)') : (() => { const b = BANDS.find(b => b.k === k)!; const v = (fx as any)[k]; return `${b.name}: ${v > 0 ? '+' : ''}${v} dB`; })();
  const pt = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height }; };
  cv.addEventListener('pointerdown', e => {
    const p = pt(e); let best = '', bd = 1e9;
    dots().forEach(d => { const dd = Math.hypot(d.x - p.x, (d.y - p.y) * 0.6); if (dd < bd) { bd = dd; best = d.k; } });
    if (bd > 90) return; drag = best; cv.setPointerCapture(e.pointerId); tip(describe(drag)); move(e); e.preventDefault();
  });
  const move = (e: PointerEvent) => {
    if (!drag) return; const p = pt(e);
    if (drag === 'cut') { const f = Math.round(fOf(p.x) / 5) * 5; fx.cut = f < 55 ? 0 : Math.min(CUT_MAX, f); }
    else (fx as any)[drag] = Math.max(-DB, Math.min(DB, dbOf(p.y)));
    changed(); tip(describe(drag));
  };
  cv.addEventListener('pointermove', move);
  const up = () => { if (!drag) return; drag = ''; draw(); setTimeout(() => { if (!drag) tip('Drag the dots. White = low cut.'); }, 1800); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function changed() {
    c?.set(fx); draw();
    $('vfxLevel').checked = fx.level; $('vfxGate').checked = fx.gate;
    $('vfxOpt').classList.toggle('on', same(fx, OPTIMISE));
    $('vfxSave').disabled = busy || !ab || same(fx, saved);
  }
  function setAB(v: boolean) {
    after = v; document.querySelectorAll('#vfx .vfxab button').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.ab === (v ? '1' : '0')));
    if (wet && dry && ctx) { const now = ctx.currentTime; wet.gain.setTargetAtTime(v ? 1 : 0, now, 0.015); dry.gain.setTargetAtTime(v ? 0 : 1, now, 0.015); }
  }

  $('vfxOpt').onclick = () => { fx = { ...OPTIMISE }; if (!gated && ab && ctx) gated = quietenPauses(ab, ctx); swapSource(); setAB(true); changed(); if (!playing() && ab) startPreview(); tip('Optimised: low cut, less boom, more clarity, even volume.'); };
  $('vfxReset').onclick = () => { fx = { ...FLAT }; swapSource(); changed(); tip('Flat: no changes.'); };
  $('vfxLevel').onchange = () => { fx.level = $('vfxLevel').checked; changed(); };
  $('vfxGate').onchange = () => { fx.gate = $('vfxGate').checked; if (fx.gate && !gated && ab && ctx) gated = quietenPauses(ab, ctx); swapSource(); changed(); };
  document.querySelectorAll('#vfx .vfxab button').forEach(b => ((b as HTMLElement).onclick = () => { setAB((b as HTMLElement).dataset.ab === '1'); if (!playing()) startPreview(); }));
  $('vfxPlay').onclick = () => (playing() ? stopPreview(true) : startPreview());
  $('vfxX').onclick = () => close();

  $('vfxSave').onclick = async () => {
    if (!ab || !t || busy) return; const memo = t; busy = true; stopPreview(true); changed();
    try {
      await o.save(memo, ab, { ...fx }, (x, s) => msg(`${s} ${Math.round(x * 100)}%`));
      saved = { ...fx }; localStorage.setItem(key(memo.id), JSON.stringify(fx));
      if (isFlat(fx)) localStorage.removeItem(key(memo.id));
      msg('Saved ✓ The memo now plays with this sound.'); $('vfxUndo').hidden = isFlat(fx);
      o.toast(`"${memo.title}" saved with the new voice sound ✓`);
    } catch (e: any) { msg('Could not save: ' + (e?.message || e)); }
    busy = false; changed();
  };
  $('vfxUndo').onclick = async () => {
    if (!t || busy) return; const memo = t; busy = true; stopPreview(true); msg('Restoring the original…');
    try { await o.restore(memo); localStorage.removeItem(key(memo.id)); saved = { ...FLAT }; fx = { ...FLAT }; $('vfxUndo').hidden = true; msg('Original restored ✓'); }
    catch (e: any) { msg('Could not restore: ' + (e?.message || e)); }
    busy = false; changed();
  };

  async function open() {
    const m = o.current(); if (!m || !o.canUse(m)) return;
    if (t !== m) { stopPreview(false); offset = 0; ab = null; gated = null; }
    t = m; saved = loadFx(m.id); fx = { ...saved }; box.hidden = false; document.body.classList.add('vfxopen');
    offset = o.mainAudio.currentTime || offset; setAB(true); tip('Drag the dots. White = low cut.'); changed();
    $('vfxUndo').hidden = true; o.hasOriginal(m).then(h => { if (t === m) $('vfxUndo').hidden = !h; }).catch(() => {});
    if (ab) return;
    msg('Loading the original recording…'); $('vfxOpt').disabled = true;
    try {
      const blob = await o.source(m); const x = ensureCtx();
      const buf = await x.decodeAudioData(await blob.arrayBuffer());
      if (t !== m) return; ab = buf; if (fx.gate) gated = quietenPauses(ab, x);
      msg(isFlat(saved) ? 'Tap Optimise voice, or drag the dots. Press ▶ to listen.' : 'These are the settings it was saved with.');
    } catch (e: any) { msg('Could not load the audio: ' + (e?.message || e)); }
    $('vfxOpt').disabled = false; changed();
  }
  function close() { stopPreview(true); box.hidden = true; document.body.classList.remove('vfxopen'); }
  return { open, close, isOpen: () => !box.hidden, forget: () => { if (!box.hidden) close(); t = null; ab = null; gated = null; } };
}
