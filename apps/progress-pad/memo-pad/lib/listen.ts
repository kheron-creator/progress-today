import { hostedUrl } from './hosted';
import { startAnalytics, track } from './analytics';
startAnalytics('listen');
import type { El } from './base';
import { at } from './base';
// Public listen page: anyone with the link can hear a memo the owner made public. No sign-up.
import { supabase, BUCKET, TABLE } from './cloud';
import { displayStarts } from './sync';
import { LOFI_DRAW, LOFI_NAMES } from './lofi';
import { lineRepeater, snapSentenceEnds } from './linerep';
import { affirmMap } from './affirm';
import { MP_BEATS, MP_SOUNDS, SIMPLE_GENRES } from './beats';
const $ = (id: string) => document.getElementById(id) as El;
const pad = n => String(n).padStart(2, '0');
const short = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`; };
const audio = $('lAudio'), q = new URLSearchParams(location.search);
let wasPlaying = null, memo = null, words = [], st = [], chapters = [], peaks = null, shown = -1, lastA = -2, lastCh = -2;

const isEnd = x => /[.!?…]["'”’)]*$/.test(x) && !/^\d+[.)]$/.test(x);
const isNum = x => /^\d+[.)]?$/.test(x);
function sentenceAt(i) {
  const W = words; i = Math.max(0, Math.min(W.length - 1, i)); let j = i, k = i;
  while (j > 0 && !isEnd(W[j - 1].text)) j--;
  while (k < W.length - 1 && !isEnd(W[k].text)) k++;
  while (j < k && isNum(W[j].text)) j++;
  if (k - j < 24) return [j, k];
  let a = j;
  for (let p = j; p <= k; p++) { const n = p - a + 1, gap = p < k ? W[p + 1].start - W[p].end : 9; if (p === k || n >= 16 || (n >= 5 && (gap > 0.45 || /[,;:—–]$/.test(W[p].text)))) { if (i <= p) return [a, p]; a = p + 1; } }
  return [j, k];
}
function activeWord(t) { t += 0.06; let lo = 0, hi = st.length - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (st[m] <= t) { a = m; lo = m + 1; } else hi = m - 1; } return a; }
const chapterAt = t => { let k = -1; chapters.forEach((c, i) => { if (c.t <= t + 0.01) k = i; }); return k; };

async function load() {
  const id = q.get('id'); if (!id) return fail('This link is not complete.');
  const { data, error } = await supabase.from(TABLE).select('id,title,duration_s,peaks,words,chapters,audio_path').eq('id', id).eq('is_public', true).maybeSingle();
  if (error || !data) return fail('This memo is not public any more, or the link is wrong.');
  memo = data; words = Array.isArray(data.words) ? data.words : []; chapters = Array.isArray(data.chapters) && data.chapters.length ? data.chapters : [{ t: 0, title: 'Start' }];
  peaks = Array.isArray(data.peaks) && data.peaks.length ? data.peaks : null;
  st = displayStarts(words, peaks, 20);
  document.title = `${data.title} · MemoPad`; $('lTitle').textContent = data.title; $('lDur').textContent = short(data.duration_s);
  const h = hostedUrl(data); const s: any = h ? { data: { signedUrl: h }, error: null } : await supabase.storage.from(BUCKET).createSignedUrl(data.audio_path, 6 * 3600);
  if (s.error) return fail('The audio could not be loaded. Please try again later.');
  audio.src = s.data.signedUrl;
  shared(data, !!h);
  const t0 = +q.get('t') || 0;
  if (t0) { const go = () => { if (audio.currentTime < t0 - 1) audio.currentTime = t0; }; audio.addEventListener('loadedmetadata', go, { once: true }); audio.addEventListener('canplay', go, { once: true }); audio.addEventListener('play', go, { once: true }); }
  renderChapters(); renderTicks(); if (!words.length) $('lSent').innerHTML = '<span class="lmsg">Press play to listen.</span>';
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: data.title, artist: 'MemoPad · Progress Today', artwork: [{ src: at('/icon-512.png'), sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('play', () => audio.play()); navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => skip(-1)); navigator.mediaSession.setActionHandler('nexttrack', () => skip(1));
  }
  requestAnimationFrame(loop);
}
function fail(msg) { $('lTitle').textContent = 'MemoPad'; $('lSent').innerHTML = `<span class="lmsg">${msg}</span>`; (document.querySelector('.ybar') as El).hidden = true; $('ybig').hidden = true; }
function renderChapters() {
  const L = $('lChaps'); L.innerHTML = ''; if (chapters.length < 2) return; $('lChh').hidden = false;
  chapters.forEach((c, k) => { const b = document.createElement('button'); b.innerHTML = `<span class="n">${k + 1}</span><span class="t"></span><span class="tm">${short(c.t)}</span>`; b.querySelector('.t').textContent = c.title; b.onclick = () => { audio.currentTime = c.t; audio.play().catch(() => {}); scrollTo({ top: 0, behavior: 'smooth' }); poke(); }; L.appendChild(b); });
}
function loop() {
  const t = audio.currentTime || 0, d = audio.duration || memo.duration_s || 1;
  const pc = (t / d * 100).toFixed(2) + '%'; $('lFill').style.width = pc; $('lDot').style.left = pc; $('lNow').textContent = short(t);
  const playing = !audio.paused || !!(audio as any)._gap; if (playing !== wasPlaying) { wasPlaying = playing; $('yt').classList.toggle('playing', playing); $('lPlay').setAttribute('aria-label', playing ? 'Pause' : 'Play'); $('ybig').setAttribute('aria-label', playing ? 'Pause' : 'Play'); if (playing) { yt.classList.add('started'); poke(); } else showCtl(); }
  const k = chapterAt(t); if (k !== lastCh) { lastCh = k; const nm = chapters.length > 1 && k >= 0 ? chapters[k].title : ''; $('lCh').textContent = nm; $('lChn').textContent = nm ? '· ' + nm : ''; $('lChaps').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === k)); }
  if (words.length) {
    const a = Math.max(0, activeWord(t));
    if (a !== lastA) {
      lastA = a; const [j, e] = sentenceAt(a);
      if (j !== shown) { shown = j; const R = $('lSent'); R.innerHTML = ''; const w = document.createElement('div'); w.className = 'in'; for (let i = j; i <= e; i++) { const s = document.createElement('span'); s.className = 'rw'; s.dataset.i = i; s.textContent = words[i].text; w.append(s, ' '); } R.appendChild(w); }
      $('lSent').querySelectorAll('.rw').forEach(s => { const i = +(s as El).dataset.i; s.classList.toggle('past', i < a); s.classList.toggle('now', i === a); });
    }
  }
  drawViz(); drawCap(t); listenTick(playing);
  requestAnimationFrame(loop);
}
function prevCh() { const t = audio.currentTime, k = chapterAt(t); if (k < 0) return; audio.currentTime = (t - chapters[k].t > 3 || k === 0) ? chapters[k].t : chapters[k - 1].t; }
function nextCh() { const n = chapters[chapterAt(audio.currentTime) + 1]; if (n) audio.currentTime = n.t; }
let listened = false;
$('lPlay').onclick = () => {
  if (audio.paused && !listened) { listened = true; const id = q.get('id'); if (id) track('Memo Pad: Listened to Shared Memo', { memo_id: id }); }
  audio.paused ? audio.play().catch(() => {}) : audio.pause();
};
$('lBack').onclick = () => audio.currentTime = Math.max(0, audio.currentTime - 15);
$('lFwd').onclick = () => audio.currentTime = Math.min(audio.duration || 1e9, audio.currentTime + 15);
// one press = next/previous affirmation; two quick presses = next/previous chapter
const sStart = j => Math.max(0, (st[j] ?? words[j].start) - 0.05);
function prevAff() { const t = audio.currentTime, [j] = sentenceAt(Math.max(0, activeWord(t))); const [pj] = t - sStart(j) > 1.5 ? [j] : sentenceAt(Math.max(0, j - 1)); audio.currentTime = sStart(pj); }
function nextAff() { const [, e] = sentenceAt(Math.max(0, activeWord(audio.currentTime))); if (e + 1 < words.length) audio.currentTime = sStart(sentenceAt(e + 1)[0]); }
let skipMem = { at: 0, dir: 0, t: 0 };
function skip(dir) {
  if (!words.length) { dir > 0 ? nextCh() : prevCh(); return; }
  const n = Date.now();
  if (n - skipMem.at < 500 && skipMem.dir === dir) { audio.currentTime = skipMem.t; skipMem.at = 0; dir > 0 ? nextCh() : prevCh(); return; }
  skipMem = { at: n, dir, t: audio.currentTime }; dir > 0 ? nextAff() : prevAff();
}
$('lPrevCh').onclick = () => skip(-1); $('lNextCh').onclick = () => skip(1);
const seekAt = e => { const r = $('lBar').getBoundingClientRect(); audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (audio.duration || memo.duration_s); };
let drag = false;
$('lBar').addEventListener('pointerdown', e => { e.stopPropagation(); drag = true; $('yt').classList.add('drag'); $('lBar').setPointerCapture(e.pointerId); seekAt(e); });
$('lBar').addEventListener('pointermove', e => { if (drag) { seekAt(e); poke(); } });
$('lBar').addEventListener('pointerup', () => { drag = false; $('yt').classList.remove('drag'); });
function renderTicks() { const T = $('lTicks'), d = memo.duration_s || 1; T.innerHTML = ''; if (chapters.length < 2) return; chapters.slice(1).forEach(c => { const i = document.createElement('i'); i.style.left = (c.t / d * 100) + '%'; T.appendChild(i); }); }
addEventListener('keydown', e => {
  if ((e.target as El).closest?.('input,textarea')) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space' || k === 'k') { e.preventDefault(); $('lPlay').click(); }
  else if (k === 'j' || e.key === 'ArrowLeft') $('lBack').click();
  else if (k === 'l' || e.key === 'ArrowRight') $('lFwd').click();
  else if (k === 'f') $('lFull').click();
  else return; poke();
});
load();

// YouTube-style player: controls fade while playing, tap to show, double tap the sides to skip
const yt = $('yt'); let hideT = 0;
function showCtl() { yt.classList.add('ctl'); clearTimeout(hideT); }
function poke() { showCtl(); if (!audio.paused && !drag) hideT = window.setTimeout(() => yt.classList.remove('ctl'), 3000); }
showCtl();
yt.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') poke(); });
yt.addEventListener('mouseleave', () => { if (!audio.paused) { clearTimeout(hideT); yt.classList.remove('ctl'); } });
$('ybig').onclick = e => { e.stopPropagation(); $('lPlay').click(); poke(); };
document.querySelector('.ybar').addEventListener('click', e => { e.stopPropagation(); poke(); });
let tapT = 0, tapAt = 0, tapX = 0;
function flash(id) { const el = $(id); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
yt.addEventListener('click', e => {
  const r = yt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, n = Date.now();
  if (n - tapAt < 320 && Math.abs(x - tapX) < 0.2) { clearTimeout(tapT); tapAt = 0;
    if (x < 0.35) { $('lBack').click(); flash('yl'); } else if (x > 0.65) { $('lFwd').click(); flash('yr'); } else $('lFull').click();
    return; }
  tapAt = n; tapX = x;
  tapT = window.setTimeout(() => { if (matchMedia('(hover:hover)').matches) { $('lPlay').click(); poke(); } else if (yt.classList.contains('ctl') && !audio.paused) { clearTimeout(hideT); yt.classList.remove('ctl'); } else poke(); }, 260);
});

// full screen, light mode, blackout
const fsEl = () => document.fullscreenElement || (document as any).webkitFullscreenElement;
const goFull = el => { try { const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.(); r?.catch?.(() => {}); } catch {} };
const exitFull = () => { if (fsEl()) (document.exitFullscreen || (document as any).webkitExitFullscreen)?.call(document); };
function setFull(on) { document.body.classList.toggle('full', on); $('lFull').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); $('lFull').title = on ? 'Exit full screen (f)' : 'Full screen (f)'; if (on) goFull(document.documentElement); else exitFull(); poke(); }
$('lFull').onclick = () => setFull(!document.body.classList.contains('full'));
document.addEventListener('fullscreenchange', () => { if (!fsEl() && document.body.classList.contains('full') && $('blackout').hidden) setFull(false); });
document.addEventListener('webkitfullscreenchange', () => { if (!fsEl() && document.body.classList.contains('full') && $('blackout').hidden) setFull(false); });
function setLight(on) { document.body.classList.toggle('light', on); $('lLight').setAttribute('aria-label', on ? 'Dark mode' : 'Light mode'); $('lLight').title = on ? 'Dark mode' : 'Light mode'; try { localStorage.setItem('mpl.light', on ? '1' : ''); } catch {} }
$('lLight').onclick = () => setLight(!document.body.classList.contains('light'));
try { setLight(!!localStorage.getItem('mpl.light')); } catch {}
let wake = null, hintT = 0, lastTap = 0;
async function blackout(on) {
  $('blackout').hidden = !on;
  if (on) { hint(); goFull($('blackout')); try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
  else { exitFull(); document.body.classList.remove('full'); try { wake && wake.release(); } catch {} wake = null; }
}
function hint() { $('bHint').classList.add('show'); clearTimeout(hintT); hintT = window.setTimeout(() => $('bHint').classList.remove('show'), 2500); }
$('lBlack').onclick = () => blackout(true);
$('blackout').addEventListener('click', () => { const n = Date.now(); if (n - lastTap < 400) blackout(false); else hint(); lastTap = n; });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('blackout').hidden) blackout(false); else if (document.body.classList.contains('full')) setFull(false); });

// ---------- view styles: Captions, Waves, Bars, Circle, Lofi (the same looks as the app's full screen view) ----------
const BPS = 20, COLS = ['#25DD5F', '#FFB000', '#EB7100', '#E10195'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function lerpCol(cols, f) { f = clamp(f, 0, 1) * (cols.length - 1); const i = Math.min(cols.length - 2, Math.floor(f)), k = f - i, a = hex(cols[i]), b = hex(cols[i + 1]); return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`; }
function rrect(x, px, py, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); x.fill(); }
const LOFI = Object.keys(LOFI_NAMES).filter(k => LOFI_DRAW[k]);
const VIEWS = ['captions', 'wave', 'bars', 'circle', 'lofi'];
const store = (k, v?) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} };
// the person who shared can pick the look the link opens with (?v=wave, ?v=lofi-neon); the listener can still switch
const linkV = (q.get('v') || '').toLowerCase(), [lv, ls] = linkV.split('-');
let view = VIEWS.includes(lv) ? lv : VIEWS.includes(store('mpl.view')) ? store('mpl.view') : 'captions',
  lofiScene = lv === 'lofi' && LOFI.includes(ls) ? ls : LOFI.includes(store('mpl.lofi')) ? store('mpl.lofi') : 'glass', vizEnv = 0;
