// Voice: a small vocal production suite for your own memos (Kheron, 30 Dec).
// "An EQ where I can remove the bottom end and top end, with a graph and the line through the middle, like Logic."
// It opens over the captions on the main page:
// - ✨ Optimise voice: one tap sets a voice preset. Other presets: Remove rumble, Warm, Bright & clear, Broadcast, Flat.
// - The EQ graph (like Logic's Channel EQ): a 0 dB line through the middle; a low cut (white dot, left) and a high cut
//   (white dot, right) that slide sideways; four bands (Low, Low mid, High mid, High) that drag sideways (pitch) and
//   up or down (level). Scroll on a band, or use Wider / Narrower, to change its width (Q).
//   Double tap a dot to reset it. While it plays, the live sound is drawn faintly behind the line.
// - Light reverb and Light echo: each on or off, kept very subtle (a soft small room; one low, quick repeat).
// - Even out volume (a gentle leveller) and Quieten pauses (only the room noise in long gaps gets a little quieter;
//   the pauses themselves stay, so affirmations keep their natural flow).
// - ▶ with Before / After, then Save: a new MP3 for the memo; the original is kept, and "Restore original" goes back.
// Everything runs on this device (Web Audio): no credits, works offline once the memo is loaded.
// Feature switch: voice_fx (on for staging and previews, off on the live site).

export type Band = { f: number; g: number; q: number };
export type Fx = { hp: number; lp: number; b: Band[]; level: boolean; gate: boolean; rev?: boolean; echo?: boolean; out?: number }; // out = overall gain in dB
const BDEF = [
  { name: 'Low', type: 'lowshelf', f: 120, q: 0.7 },
  { name: 'Low mid', type: 'peaking', f: 400, q: 1 },
  { name: 'High mid', type: 'peaking', f: 3000, q: 1 },
  { name: 'High', type: 'highshelf', f: 10000, q: 0.7 },
] as const;
const mk = (hp: number, lp: number, g: number[], level: boolean, gate: boolean, f?: number[]): Fx =>
  ({ hp, lp, b: BDEF.map((d, i) => ({ f: f?.[i] ?? d.f, g: g[i], q: d.q })), level, gate, rev: false, echo: false });
export const FLAT = mk(0, 0, [0, 0, 0, 0], false, false);
export const PRESETS: { k: string; name: string; fx: Fx; tip: string }[] = [
  { k: 'opt', name: '✨ Optimise voice', fx: mk(90, 15000, [-3, -3, 3, 2], true, true, [120, 350, 3000, 10000]), tip: 'Low cut, less boom and boxiness, more clarity and air, even volume.' },
  { k: 'rumble', name: 'Remove rumble', fx: mk(100, 0, [0, 0, 0, 0], false, false), tip: 'Cuts the bottom end below 100 Hz. Nothing else changes.' },
  { k: 'warm', name: 'Warm', fx: mk(70, 12000, [2, -2, 1, -2], true, false, [150, 450, 2500, 9000]), tip: 'Fuller and softer: a little more body, a gentler top.' },
  { k: 'bright', name: 'Bright & clear', fx: mk(110, 0, [-4, -3, 4, 4], true, false, [140, 350, 3500, 11000]), tip: 'Lighter low end, more presence and sparkle.' },
  { k: 'broadcast', name: 'Broadcast', fx: mk(80, 16000, [2, -4, 3, 3], true, true, [110, 300, 4000, 12000]), tip: 'Close, rich radio sound with even volume.' },
];
export const OPTIMISE = PRESETS[0].fx;
const isClear = (x: Fx) => x.hp === OPTIMISE.hp && x.lp === OPTIMISE.lp && JSON.stringify(x.b) === JSON.stringify(OPTIMISE.b);
const F0 = 20, F1 = 20000, DB = 15, HP_MAX = 500, LP_MIN = 3000;
const clone = (x: Fx): Fx => ({ ...norm(x), b: x.b.map(b => ({ ...b })) });
const norm = (x: Fx) => ({ ...x, rev: !!x.rev, echo: !!x.echo, out: x.out || 0 });
const same = (a: Fx, b: Fx) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
export const TAIL = 1.6; // seconds added at the end when reverb or echo is on, so they ring out
const isFlat = (x: Fx) => same(x, FLAT);
const fmtF = (f: number) => (f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 0 : 1) + ' kHz' : Math.round(f) + ' Hz');

