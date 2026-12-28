// X3-2 "Waveform lanes" (Kheron 28 Dec 2026): the voice and the beat as two players in one view.
//
// Under the main player: a Play/Pause both button, a Hide beat / Show beat button, then two lanes.
// Each lane has its own play/pause, a waveform you tap or drag to move through that track, and a small
// upright volume slider at the right end. Pausing one never pauses the other.
// The voice lane drives the page's own voice player (togglePlay, audio.currentTime, the Voice volume slider),
// and the beat lane drives the beat layer's own player (beatlayer.ts `beat`), so nothing is copied.
// Switch: "lanes" on /memo-pad/flags. Off = the player as it was.
import { shown } from './flags';

type Beat = {
  el: HTMLAudioElement; has: () => boolean; title: () => string; group: () => string; url: () => string;
  playing: () => boolean; play: () => void; pause: () => void; vol: () => number; setVol: (v: number) => void; setIndependent: (on: boolean) => void;
};
type Opts = { audio: any; getCur: () => any; togglePlay: () => void; beat: Beat; bps: number; track?: (e: string) => void };

const FOLD = 'mp.lanesFold';
const V = '#25DD5F', B = '#E10195';
const PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
const UP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmt = (t: number) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const esc = (s: string) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initLanes({ audio, getCur, togglePlay, beat, bps, track = () => {} }: Opts) {
  const box = document.getElementById('lanes');
  if (!box) return { refresh: () => {} };
  const $ = (id: string) => document.getElementById(id) as any;
  const lane = (k: 'v' | 'b', name: string, c: string) => `
    <div class="lnlane" data-k="${k}">
      <button type="button" class="lnplay" id="ln${k}Play" style="--c:${c}" aria-label="Play the ${name.toLowerCase()}">${PLAY}</button>
      <div class="lnmid">
        <div class="lnhd"><span><b style="color:${c}">${name}</b> <span id="ln${k}Name"></span></span><span class="lntm" id="ln${k}Time">0:00</span></div>
        <div class="lnwave" id="ln${k}Wave" role="slider" tabindex="0" aria-label="Where the ${name.toLowerCase()} is: tap or drag to move" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas></canvas><i class="lnhead"></i></div>
      </div>
      <div class="lnvol" id="ln${k}Vol" role="slider" tabindex="0" aria-label="${name} volume" aria-valuemin="0" aria-valuemax="100" aria-orientation="vertical" style="--c:${c}">
        <div class="lnvt"><i></i><b></b></div><span class="lnvp">100%</span>
      </div>
    </div>`;
  box.innerHTML = `
    <div class="lnboth">
      <button type="button" class="lnbb" id="lnBoth" aria-label="Play both">${PLAY}</button>
      <div class="lnbt"><b id="lnBothT">Play both</b><small id="lnBothS">Voice and beat together</small></div>
      <button type="button" class="lnfold" id="lnFold"></button>
    </div>
    ${lane('v', 'Voice', V)}
    ${lane('b', 'Beat', B)}`;

  let on = false;
  let folded = localStorage.getItem(FOLD) === '1';
  const peaks = new Map<string, ArrayLike<number> | null>(), asked = new Set<string>(); // waveforms, once per file

  // ---------- volume (voice: the page's Voice slider, so iPhone and saving work as before; beat: the beat layer) ----------
  const vVolGet = () => { const s = $('vVol'); return s ? +s.value / 100 : 1; };
  const vVolSet = (v: number) => { const s = $('vVol'); if (!s) return; s.value = String(Math.round(v * 100)); s.dispatchEvent(new Event('input')); if (audio.muted && v > 0) { $('muteV')?.click(); } };
  const volOf = (k: string) => (k === 'v' ? vVolGet() : beat.vol());
  const volSet = (k: string, v: number) => { v = Math.max(0, Math.min(1, v)); if (k === 'v') vVolSet(v); else beat.setVol(v); paintVol(k); };
  function paintVol(k: string) {
    const el = $(`ln${k}Vol`); if (!el) return; const v = volOf(k), pc = Math.round(v * 100);
    (el.querySelector('i') as HTMLElement).style.height = pc + '%'; (el.querySelector('b') as HTMLElement).style.bottom = pc + '%';
    el.querySelector('.lnvp').textContent = pc + '%'; el.setAttribute('aria-valuenow', String(pc));
  }
  (['v', 'b'] as const).forEach(k => {
    const el = $(`ln${k}Vol`), tr = el.querySelector('.lnvt') as HTMLElement; let dn = false;
    const at = (y: number) => { const r = tr.getBoundingClientRect(); volSet(k, 1 - (y - r.top) / r.height); };
    el.addEventListener('pointerdown', (e: PointerEvent) => { dn = true; try { el.setPointerCapture(e.pointerId); } catch {} at(e.clientY); e.preventDefault(); });
    el.addEventListener('pointermove', (e: PointerEvent) => { if (dn) at(e.clientY); });
    const up = () => { if (dn) { dn = false; track(k === 'v' ? 'Memo Pad: Lanes Voice Volume' : 'Memo Pad: Lanes Beat Volume'); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', (e: KeyboardEvent) => { const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -0.05 : 0; if (!d) return; e.preventDefault(); volSet(k, volOf(k) + d); });
  });
  $('vVol')?.addEventListener('input', () => paintVol('v'));
  $('beatVol')?.addEventListener('input', () => setTimeout(() => paintVol('b'), 0));

  // ---------- where each track is ----------
  const vDur = () => { const d = audio.duration; return isFinite(d) && d > 0 ? d : getCur()?.duration || 0; };
  const bDur = () => { const d = beat.el.duration; return isFinite(d) && d > 0 ? d : 0; };
  (['v', 'b'] as const).forEach(k => {
    const w = $(`ln${k}Wave`); let dn = false;
    const seek = (x: number) => {
      const r = w.getBoundingClientRect(), f = Math.max(0, Math.min(1, (x - r.left) / r.width));
      if (k === 'v') { const d = vDur(); if (d) audio.currentTime = Math.min(d - 0.3, f * d); } else { const d = bDur(); if (d) beat.el.currentTime = Math.min(d - 0.3, f * d); }
      paintTime(k);
    };
    w.addEventListener('pointerdown', (e: PointerEvent) => { if (k === 'b' && !beat.has()) { pickBeat(); return; } dn = true; w.classList.add('drag'); try { w.setPointerCapture(e.pointerId); } catch {} seek(e.clientX); });
    w.addEventListener('pointermove', (e: PointerEvent) => { if (dn) seek(e.clientX); });
    const up = () => { if (dn) { dn = false; w.classList.remove('drag'); track(k === 'v' ? 'Memo Pad: Lanes Voice Seek' : 'Memo Pad: Lanes Beat Seek'); } };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('keydown', (e: KeyboardEvent) => {
      const d = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0; if (!d) return; e.preventDefault(); e.stopPropagation();
      if (k === 'v') audio.currentTime = Math.max(0, Math.min(vDur(), audio.currentTime + d)); else beat.el.currentTime = Math.max(0, Math.min(bDur(), beat.el.currentTime + d));
      paintTime(k);
    });
  });

  function paintTime(k: string) {
    const t = k === 'v' ? audio.currentTime || 0 : beat.el.currentTime || 0, d = k === 'v' ? vDur() : bDur(), f = d ? Math.min(1, t / d) : 0;
    const w = $(`ln${k}Wave`); if (!w) return;
    (w.querySelector('.lnhead') as HTMLElement).style.left = `calc(10px + ${f} * (100% - 20px))`;
    w.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    $(`ln${k}Time`).textContent = k === 'b' && !beat.has() ? '' : `${fmt(t)} / ${d ? fmt(d) : '–:––'}`;
    if (k === 'v') { const cur = getCur(), ch = (cur?.chapters || []).filter((c: any) => c.t <= t + 0.05).pop(), nm = [cur?.title, cur?.chapters?.length > 1 ? ch?.title : ''].filter(Boolean).join(' · '); const n = $('lnvName'); if (n && n.textContent !== nm) n.textContent = nm; }
    drawWave(k, f);
  }

  // ---------- waveforms: the voice uses the track's own peaks; the beat's are worked out from its file once ----------
  // the site's own MP3s (launch voice tracks, beats, sounds) come with a small <name>.peaks.json beside them;
  // anything else: the voice uses the track's saved peaks, the beat is worked out from its file once
  const urlOf = (k: string) => (k === 'v' ? (audio.currentSrc || audio.src || '') : beat.url());
  // each bar = the average loudness of its stretch (a maximum makes every bar of a long track look the same)
  function shrink(p: ArrayLike<number>, n: number) { const out: number[] = [], per = p.length / n; let mx = 0; for (let i = 0; i < n; i++) { let sum = 0, c = 0; const a = Math.floor(i * per), b = Math.max(a + 1, Math.floor((i + 1) * per)); for (let j = a; j < b && j < p.length; j++) { sum += p[j]; c++; } const m = c ? sum / c : 0; out.push(m); mx = Math.max(mx, m); } const mn = Math.min(...out) * 0.85, r = mx - mn; return out.map(v => (r > 0 ? (v - mn) / r : 0)); }
  function barsFor(k: string, n: number): number[] {
    const p = peaks.get(urlOf(k));
    if (p && p.length) return shrink(p, n);
    const cp: Float32Array | null = k === 'v' ? getCur()?.peaks || null : null;
    if (cp && cp.length) return shrink(cp, n);
    // until the real shape is known: a quiet even pattern
    return Array.from({ length: n }, (_, i) => 0.35 + 0.25 * Math.abs(Math.sin(i * 1.3 + (k === 'b' ? 0.7 : 0))));
  }
  async function loadPeaks(k: string) {
    const url = urlOf(k); if (!url || peaks.has(url) || asked.has(url)) return; asked.add(url);
    let out: ArrayLike<number> | null = null;
    try {
      const u = new URL(url, location.href);
      if (u.origin === location.origin && /\.mp3$/i.test(u.pathname)) {
        const r = await fetch(u.pathname.replace(/\.mp3$/i, '.peaks.json')); if (r.ok) out = (await r.json()).p;
      }
      if (!out && k === 'b') {
        const buf = await (await fetch(url)).arrayBuffer();
        const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
        if (OAC) {
          const ctx = new OAC(1, 8000, 8000); // low rate keeps memory small on phones
          const ab: AudioBuffer = await new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej));
          const ch = ab.getChannelData(0), per = Math.max(1, Math.floor(ab.sampleRate / bps)), f = new Float32Array(Math.ceil(ch.length / per));
          for (let i = 0; i < f.length; i++) { let m = 0; for (let j = i * per, e = Math.min(ch.length, j + per); j < e; j++) { const a = Math.abs(ch[j]); if (a > m) m = a; } f[i] = m; }
          out = f;
        }
      }
    } catch {}
    peaks.set(url, out); paintTime(k);
  }
  function drawWave(k: string, f: number) {
    const w = $(`ln${k}Wave`), cv = w?.querySelector('canvas') as HTMLCanvasElement; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const x = cv.getContext('2d'); if (!x) return; x.clearRect(0, 0, W, H);
    const bw = Math.max(2, Math.round(3 * dpr)), gap = Math.max(1, Math.round(2 * dpr)), n = Math.max(10, Math.floor(W / (bw + gap)));
    const bars = barsFor(k, n), c = k === 'v' ? V : B, off = k === 'b' && !beat.has();
    for (let i = 0; i < n; i++) {
      const h = Math.max(3 * dpr, (0.12 + 0.88 * bars[i]) * H * 0.9), px = i * (bw + gap);
      x.fillStyle = off ? '#3a3a42' : i / n < f ? c : '#4a4a52';
      x.beginPath(); (x as any).roundRect ? (x as any).roundRect(px, (H - h) / 2, bw, h, bw / 2) : x.rect(px, (H - h) / 2, bw, h); x.fill();
    }
  }

  // ---------- play / pause ----------
  const pickBeat = () => window.dispatchEvent(new CustomEvent('mp:beatmode')); // opens the beat list (Mix), same as the Mix button
  $('lnvPlay').onclick = () => { togglePlay(); };
  $('lnbPlay').onclick = () => { if (!beat.has()) { pickBeat(); return; } if (beat.playing()) beat.pause(); else beat.play(); setTimeout(paint, 360); };
  $('lnBoth').onclick = () => {
    const any = !audio.paused || beat.playing();
    if (any) { if (!audio.paused) togglePlay(); if (beat.playing()) beat.pause(); track('Memo Pad: Lanes Pause Both'); }
    else { if (beat.has()) beat.play(); if (audio.paused) togglePlay(); track('Memo Pad: Lanes Play Both'); }
    setTimeout(paint, 360);
  };
  $('lnFold').onclick = () => { folded = !folded; localStorage.setItem(FOLD, folded ? '1' : '0'); paint(); requestAnimationFrame(() => paintTime('b')); track(folded ? 'Memo Pad: Lanes Beat Hidden' : 'Memo Pad: Lanes Beat Shown'); };

  function paint() {
    if (!on) return;
    const cur = getCur(), vOn = !audio.paused, bOn = beat.playing(), has = beat.has();
    const setBtn = (b: any, playing: boolean, what: string) => { b.innerHTML = playing ? PAUSE : PLAY; b.setAttribute('aria-label', (playing ? 'Pause the ' : 'Play the ') + what); b.classList.toggle('on', playing); };
    setBtn($('lnvPlay'), vOn, 'voice');
    setBtn($('lnbPlay'), bOn, 'beat'); if (!has) $('lnbPlay').setAttribute('aria-label', 'Pick a beat');
    const any = vOn || bOn; $('lnBoth').innerHTML = any ? PAUSE : PLAY; $('lnBoth').setAttribute('aria-label', any ? 'Pause both' : 'Play both');
    $('lnBothT').textContent = any ? 'Pause both' : 'Play both';
    $('lnBothS').innerHTML = folded ? (has ? `<b style="color:${B}">Beat</b> · ${esc(beat.title())} · ${bOn ? 'playing' : 'paused'}` : `<b style="color:${B}">Beat</b> · none picked`) : 'Voice and beat together';
    $('lnFold').innerHTML = folded ? `${UP} Show beat` : `${DOWN} Hide beat`;
    $('lnFold').setAttribute('aria-expanded', String(!folded));
    box.classList.toggle('folded', folded);
    $('lnbName').textContent = has ? [beat.group(), beat.title()].filter(Boolean).join(' · ') : 'No beat yet: tap to pick one';
    box.querySelector('[data-k="b"]')?.classList.toggle('nobeat', !has);
    paintVol('v'); paintVol('b'); paintTime('v'); paintTime('b');
    loadPeaks('v'); if (has) loadPeaks('b');
  }

  // ---------- keep it up to date ----------
  let raf = 0; const tick = () => { raf = 0; paintTime('v'); if (!folded) paintTime('b'); };
  const soon = () => { if (!raf) raf = requestAnimationFrame(tick); };
  ['timeupdate', 'seeked', 'durationchange'].forEach(ev => { audio.addEventListener(ev, soon); beat.el.addEventListener(ev, soon); });
  ['play', 'pause', 'ended', 'loadedmetadata', 'emptied'].forEach(ev => { audio.addEventListener(ev, () => setTimeout(paint, 0)); beat.el.addEventListener(ev, () => setTimeout(paint, 0)); });
  addEventListener('resize', () => { paintTime('v'); paintTime('b'); });

  function refresh() {
    const want = shown('lanes') && !!getCur();
    if (want !== on) { on = want; box.hidden = !on; document.body.classList.toggle('lanes', on); beat.setIndependent(on); }
    paint();
  }
  refresh();
  return { refresh };
}