const cv = $('lViz'), cx2 = cv.getContext('2d');
function scnUi() {
  const r = $('lScn'); r.hidden = view !== 'lofi'; if (r.hidden) return;
  if (!r.childElementCount) { r.innerHTML = LOFI.map(k => `<button type="button" data-k="${k}">${LOFI_NAMES[k]}</button>`).join(''); r.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); poke(); lofiScene = (b as El).dataset.k; store('mpl.lofi', lofiScene); setView('lofi', true); })); }
  r.querySelectorAll('button').forEach(b => b.classList.toggle('on', (b as El).dataset.k === lofiScene));
}
function setView(v, mine = false) {
  view = v; if (mine) store('mpl.view', v); yt.classList.toggle('cap', v === 'captions');
  LOFI.forEach(k => yt.classList.toggle('lofi-' + k, v === 'lofi' && lofiScene === k));
  $('lSw').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  scnUi(); try { cstUi(); } catch {} // the caption code further down isn't ready on the very first call; it runs cstUi itself
  if (v !== 'captions') anSync(true);
}
$('lSw').querySelectorAll('button').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation(); poke();
  if (b.dataset.v === 'lofi' && view === 'lofi') { lofiScene = LOFI[(LOFI.indexOf(lofiScene) + 1) % LOFI.length]; store('mpl.lofi', lofiScene); }
  setView(b.dataset.v, true);
}));
// live sound: a silent twin of the player feeds an analyser, so the audio you hear never goes through Web Audio
let an = null;
function anEnsure() {
  if (an) return an;
  try {
    const el: any = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.playsInline = true; el.setAttribute('playsinline', '');
    const ac = new (window.AudioContext || (window as any).webkitAudioContext)(), src = ac.createMediaElementSource(el), a = ac.createAnalyser(), g = ac.createGain();
    a.fftSize = 512; a.smoothingTimeConstant = 0.72; g.gain.value = 0; src.connect(a); a.connect(g); g.connect(ac.destination);
    an = { el, ac, a, data: new Uint8Array(a.frequencyBinCount), url: '' };
  } catch { an = { dead: true }; }
  return an;
}
function anSync(gesture) {
  const on = view !== 'captions' && view !== 'lofi' && audio.src;
  if (gesture && on) { const A = anEnsure(); if (A.dead) return; if (A.ac.state !== 'running') A.ac.resume().catch(() => {}); if (A.url !== audio.src) { A.url = audio.src; A.el.src = audio.src; } if (!A.started && !A.pending) { A.pending = true; A.el.play().then(() => { A.started = true; A.pending = false; if (audio.paused) A.el.pause(); }).catch(() => { A.pending = false; }); } }
  if (!on || audio.paused || document.hidden) { if (an && an.el && !an.el.paused && !an.pending) an.el.pause(); return; }
  const A = anEnsure(); if (A.dead) return;
  if (A.url !== audio.src) { A.url = audio.src; A.el.src = audio.src; }
  A.el.playbackRate = audio.playbackRate || 1;
  if (A.el.readyState >= 1 && Math.abs(A.el.currentTime - audio.currentTime) > 0.3) A.el.currentTime = audio.currentTime;
  if (A.el.paused && A.started && !A.pending) { A.pending = true; A.el.play().then(() => { A.pending = false; }).catch(() => { A.pending = false; }); }
}
addEventListener('pointerdown', () => anSync(true), true);
addEventListener('keydown', () => anSync(true), true);
setView(view); // after the analyser code above, so a link that opens on Waves or Bars can start it
const BANDS = Array.from({ length: 33 }, (_, k) => Math.round(2 + Math.pow(k / 32, 1.7) * 92));
function liveBands() {
  if (!an || an.dead || !an.el || an.el.paused || an.ac.state !== 'running') return null;
  an.a.getByteFrequencyData(an.data); let s = 0; for (let i = 2; i < 120; i++) s += an.data[i]; if (!s) return null;
  const L: any = []; let tot = 0; for (let k = 0; k < 32; k++) { let m = 0; for (let i = BANDS[k]; i < Math.max(BANDS[k] + 1, BANDS[k + 1]); i++) m = Math.max(m, an.data[i]); const v = Math.pow(m / 255, 1.6) * (1 + k / 40); L.push(v); tot += v; } L.avg = tot / 32; return L;
}
function level(t) { if (!peaks) return 0; const i = Math.floor(t * BPS); let m = 0, n = 0; for (let j = i - 1; j <= i + 1; j++) if (peaks[j] != null) { m += peaks[j]; n++; } return n ? m / n : 0; }
function drawViz() {
  if (view === 'captions' || !memo) return;
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1, W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  anSync(false);
  const x = cx2, t = audio.currentTime || 0, now = performance.now() / 1000, playing = !audio.paused || !!(audio as any)._gap, live: any = view === 'lofi' ? null : liveBands();
  const target = live ? Math.min(1, live.avg * 1.6) : playing ? Math.min(1, level(t) * 1.25) : 0.06 + 0.03 * Math.sin(now * 1.6);
  vizEnv += (target - vizEnv) * (target > vizEnv ? 0.45 : 0.12); const e = vizEnv, M = Math.min(W, H);
  const band = live ? (k => Math.max(0.03, Math.min(1, live[k % 32] * 1.15))) : k => Math.max(0.03, e * (0.5 + 0.5 * Math.sin(k * 0.9 + now * 4.2)) * (1 - k / 32 * 0.55));
  x.clearRect(0, 0, W, H);
  if (view === 'lofi') { x.save(); LOFI_DRAW[lofiScene](x, W, H, M, e, now); x.restore(); return; }
  x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, W, H);
  const small = H < 520 * d, cx = W / 2, cy = H * (small ? 0.36 : 0.42);
  if (view === 'bars') {
    const N = 32, gap = 3 * d, bw = Math.min(18 * d, (W * 0.86 / (N * 2)) - gap), x0 = cx;
    for (let k = 0; k < N; k++) { const h = Math.max(4 * d, band(k) * H * (small ? 0.5 : 0.6)); x.fillStyle = lerpCol(COLS, k / N); rrect(x, x0 + k * (bw + gap) + gap / 2, cy - h / 2, bw, h, bw / 2); rrect(x, x0 - (k + 1) * (bw + gap) + gap / 2, cy - h / 2, bw, h, bw / 2); }
    return;
  }
  if (view === 'circle') {
    const N = 72, r0 = M * (small ? 0.11 : 0.15) + e * M * 0.03;
    x.lineCap = 'round'; x.lineWidth = Math.max(3 * d, (2 * Math.PI * r0 / N) * 0.55);
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2 - Math.PI / 2, kk = k < N / 2 ? k : N - k, len = band(kk % 32) * M * (small ? 0.12 : 0.17) + 3 * d; x.strokeStyle = lerpCol(COLS, kk / (N / 2)); x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len)); x.stroke(); }
    x.fillStyle = '#ffffff10'; x.beginPath(); x.arc(cx, cy, r0 - 6 * d, 0, 7); x.fill(); return;
  }
  // Waves: the memo's own waveform scrolling past a playhead, like the app
  const pps = W / 9, bw = pps / BPS, hh = H * 0.42;
  if (peaks) {
    const i0 = Math.max(0, Math.floor((t - W / 2 / pps) * BPS)), i1 = Math.min(peaks.length, Math.ceil((t + W / 2 / pps) * BPS) + 1);
    for (let i = i0; i < i1; i++) { const px = W / 2 + (i / BPS - t) * pps, v = peaks[i], h = Math.max(2 * d, v * hh), w = Math.max(1.5 * d, bw * 0.42); x.fillStyle = lerpCol(COLS, v * 0.75 + (i / peaks.length) * 0.25); x.globalAlpha = i / BPS <= t ? 1 : 0.4; rrect(x, px - w / 2, cy - h / 2, w, h, w / 2); }
  } else {
    const n = Math.floor(W / (6 * d)); for (let i = 0; i < n; i++) { const v = band(Math.abs(i - n / 2) % 32), h = Math.max(2 * d, v * hh); x.fillStyle = lerpCol(COLS, i / n); rrect(x, i * 6 * d + d, cy - h / 2, 3 * d, h, 1.5 * d); }
  }
  x.globalAlpha = 1; x.fillStyle = '#5AA9FF'; x.fillRect(W / 2 - d, cy - hh * 0.62, 2 * d, hh * 1.24);
}