// the processing chain, the same for listening and for saving
function chain(ctx: BaseAudioContext, fx: Fx) {
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.Q.value = 0.707;
  const hp2 = ctx.createBiquadFilter(); hp2.type = 'highpass'; hp2.Q.value = 0.707; // two in a row: a steeper 24 dB/oct cut
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.707;
  const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.Q.value = 0.707;
  const bands = BDEF.map(d => { const n = ctx.createBiquadFilter(); n.type = d.type as BiquadFilterType; return n; });
  const comp = ctx.createDynamicsCompressor(), make = ctx.createGain();
  const seq: AudioNode[] = [hp, hp2, lp, lp2, ...bands, comp, make];
  seq.reduce((a, b) => (a.connect(b), b));
  // very light reverb: a short, soft room (made here, no files), blended in quietly
  const out = ctx.createGain(); make.connect(out);
  const conv = ctx.createConvolver(), revG = ctx.createGain(), revLp = ctx.createBiquadFilter(); revLp.type = 'lowpass'; revLp.frequency.value = 6000;
  conv.buffer = room(ctx, 1.3); make.connect(revLp).connect(conv).connect(revG).connect(out);
  // very light, low echo: one soft repeat after 0.28 s that fades quickly, with its top end rolled off
  const dl = ctx.createDelay(1), fb = ctx.createGain(), echoLp = ctx.createBiquadFilter(), echoG = ctx.createGain();
  dl.delayTime.value = 0.28; fb.gain.value = 0.22; echoLp.type = 'lowpass'; echoLp.frequency.value = 2500;
  make.connect(dl); dl.connect(echoLp).connect(fb).connect(dl); echoLp.connect(echoG).connect(out);
  const set = (x: Fx) => {
    hp.frequency.value = hp2.frequency.value = x.hp || 5;
    lp.frequency.value = lp2.frequency.value = x.lp || Math.min(22000, ctx.sampleRate / 2 - 100);
    x.b.forEach((b, i) => { bands[i].frequency.value = b.f; bands[i].gain.value = b.g; bands[i].Q.value = b.q; });
    comp.threshold.value = x.level ? -24 : 0; comp.ratio.value = x.level ? 2.5 : 1; comp.knee.value = 12;
    comp.attack.value = 0.008; comp.release.value = 0.25; make.gain.value = (x.level ? 1.6 : 1) * Math.pow(10, (x.out || 0) / 20);
    revG.gain.value = x.rev ? 0.22 : 0; echoG.gain.value = x.echo ? 0.14 : 0;
  };
  set(fx);
  return { input: hp as AudioNode, output: out as AudioNode, filters: [hp, hp2, lp, lp2, ...bands], set };
}

// a small soft room: decaying stereo noise, darker as it fades
function room(ctx: BaseAudioContext, secs: number) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), b = ctx.createBuffer(2, n, sr);
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, a = 0.35 + 0.6 * t; lp = lp * a + (Math.random() * 2 - 1) * (1 - a); d[i] = lp * Math.pow(1 - t, 3) * (i < sr * 0.01 ? i / (sr * 0.01) : 1); } }
  return b;
}

// "Quieten pauses": only room noise and hiss in the gaps gets quieter (up to 6 dB, faded slowly), and only after
// 0.4 s of quiet, so breaths, word endings and the natural pauses of an affirmation stay as they are. Nothing is cut.
export function quietenPauses(ab: AudioBuffer, ctx: BaseAudioContext): AudioBuffer {
  const sr = ab.sampleRate, n = ab.length, chs = [...Array(ab.numberOfChannels)].map((_, k) => ab.getChannelData(k));
  const win = Math.max(1, Math.floor(sr * 0.01)), W = Math.ceil(n / win), rms = new Float32Array(W);
  for (let w = 0; w < W; w++) { let s = 0; const a = w * win, b = Math.min(n, a + win); for (let i = a; i < b; i++) { let v = 0; for (const c of chs) v += c[i]; v /= chs.length; s += v * v; } rms[w] = Math.sqrt(s / (b - a)); }
  const sorted = Array.from(rms).filter(v => v > 1e-5).sort((a, b) => a - b);
  if (sorted.length < 50) return ab;
  const floor = sorted[Math.floor(sorted.length * 0.1)], thr = Math.max(floor * 2.5, 0.003), lo = 0.5;
  const g = new Float32Array(W); let cur = 1, quiet = 0;
  for (let w = 0; w < W; w++) {
    quiet = rms[w] < thr ? quiet + 1 : 0;
    const target = quiet > 40 ? lo : 1; // 40 x 10 ms = 0.4 s of quiet first
    cur += (target - cur) * (target > cur ? 0.5 : 0.03); g[w] = cur;
  }
  const out = ctx.createBuffer(ab.numberOfChannels, n, sr);
  chs.forEach((c, k) => { const o = out.getChannelData(k); for (let i = 0; i < n; i++) { const p = i / win, w = Math.min(W - 1, Math.floor(p)), w2 = Math.min(W - 1, w + 1), f = p - w; o[i] = c[i] * (g[w] + (g[w2] - g[w]) * f); } });
  return out;
}

// render the whole memo through the chain (for saving)
export async function renderFx(ab: AudioBuffer, fx: Fx, sr: number): Promise<AudioBuffer> {
  const O = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const off: OfflineAudioContext = new O(1, Math.ceil((ab.duration + (fx.rev || fx.echo ? TAIL : 0)) * sr), sr);
  const src = off.createBufferSource(); src.buffer = fx.gate ? quietenPauses(ab, off) : ab;
  const c = chain(off, fx); src.connect(c.input); c.output.connect(off.destination); src.start();
  return off.startRendering();
}

type Opts = {
  host: HTMLElement;                                    // where the panel sits (the captions area)
  current: () => any;                                   // the memo on screen
  canUse: (t: any) => boolean;                          // own memo, signed in, switch on
  source: (t: any) => Promise<Blob>;                    // the audio to start from
  hasOriginal: (t: any) => Promise<boolean>;            // a kept original exists (the memo plays a cleaned copy)
  save: (t: any, ab: AudioBuffer, fx: Fx, onP: (x: number, msg: string) => void) => Promise<void>;
  restore: (t: any) => Promise<void>;
  mainAudio: HTMLAudioElement;
  toast: (s: string, warn?: boolean) => void;
  blockSave?: () => string | null;                      // a reason not to save now (e.g. unsaved Edit memo changes)
  afterSave?: (t: any, inline: boolean) => void;        // after Save or Restore (Edit memo reloads its wave)
};