// ---------- the sharer's settings (Kheron 30 Dec): the pause after each line, the beat under the voice and the speed ----------
// ?g=1|2|4 seconds of pause, ?r=speed, ?b=beat (a MemoPad beat or sound, or the sharer's own beat if it is public) and ?bv=its volume.
// Each one shows as a pill under the title, so the listener can switch it off.
let lw: any[] = [], lok: Uint8Array = new Uint8Array(0);
const each = lineRepeater(audio, () => lw, () => false, j => !!lok[j]);
const bEl: any = new Audio(); bEl.loop = true; bEl.preload = 'auto'; bEl.crossOrigin = 'anonymous'; bEl.playsInline = true; bEl.setAttribute('playsinline', '');
let bVol = 0.35, bOn = false, bCtx = null, bGain = null, gapWant = 0, rateWant = 1;
function bGraph() { // beat volume through Web Audio, because iPhones ignore audio.volume (the voice itself never goes through it)
  if (bGain) return; try { bCtx = new (window.AudioContext || (window as any).webkitAudioContext)(); bGain = bCtx.createGain(); bGain.gain.value = bVol; bCtx.createMediaElementSource(bEl).connect(bGain); bGain.connect(bCtx.destination); } catch { bEl.volume = bVol; }
}
function bPlay() { if (!bOn || !bEl.src) return; bGraph(); if (bCtx && bCtx.state !== 'running') bCtx.resume().catch(() => {}); bEl.play().catch(() => {}); }
audio.addEventListener('play', bPlay);
audio.addEventListener('pause', () => { if (!(audio as any)._gap) bEl.pause(); }); // the beat keeps going through a pause between lines
audio.addEventListener('ended', () => bEl.pause());
function pill(id, on, text) { const b = $(id); b.hidden = false; b.textContent = text; b.setAttribute('aria-pressed', String(on)); $('lMix').hidden = false; }
const GAPS = { 1: 'Short pauses', 2: 'Medium pauses', 4: 'Long pauses' };
async function shared(data, hosted) {
  // where each line ends: the captions, with the ends moved to where the voice stops (as in the app for your own memos)
  lw = words.length && peaks ? snapSentenceEnds(words, peaks, data.duration_s || 0) : words;
  const m = lw.length ? affirmMap(lw) : null; lok = hosted ? (m?.isAff ? m.ok : new Uint8Array(lw.length)) : new Uint8Array(lw.length).fill(1);
  const g = +q.get('g'); if ([1, 2, 4].includes(g) && lw.length) { gapWant = g; each.gap(g); pill('lGapTog', true, GAPS[g]); }
  const r = +q.get('r'); if (r >= 0.5 && r <= 2 && Math.abs(r - 1) > 0.01) { rateWant = r; audio.defaultPlaybackRate = r; audio.playbackRate = r; pill('lRateTog', true, `${+r.toFixed(2)}× speed`); }
  const b = q.get('b') || '', bv = +q.get('bv'); if (bv >= 0 && bv <= 1 && q.get('bv') !== null) bVol = bv;
  let url = '', title = '';
  if (b.startsWith('mp:')) { // MemoPad's own beats and sounds: files on this site
    const u = b.slice(3), x = [...MP_BEATS, ...MP_SOUNDS].find(y => y.url === u)?.name || SIMPLE_GENRES.flatMap(g => g.beats.map((y, i) => ({ n: y.name, u: g.urls[i] }))).find(y => y.u === u)?.n;
    if (x) { url = u; title = x; }
  } else if (/^[0-9a-f-]{36}$/i.test(b)) { // the sharer's own beat, only if they made it public too
    const { data: t } = await supabase.from(TABLE).select('id,title,audio_path').eq('id', b).eq('is_public', true).maybeSingle();
    if (t) { const h = hostedUrl(t); const s: any = h ? { data: { signedUrl: h } } : await supabase.storage.from(BUCKET).createSignedUrl(t.audio_path, 6 * 3600); if (s?.data?.signedUrl) { url = s.data.signedUrl; title = t.title; } }
  }
  if (url) { bEl.src = url; bOn = true; pill('lBeatTog', true, '♪ ' + title); if (!audio.paused) bPlay(); }
}
// Kheron 30 Dec: repeat the memo here too. On if the sharer had Repeat memo on (&rp=1) or you turned it on before (this device).
function setRep(on: boolean, keep = true) { audio.loop = on; $('lRep').setAttribute('aria-pressed', String(on)); if (keep) try { localStorage.setItem('mpl.rep', on ? '1' : '0'); } catch {} }
setRep(q.get('rp') === '1' || store('mpl.rep') === '1', false);
$('lRep').addEventListener('click', () => setRep(!audio.loop));
addEventListener('keydown', e => { if (e.key === 'r' && !(e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]') && !e.metaKey && !e.ctrlKey) setRep(!audio.loop); });
$('lBeatTog').addEventListener('click', () => { bOn = !bOn; $('lBeatTog').setAttribute('aria-pressed', String(bOn)); if (bOn && !audio.paused) bPlay(); else bEl.pause(); });
$('lGapTog').addEventListener('click', () => { const on = $('lGapTog').getAttribute('aria-pressed') !== 'true'; $('lGapTog').setAttribute('aria-pressed', String(on)); each.gap(on ? gapWant : 0); });
$('lRateTog').addEventListener('click', () => { const on = $('lRateTog').getAttribute('aria-pressed') !== 'true'; $('lRateTog').setAttribute('aria-pressed', String(on)); audio.defaultPlaybackRate = audio.playbackRate = on ? rateWant : 1; });

// ---------- Captions view, the same as the main MemoPad (Kheron 30 Dec): Lyric drift, Card and Glow, in colourful variations ----------
const CSTYLES = { drift: 'Lyric drift', card: 'Card', glow: 'Glow' };
const CCOLS = { green: '#25DD5F', pink: '#ff4fb8', orange: '#ff8a1f', gold: '#FFB000', blue: '#5AA9FF', rainbow: 'linear-gradient(135deg,#25DD5F,#FFB000,#E10195)' };
let cst = CSTYLES[q.get('cs')] ? q.get('cs') : CSTYLES[store('mpl.cst')] ? store('mpl.cst') : 'drift', ccol = CCOLS[store('mpl.ccol')] ? store('mpl.ccol') : 'green', capKey = '', capA = -1;
function cstUi() {
  const r = $('lCst'); r.hidden = view !== 'captions';
  const C = $('lCap'); Object.keys(CSTYLES).forEach(k => C.classList.toggle('cs-' + k, k === cst)); Object.keys(CCOLS).forEach(k => C.classList.toggle('cc-' + k, k === ccol)); capKey = '';
  if (r.hidden) return;
  if (!r.childElementCount) {
    r.innerHTML = Object.entries(CSTYLES).map(([k, n]) => `<button type="button" data-cs="${k}">${n}</button>`).join('') + '<span class="sep"></span>' +
      Object.entries(CCOLS).map(([k, c]) => `<button type="button" class="dot" data-cc="${k}" style="background:${c}" aria-label="${k} captions" title="${k[0].toUpperCase() + k.slice(1)}"></button>`).join('');
    r.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); poke(); const x = b as El; if (x.dataset.cs) { cst = x.dataset.cs; store('mpl.cst', cst); } else { ccol = x.dataset.cc; store('mpl.ccol', ccol); } track('Memo Pad: Changed Caption Look', { look: cst + '-' + ccol }); cstUi(); }));
    ['pointerdown', 'pointerup', 'dblclick'].forEach(t => r.addEventListener(t, e => e.stopPropagation()));
  }
  r.querySelectorAll('button').forEach(b => b.classList.toggle('on', (b as El).dataset.cs === cst || (b as El).dataset.cc === ccol));
}
const lineText = (j, e) => words.slice(j, e + 1).map(w => w.text).join(' ');
function capCount(j) { // "Affirmation 5 of 50" in this chapter (Card)
  const t = st[j] ?? words[j].start, k = chapterAt(t), t0 = k >= 0 ? chapters[k].t : 0, t1 = chapters[k + 1] ? chapters[k + 1].t : Infinity;
  let i = 0, n = 0, tot = 0; while (i < words.length && (st[i] ?? words[i].start) < t0 - 0.05) i++;
  while (i < words.length && (st[i] ?? words[i].start) < t1 - 0.05) { const [, e] = sentenceAt(i); tot++; if (i <= j) n = tot; i = e + 1; }
  return tot > 1 ? `Affirmation ${Math.max(1, n)} of ${tot}` : '';
}
function capFit() { // long lines shrink to fit, so they never run under the buttons
  const C = $('lCap'), L = $('lCapLine'), P = $('lCapPv'), N = $('lCapNx'); L.style.fontSize = ''; P.style.display = ''; N.style.display = '';
  const over = () => C.scrollHeight > C.clientHeight + 1;
  if (over()) P.style.display = 'none'; if (over()) N.style.display = 'none';
  let fs = parseFloat(getComputedStyle(L).fontSize), n = 0; while (over() && fs > 14 && n++ < 24) { fs -= 1.5; L.style.fontSize = fs + 'px'; }
}
addEventListener('resize', () => { capKey = ''; });
function drawCap(t) {
  if (view !== 'captions' || !memo) return;
  const L = $('lCapLine');
  if (!words.length) { if (capKey !== 'none') { capKey = 'none'; L.textContent = memo.title; $('lCapPv').textContent = ''; $('lCapNx').textContent = 'Press play to listen.'; $('lCapCnt').textContent = ''; } return; }
  const a = Math.max(0, activeWord(t)), [j, e] = sentenceAt(a), key = cst + ':' + j;
  if (capKey !== key) {
    capKey = key; capA = -1;
    L.innerHTML = ''; for (let i = j; i <= e; i++) { const s = document.createElement('span'); s.dataset.i = String(i); s.textContent = words[i].text; L.append(s, ' '); }
    const A = cst === 'card' ? $('lCapCard') : L; L.classList.remove('in'); $('lCapCard').classList.remove('in'); void A.offsetWidth; A.classList.add('in');
    const [nj, ne] = e + 1 < words.length ? sentenceAt(e + 1) : [0, -1], [pj, pe] = j > 0 ? sentenceAt(j - 1) : [0, -1];
    $('lCapNx').textContent = ne >= nj ? lineText(nj, ne) : ''; $('lCapPv').textContent = pe >= pj ? lineText(pj, pe) : '';
    $('lCapCnt').textContent = cst === 'card' ? capCount(j) : '';
    capFit();
  }
  if (a !== capA) { capA = a; L.querySelectorAll('span[data-i]').forEach(s => { const i = +(s as El).dataset.i; s.className = i < a ? 'sd' : i === a ? 'on' : ''; }); }
}
// this link's listening time, counted on this device while the memo plays (pauses between lines count too)
const LT_KEY = () => 'mpl.lt.' + (q.get('id') || ''), today = () => new Date().toDateString();
let ltAt = 0, ltSaved = 0, ltShown = '', lt = (() => { try { return JSON.parse(store(LT_KEY()) || 'null') || { all: 0, day: 0, d: today() }; } catch { return { all: 0, day: 0, d: today() }; } })();
const ltFmt = s => s < 60 ? `${Math.floor(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`;
function listenTick(playing) {
  const now = performance.now();
  if (playing && ltAt) { const dt = Math.min(1, (now - ltAt) / 1000); if (lt.d !== today()) { lt.d = today(); lt.day = 0; } lt.all += dt; lt.day += dt; if (now - ltSaved > 5000) { ltSaved = now; store(LT_KEY(), JSON.stringify(lt)); } }
  ltAt = playing ? now : 0;
  const txt = ltFmt(lt.all); if (txt !== ltShown) { ltShown = txt; $('lListenT').textContent = txt; $('lListen').title = `Listened to this link on this device: ${txt} in all, ${ltFmt(lt.day)} today`; }
}
addEventListener('pagehide', () => store(LT_KEY(), JSON.stringify(lt)));
cstUi();