export function initVoiceFx(o: Opts) {
  o.host.insertAdjacentHTML('beforeend', `<div class="vfx" id="vfx" hidden role="dialog" aria-labelledby="vfxH">
    <div class="vfxin">
      <div class="vfxtop"><h3 id="vfxH">Voice</h3><button type="button" class="vfxx" id="vfxX" aria-label="Close">✕</button></div>
      <label class="vfxbig"><span class="vfxic">〰︎</span><span>Make voice clearer</span><input type="checkbox" id="vfxClear"></label>
      <label class="vfxbig"><span class="vfxic">▤</span><span>Make volume consistent</span><input type="checkbox" id="vfxLevel"></label>
      <div class="vfxeq">
        <div class="vfxgraph"><canvas id="vfxG" width="760" height="300" aria-label="EQ graph: drag the dots"></canvas>
          <button type="button" class="vfxan on" id="vfxAn" title="Show the sound behind the line">Analyser</button></div>
        <div class="vfxgain"><span>Gain</span><input type="range" id="vfxOut" min="-12" max="12" step="0.5" value="0" aria-label="Overall gain" orient="vertical"><b id="vfxOutV">0.0 dB</b></div>
      </div>
      <div class="vfxread" id="vfxRead"></div>
      <div class="vfxband" id="vfxBand">
        <span class="vfxbn" id="vfxBn"></span>
        <span class="vfxbv" id="vfxBv"></span>
        <span class="vfxq" id="vfxQ" hidden><button type="button" id="vfxQm">Wider</button><button type="button" id="vfxQp">Narrower</button></span>
      </div>
      <div class="vfxrow">
        <label class="vfxsw"><input type="checkbox" id="vfxGate"><span>Quieten pauses</span></label>
        <label class="vfxsw"><input type="checkbox" id="vfxRev"><span>Light reverb</span></label>
        <label class="vfxsw"><input type="checkbox" id="vfxEcho"><span>Light echo</span></label>
      </div>
      <div class="vfxpre" id="vfxPre" role="group" aria-label="Presets">${PRESETS.map(p => `<button type="button" data-p="${p.k}">${p.name}</button>`).join('')}<button type="button" data-p="flat">Flat</button></div>
      <div class="vfxrow vfxplay">
        <button type="button" class="vfxpp" id="vfxPlay" aria-label="Play">▶</button>
        <div class="vfxab" role="group" aria-label="Compare"><button type="button" data-ab="0">Before</button><button type="button" data-ab="1" class="on">After</button></div>
        <span class="vfxpos" id="vfxPos"></span>
      </div>
      <div class="vfxmsg" id="vfxMsg"></div>
      <div class="vfxacts"><button type="button" class="vfxundo" id="vfxUndo" hidden>Restore original</button><button type="button" class="go" id="vfxSave">SAVE TO THIS MEMO</button></div>
      <p class="vfxnote">Your original recording is always kept.</p>
    </div></div>`);
  const $ = (id: string) => document.getElementById(id) as any;
  const box = $('vfx'), cv = $('vfxG') as HTMLCanvasElement, msg = (s: string) => ($('vfxMsg').textContent = s);
  let t: any = null, fx: Fx = clone(FLAT), saved: Fx = clone(FLAT), ab: AudioBuffer | null = null, gated: AudioBuffer | null = null;
  let ctx: AudioContext | null = null, c: ReturnType<typeof chain> | null = null, wet: GainNode | null = null, dry: GainNode | null = null, an: AnalyserNode | null = null;
  let src: AudioBufferSourceNode | null = null, src2: AudioBufferSourceNode | null = null, startedAt = 0, offset = 0, after = true, busy = false, raf = 0;
  let sel = '', drag = '', showAn = localStorage.getItem('mp.vfxAn') !== '0';
  const key = (id: string) => 'mp.vfx2.' + id;
  const loadFx = (id: string): Fx => { try { const v = JSON.parse(localStorage.getItem(key(id)) || 'null'); return v && Array.isArray(v.b) && v.b.length === 4 ? v : clone(FLAT); } catch { return clone(FLAT); } };

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext; ctx = new AC() as AudioContext;
    c = chain(ctx, fx); wet = ctx.createGain(); dry = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0.82;
    const out = ctx.createGain(); c.output.connect(wet).connect(out); dry.connect(out); out.connect(an); out.connect(ctx.destination);
    wet.gain.value = after ? 1 : 0; dry.gain.value = after ? 0 : 1;
    return ctx;
  }
  const playing = () => !!src;
  const pos = () => (src && ctx ? Math.min(ab?.duration || 0, offset + ctx.currentTime - startedAt) : offset);
  const fmtT = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function stopPreview(keepPos = true) {
    if (src) { if (keepPos) offset = pos(); try { src.onended = null; src.stop(); } catch {} src.disconnect(); src = null; }
    if (src2) { try { src2.stop(); } catch {} src2.disconnect(); src2 = null; }
    $('vfxPlay').textContent = '▶'; $('vfxPlay').setAttribute('aria-label', 'Play'); cancelAnimationFrame(raf); draw();
  }
  function startPreview() {
    if (!ab) return; const x = ensureCtx(); x.resume();
    o.mainAudio.pause();
    if (offset >= ab.duration - 0.2) offset = 0;
    // After = through the chain (with quieter pauses if on); Before = the untouched recording, in step
    const s = x.createBufferSource(); s.buffer = fx.gate && gated ? gated : ab; s.connect(c!.input);
    if (s.buffer !== ab) { const d = x.createBufferSource(); d.buffer = ab; d.connect(dry!); d.start(0, offset); src2 = d; } else s.connect(dry!);
    s.onended = () => { if (src === s) { src = null; offset = 0; stopPreview(false); } };
    s.start(0, offset); startedAt = x.currentTime; src = s;
    $('vfxPlay').textContent = '❚❚'; $('vfxPlay').setAttribute('aria-label', 'Pause');
    const loop = () => { draw(); $('vfxPos').textContent = fmtT(pos()) + ' / ' + fmtT(ab!.duration); raf = requestAnimationFrame(loop); }; loop();
  }
  function swapSource() { if (playing()) { stopPreview(true); startPreview(); } }

  // ---------- the graph ----------
  const xOf = (f: number) => (Math.log(f / F0) / Math.log(F1 / F0)) * cv.width;
  const fOf = (x: number) => F0 * Math.pow(F1 / F0, Math.max(0, Math.min(cv.width, x)) / cv.width);
  const top = 20, bot = 34, mid = () => top + (cv.height - top - bot) / 2;
  const yOf = (db: number) => mid() - (db / DB) * ((cv.height - top - bot) / 2);
  const dbOf = (y: number) => ((mid() - y) / ((cv.height - top - bot) / 2)) * DB;
  const COL = ['#ff8a5c', '#f5c84c', '#4cc9f0', '#b38cff'];
  const dots = () => [
    { k: 'hp', x: xOf(fx.hp || 25), y: yOf(0) },
    { k: 'lp', x: xOf(fx.lp || 19000), y: yOf(0) },
    ...fx.b.map((b, i) => ({ k: 'b' + i, x: xOf(b.f), y: yOf(b.g) })),
  ];
  function draw() {
    const g = cv.getContext('2d'); if (!g) return; const W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    // grid: frequencies, and dB lines, with the 0 dB line through the middle
    g.font = '600 15px system-ui'; g.lineWidth = 1;
    [50, 100, 200, 500, 1000, 2000, 5000, 10000].forEach(f => { const x = xOf(f); g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(x, top); g.lineTo(x, H - bot); g.stroke(); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x - 10, H - 12); });
    [-12, -6, 6, 12].forEach(d => { const y = yOf(d); g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText((d > 0 ? '+' : '') + d, 6, y - 4); });
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, mid()); g.lineTo(W, mid()); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText('0 dB', 6, mid() - 5);
    const x0 = ensureCtx();
    // live spectrum while it plays
    if (playing() && an && showAn) {
      const d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d);
      g.beginPath(); g.moveTo(0, H - bot);
      for (let px = 0; px <= W; px += 3) { const f = fOf(px), i = Math.min(d.length - 1, Math.round(f / (x0.sampleRate / 2) * d.length)); const v = Math.max(0, Math.min(1, (d[i] + 100) / 80)); g.lineTo(px, H - bot - v * (H - top - bot)); }
      g.lineTo(W, H - bot); g.closePath(); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
    }
    // the EQ line: the real response of the filters
    const N = 200, fr = new Float32Array(N), mag = new Float32Array(N), ph = new Float32Array(N), tot = new Float32Array(N).fill(1);
    for (let i = 0; i < N; i++) fr[i] = fOf((i / (N - 1)) * W);
    c!.filters.forEach(n => { n.getFrequencyResponse(fr, mag, ph); for (let i = 0; i < N; i++) tot[i] *= mag[i]; });
    g.beginPath();
    for (let i = 0; i < N; i++) { const db = Math.max(-DB - 4, Math.min(DB + 4, 20 * Math.log10(tot[i] || 1e-6))), x = (i / (N - 1)) * W, y = yOf(db); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = '#25DD5F'; g.lineWidth = 3.5; g.stroke();
    g.lineTo(W, mid()); g.lineTo(0, mid()); g.closePath(); g.fillStyle = 'rgba(37,221,95,.12)'; g.fill();
    // the dots
    dots().forEach(d => {
      const i = d.k[0] === 'b' ? +d.k[1] : -1, on = d.k === sel || d.k === drag;
      g.beginPath(); g.arc(d.x, d.y, on ? 14 : 11, 0, Math.PI * 2); g.fillStyle = i < 0 ? '#fff' : COL[i]; g.fill();
      g.lineWidth = on ? 4 : 3; g.strokeStyle = on ? '#fff' : '#15151a'; g.stroke();
    });
  }
  const nameOf = (k: string) => k === 'hp' ? 'Low cut' : k === 'lp' ? 'High cut' : BDEF[+k[1]].name;
  function showSel() {
    if (!sel) { $('vfxBn').textContent = 'Drag a dot'; $('vfxBv').textContent = 'White dots cut the bottom end and the top end'; $('vfxQ').hidden = true; return; }
    $('vfxBn').textContent = nameOf(sel);
    if (sel === 'hp') $('vfxBv').textContent = fx.hp ? 'removes below ' + fmtF(fx.hp) : 'off · drag right';
    else if (sel === 'lp') $('vfxBv').textContent = fx.lp ? 'removes above ' + fmtF(fx.lp) : 'off · drag left';
    else { const b = fx.b[+sel[1]]; $('vfxBv').textContent = `${fmtF(b.f)} · ${b.g > 0 ? '+' : ''}${b.g.toFixed(1)} dB · Q ${b.q.toFixed(1)}`; }
    $('vfxQ').hidden = sel[0] !== 'b';
  }
  const pt = (e: PointerEvent | WheelEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height }; };
  const nearest = (p: { x: number; y: number }, max = 70) => { let best = '', bd = 1e9; dots().forEach(d => { const dd = Math.hypot(d.x - p.x, d.y - p.y); if (dd < bd) { bd = dd; best = d.k; } }); return bd <= max ? best : ''; };
  let lastTap = 0, lastKey = '';
  cv.addEventListener('pointerdown', e => {
    const k = nearest(pt(e)); if (!k) return;
    // double tap a dot: back to where it started
    if (k === lastKey && Date.now() - lastTap < 350) { resetDot(k); lastTap = 0; return; }
    lastTap = Date.now(); lastKey = k;
    drag = sel = k; cv.setPointerCapture(e.pointerId); e.preventDefault(); showSel(); draw();
  });
  const move = (e: PointerEvent) => {
    if (!drag) return; const p = pt(e), f = fOf(p.x);
    if (drag === 'hp') fx.hp = f < 28 ? 0 : Math.round(Math.min(HP_MAX, f));
    else if (drag === 'lp') fx.lp = f > 18500 ? 0 : Math.round(Math.max(LP_MIN, f) / 100) * 100;
    else { const b = fx.b[+drag[1]]; b.f = Math.round(Math.max(30, Math.min(18000, f))); b.g = Math.round(Math.max(-DB, Math.min(DB, dbOf(p.y))) * 2) / 2; }
    changed();
  };
  cv.addEventListener('pointermove', move);
  const up = () => { drag = ''; draw(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { const k = sel[0] === 'b' ? sel : nearest(pt(e), 90); if (!k || k[0] !== 'b') return; e.preventDefault(); sel = k; setQ(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  function setQ(m: number) { if (sel[0] !== 'b') return; const b = fx.b[+sel[1]]; b.q = Math.round(Math.max(0.3, Math.min(8, b.q * m)) * 10) / 10; changed(); }
  function resetDot(k: string) { if (k === 'hp') fx.hp = 0; else if (k === 'lp') fx.lp = 0; else { const i = +k[1]; fx.b[i] = { f: BDEF[i].f, g: 0, q: BDEF[i].q }; } sel = k; changed(); }
  $('vfxQm').onclick = () => setQ(1 / 1.3); $('vfxQp').onclick = () => setQ(1.3);

  function readouts() {
    const col = (k: string, c: string, a: string, b: string, q: string) => `<button type="button" data-k="${k}" class="${k === sel ? 'on' : ''}" style="--c:${c}"><b>${a}</b><span>${b}</span><i>${q}</i></button>`;
    const off = 'rgba(255,255,255,.45)';
    $('vfxRead').innerHTML =
      col('hp', fx.hp ? '#fff' : off, fx.hp ? fmtF(fx.hp) : 'Off', '24 dB/oct', 'Low cut') +
      fx.b.map((b, i) => col('b' + i, COL[i], fmtF(b.f), (b.g > 0 ? '+' : '') + b.g.toFixed(1) + ' dB', 'Q ' + b.q.toFixed(2))).join('') +
      col('lp', fx.lp ? '#fff' : off, fx.lp ? fmtF(fx.lp) : 'Off', '24 dB/oct', 'High cut');
    $('vfxRead').querySelectorAll('button').forEach((x: any) => (x.onclick = () => { sel = x.dataset.k; changed(); }));
  }
  function changed() {
    readouts(); $('vfxOut').value = String(fx.out || 0); $('vfxOutV').textContent = ((fx.out || 0) > 0 ? '+' : '') + (fx.out || 0).toFixed(1) + ' dB';
    $('vfxClear').checked = isClear(fx);
    c?.set(fx); if (!playing()) draw(); showSel();
    $('vfxLevel').checked = fx.level; $('vfxGate').checked = fx.gate; $('vfxRev').checked = !!fx.rev; $('vfxEcho').checked = !!fx.echo;
    document.querySelectorAll('#vfxPre button').forEach(b => { const k = (b as HTMLElement).dataset.p; const p = k === 'flat' ? FLAT : PRESETS.find(x => x.k === k)?.fx; b.classList.toggle('on', !!p && same(fx, p)); });
    $('vfxSave').disabled = busy || !ab || same(fx, saved);
  }
  function setAB(v: boolean) {
    after = v; document.querySelectorAll('#vfx .vfxab button').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.ab === (v ? '1' : '0')));
    if (wet && dry && ctx) { const now = ctx.currentTime; wet.gain.setTargetAtTime(v ? 1 : 0, now, 0.015); dry.gain.setTargetAtTime(v ? 0 : 1, now, 0.015); }
  }
  const needGate = () => { if (fx.gate && !gated && ab && ctx) gated = quietenPauses(ab, ctx); };
  document.querySelectorAll('#vfxPre button').forEach(b => ((b as HTMLElement).onclick = () => {
    const k = (b as HTMLElement).dataset.p, p = PRESETS.find(x => x.k === k);
    const keep = { rev: fx.rev, echo: fx.echo }; fx = clone(p ? p.fx : FLAT); if (p) Object.assign(fx, keep); needGate(); swapSource(); setAB(true); sel = ''; changed();
    msg(p ? p.tip : 'Flat: no changes.'); if (p && !playing() && ab) startPreview();
  }));
  $('vfxLevel').onchange = () => { fx.level = $('vfxLevel').checked; changed(); };
  // Make voice clearer: on = the clarity EQ (low cut, less boom and boxiness, more presence and air); off = flat EQ
  $('vfxClear').onchange = () => {
    const src = $('vfxClear').checked ? OPTIMISE : FLAT; fx.hp = src.hp; fx.lp = src.lp; fx.b = src.b.map(b => ({ ...b })); sel = '';
    changed(); if ($('vfxClear').checked) { msg('Clearer: low cut, less boom and boxiness, more presence and air.'); if (!playing() && ab) startPreview(); }
  };
  $('vfxOut').oninput = () => { fx.out = +$('vfxOut').value; changed(); };
  $('vfxOut').ondblclick = () => { fx.out = 0; changed(); };
  $('vfxAn').onclick = () => { showAn = !showAn; localStorage.setItem('mp.vfxAn', showAn ? '1' : '0'); $('vfxAn').classList.toggle('on', showAn); draw(); };
  $('vfxAn').classList.toggle('on', showAn);
  $('vfxRev').onchange = () => { fx.rev = $('vfxRev').checked; changed(); };
  $('vfxEcho').onchange = () => { fx.echo = $('vfxEcho').checked; changed(); };
  $('vfxGate').onchange = () => { fx.gate = $('vfxGate').checked; needGate(); swapSource(); changed(); };
  document.querySelectorAll('#vfx .vfxab button').forEach(b => ((b as HTMLElement).onclick = () => { setAB((b as HTMLElement).dataset.ab === '1'); if (!playing()) startPreview(); }));
  $('vfxPlay').onclick = () => (playing() ? stopPreview(true) : startPreview());
  $('vfxX').onclick = () => close();

  $('vfxSave').onclick = async () => {
    if (!ab || !t || busy) return; const why = o.blockSave?.(); if (why) { msg(why); return; }
    const memo = t; busy = true; stopPreview(true); changed();
    try {
      await o.save(memo, ab, clone(fx), (x, s) => msg(`${s} ${Math.round(x * 100)}%`));
      saved = clone(fx); if (isFlat(fx)) localStorage.removeItem(key(memo.id)); else localStorage.setItem(key(memo.id), JSON.stringify(fx));
      msg('Saved ✓ The memo now plays with this sound.'); $('vfxUndo').hidden = false;
      o.toast(`"${memo.title}" saved with the new voice sound ✓`); o.afterSave?.(memo, inline());
    } catch (e: any) { msg('Could not save: ' + (e?.message || e)); }
    busy = false; changed();
  };
  $('vfxUndo').onclick = async () => {
    if (!t || busy) return; const memo = t; busy = true; stopPreview(true); msg('Restoring the original…');
    try { await o.restore(memo); localStorage.removeItem(key(memo.id)); saved = clone(FLAT); fx = clone(FLAT); $('vfxUndo').hidden = true; ab = null; gated = null; await load(memo); msg('Original restored ✓'); o.afterSave?.(memo, inline()); }
    catch (e: any) { msg('Could not restore: ' + (e?.message || e)); }
    busy = false; changed();
  };

  async function load(m: any) {
    $('vfxPre').classList.add('wait');
    try {
      const blob = await o.source(m); const x = ensureCtx();
      const buf = await x.decodeAudioData(await blob.arrayBuffer());
      if (t !== m) return; ab = buf; needGate(); $('vfxPos').textContent = fmtT(offset) + ' / ' + fmtT(ab.duration);
    } finally { $('vfxPre').classList.remove('wait'); }
  }
  // the panel sits over the captions, or inside another sheet (Edit memo) when one is given
  const inline = () => box.classList.contains('inline');
  function mount(where?: HTMLElement) { const to = where || o.host; if (box.parentElement !== to) to.appendChild(box); box.classList.toggle('inline', !!where); }
  async function open(where?: HTMLElement) {
    const m = o.current(); if (!m || !o.canUse(m)) return;
    mount(where);
    if (t !== m) { stopPreview(false); offset = 0; ab = null; gated = null; }
    t = m; saved = loadFx(m.id); fx = clone(saved); sel = ''; box.hidden = false; document.body.classList.add('vfxopen');
    offset = o.mainAudio.currentTime || offset; setAB(true); changed();
    $('vfxUndo').hidden = true; o.hasOriginal(m).then(h => { if (t === m) $('vfxUndo').hidden = !h; }).catch(() => {});
    if (ab) return;
    msg('Loading the recording…');
    try { await load(m); msg(isFlat(saved) ? 'Tap ✨ Optimise voice, or drag the dots. Press ▶ to listen.' : 'These are the settings it was saved with.'); }
    catch (e: any) { msg('Could not load the audio: ' + (e?.message || e)); }
    changed();
  }
  function close() { stopPreview(true); box.hidden = true; document.body.classList.remove('vfxopen'); mount(); }
  // after the memo's file changed elsewhere (an Edit memo save): load it again next time
  const reload = () => { stopPreview(false); ab = null; gated = null; if (!box.hidden && t) load(t).then(changed).catch(() => {}); };
  return { open, close, reload, isOpen: () => !box.hidden, isInline: inline, forget: () => { if (!box.hidden) close(); t = null; ab = null; gated = null; } };
}
