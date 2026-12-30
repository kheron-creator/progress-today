// D1 "Twin decks" (Kheron 29 Dec 2026): the voice and the beat as two records with ONE play button between them.
//
// - The play button in the middle plays or pauses whatever is switched in. It is the only play button.
// - Tap a record to switch that track in or out. Switched in: it lights up, and spins while playing.
//   Switched out: it goes dim and stops, and the other track keeps going.
// - Under each record: ⏮, a volume knob (drag up or right = louder; tap = mute or unmute), ⏭.
// - Two thin lines show where each track is: tap or drag to move through that track only.
// - "Hide tracks" folds the decks away; the play button stays.
// - The beat is always ready: with no beat picked, Afro sunrise starts (beatlayer `beat.first()`).
// No voice-to-beat crossfader (Kheron 29 Dec). Kept about as tall as the lanes it replaces (Kheron: "keep the screen the usual size").
// Mounts in #lanes, under the same switch ("lanes"), and uses the same parts of the page as lib/lanes.ts did.
import { shown } from './flags';

type Beat = {
  el: HTMLAudioElement; has: () => boolean; title: () => string; group: () => string; url: () => string;
  playing: () => boolean; play: () => void; first: () => void; firstTitle: () => string; pause: () => void; hold: (v: boolean) => void; vol: () => number; setVol: (v: number) => void; setIndependent: (on: boolean) => void;
  muted: () => boolean; setMuted: (m: boolean) => void; skip: (d: number) => void;
};
type Opts = { audio: any; getCur: () => any; togglePlay: () => void; skipVoice: (d: number) => void; beat: Beat; track?: (e: string, p?: any) => void };

const KEY = 'mp.decks';
const V = '#25DD5F', B = '#E10195';
const PLAY = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
const PREV = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><rect x="5" y="6" width="2.6" height="12" rx="1"/><path d="M19 6.8v10.4a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l8.2-5.2a.8.8 0 0 1 1.2.7z"/></svg>';
const NEXT = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><rect x="16.4" y="6" width="2.6" height="12" rx="1"/><path d="M5 6.8v10.4a.8.8 0 0 0 1.2.7l8.2-5.2a.8.8 0 0 0 0-1.4L6.2 6.1A.8.8 0 0 0 5 6.8z"/></svg>';
const SPK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4z"/><path class="w1" d="M16.5 9.5a3.6 3.6 0 0 1 0 5"/><path class="mx" d="M16.5 9.8l4.4 4.4M20.9 9.8l-4.4 4.4"/></svg>';
const UP = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmt = (t: number) => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };

export function initDecks({ audio, getCur, togglePlay, skipVoice, beat, track = () => {} }: Opts) {
  const box = document.getElementById('lanes');
  if (!box) return { refresh: () => {} };
  const $ = (id: string) => document.getElementById(id) as any;
  const nm = (k: string) => (k === 'v' ? 'voice' : 'beat');

  // which tracks are switched in (saved on this device); both by default
  const st: { v: boolean; b: boolean; fold: boolean } = (() => { try { return { v: true, b: true, fold: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { v: true, b: true, fold: false }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

  const deck = (k: 'v' | 'b') => `
    <div class="dkcol" data-k="${k}" style="--c:${k === 'v' ? V : B}">
      <button type="button" class="dkrec" id="dk${k}Rec" aria-pressed="true"><span class="dkvin"><span class="dklab">${k === 'v' ? 'VOICE' : 'BEAT'}</span><span class="dkmk"></span></span></button>
      <div class="dkkn">
        <button type="button" class="dksk" id="dk${k}Prev" aria-label="Previous ${k === 'v' ? 'track' : 'beat'}">${PREV}</button>
        <div class="dkknob" id="dk${k}Knob" role="slider" tabindex="0" aria-label="${k === 'v' ? 'Voice' : 'Beat'} volume: turn to change, tap to mute" aria-valuemin="0" aria-valuemax="100"><i class="kr"></i><i class="kc">${SPK}</i><i class="kp"></i></div>
        <button type="button" class="dksk" id="dk${k}Next" aria-label="Next ${k === 'v' ? 'track' : 'beat'}">${NEXT}</button>
      </div>
    </div>`;
  const line = (k: 'v' | 'b') => `
    <div class="dkline" data-k="${k}"><b style="color:${k === 'v' ? V : B}">${k === 'v' ? 'Voice' : 'Beat'}</b>
      <div class="dkseek" id="dk${k}Seek" role="slider" tabindex="0" aria-label="Where the ${nm(k)} is: tap or drag to move" aria-valuemin="0" aria-valuemax="100"><i class="tr"></i><i class="fi"></i><i class="hd"></i></div>
      <span class="dktm" id="dk${k}Time">0:00</span></div>`;
  box.innerHTML = `
    <div class="dkrow">${deck('v')}<button type="button" class="dkplay" id="dkPlay" aria-label="Play">${PLAY}</button>${deck('b')}</div>
    <button type="button" class="dkmix" id="dkMix"><b>Mix</b><small id="dkMixB"></small></button>
    <div class="dkst"><span id="dkSt"></span><button type="button" class="dkfold" id="dkFold"></button></div>
    <div class="dklines">${line('v')}${line('b')}</div>`;
  box.classList.add('decks');

  let on = false;
  const vOn = () => !audio.paused || !!audio._gap, bOn = () => beat.playing(), any = () => vOn() || bOn();

  // ---------- play: the one button plays or pauses whatever is switched in ----------
  function start(k: 'v' | 'b') { if (k === 'v') { if (!vOn()) togglePlay(); } else if (beat.has()) { if (!beat.playing()) beat.play(); } else beat.first(); }
  function stop(k: 'v' | 'b') { if (k === 'v') { if (vOn()) togglePlay(); } else if (beat.playing()) beat.pause(); }
  $('dkPlay').onclick = () => {
    if (any()) { stop('v'); stop('b'); track('Memo Pad: Lanes Pause Both'); }
    else { if (!st.v && !st.b) { st.v = true; save(); } if (st.b) start('b'); if (st.v) start('v'); track('Memo Pad: Lanes Play Both'); }
    soon(); setTimeout(paint, 360);
  };
  // tap a record: switch that track in or out. While playing it joins in, or stops while the other carries on.
  (['v', 'b'] as const).forEach(k => {
    $(`dk${k}Rec`).onclick = () => {
      const playing = any(); st[k] = !st[k]; save();
      if (playing) { if (st[k]) start(k); else stop(k); } if (k === 'b' && !bOn()) beat.hold(!st.b);
      track('Memo Pad: Decks Switch', { track: nm(k), on: st[k] });
      paint(); setTimeout(paint, 360);
    };
    $(`dk${k}Prev`).onclick = () => { k === 'v' ? skipVoice(-1) : beat.skip(-1); track('Memo Pad: Decks Skip', { track: nm(k), dir: -1 }); setTimeout(paint, 400); };
    $(`dk${k}Next`).onclick = () => { k === 'v' ? skipVoice(1) : beat.skip(1); track('Memo Pad: Decks Skip', { track: nm(k), dir: 1 }); setTimeout(paint, 400); };
  });
  // something else started a track (lock screen, a chapter tap, the space bar): that track is switched in
  audio.addEventListener('play', () => { if (on && !st.v) { st.v = true; save(); paint(); } });
  beat.el.addEventListener('play', () => { if (on && !st.b && beat.playing()) { st.b = true; save(); paint(); } });

  // ---------- volume knobs: voice = the page's Voice slider (so iPhone and saving work as before); beat = the beat layer ----------
  const vVolGet = () => { const s = $('vVol'); return s ? +s.value / 100 : 1; };
  const vVolSet = (v: number) => { const s = $('vVol'); if (!s) return; s.value = String(Math.round(v * 100)); s.dispatchEvent(new Event('input')); if (audio.muted && v > 0) $('muteV')?.click(); };
  const volOf = (k: string) => (k === 'v' ? vVolGet() : beat.vol());
  const mutedOf = (k: string) => (k === 'v' ? !!audio.muted : beat.muted());
  const volSet = (k: string, v: number) => { v = Math.max(0, Math.min(1, v)); if (k === 'v') vVolSet(v); else beat.setVol(v); paintKnob(k); };
  const muteToggle = (k: string) => { if (k === 'v') $('muteV')?.click(); else { beat.setMuted(!beat.muted()); track(beat.muted() ? 'Memo Pad: Beat Muted' : 'Memo Pad: Beat Unmuted'); } paintKnob(k); };
  function paintKnob(k: string) {
    const el = $(`dk${k}Knob`); if (!el) return; const v = volOf(k), m = mutedOf(k), pc = Math.round(v * 100);
    el.style.setProperty('--f', String(v)); el.classList.toggle('mut', m);
    el.setAttribute('aria-valuenow', String(pc)); el.setAttribute('aria-valuetext', m ? 'Muted' : pc + '%');
    el.title = `${k === 'v' ? 'Voice' : 'Beat'} ${m ? 'muted' : pc + '%'}: drag to turn, tap to ${m ? 'unmute' : 'mute'}`;
  }
  (['v', 'b'] as const).forEach(k => {
    const el = $(`dk${k}Knob`); let d: { y: number; x: number; v: number; moved: boolean } | null = null;
    el.addEventListener('pointerdown', (e: PointerEvent) => { d = { y: e.clientY, x: e.clientX, v: volOf(k), moved: false }; try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
    el.addEventListener('pointermove', (e: PointerEvent) => { if (!d) return; const n = (d.y - e.clientY) + (e.clientX - d.x); if (Math.abs(n) > 4) d.moved = true; if (d.moved) volSet(k, d.v + n / 150); });
    const up = () => { if (!d) return; const m = d.moved; d = null; if (m) track(k === 'v' ? 'Memo Pad: Lanes Voice Volume' : 'Memo Pad: Lanes Beat Volume'); else muteToggle(k); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { d = null; });
    el.addEventListener('keydown', (e: KeyboardEvent) => {
      const s = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -0.05 : 0;
      if (s) { e.preventDefault(); e.stopPropagation(); volSet(k, volOf(k) + s); return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); muteToggle(k); }
    });
  });
  $('vVol')?.addEventListener('input', () => paintKnob('v'));
  $('muteV')?.addEventListener('click', () => setTimeout(() => paintKnob('v'), 0));
  $('beatVol')?.addEventListener('input', () => setTimeout(() => paintKnob('b'), 0));

  // ---------- where each track is ----------
  const vDur = () => { const d = audio.duration; return isFinite(d) && d > 0 ? d : getCur()?.duration || 0; };
  const bDur = () => { const d = beat.el.duration; return isFinite(d) && d > 0 ? d : 0; };
  (['v', 'b'] as const).forEach(k => {
    const w = $(`dk${k}Seek`); let dn = false;
    const seek = (x: number) => {
      const r = w.getBoundingClientRect(), f = Math.max(0, Math.min(1, (x - r.left) / r.width));
      if (k === 'v') { const d = vDur(); if (d) audio.currentTime = Math.min(d - 0.3, f * d); } else { const d = bDur(); if (d) beat.el.currentTime = Math.min(d - 0.3, f * d); }
      paintTime(k);
    };
    w.addEventListener('pointerdown', (e: PointerEvent) => { if (k === 'b' && !beat.has()) return; dn = true; w.classList.add('drag'); try { w.setPointerCapture(e.pointerId); } catch {} seek(e.clientX); });
    w.addEventListener('pointermove', (e: PointerEvent) => { if (dn) seek(e.clientX); });
    const up = () => { if (dn) { dn = false; w.classList.remove('drag'); track(k === 'v' ? 'Memo Pad: Lanes Voice Seek' : 'Memo Pad: Lanes Beat Seek'); } };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('keydown', (e: KeyboardEvent) => {
      const s = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0; if (!s) return; e.preventDefault(); e.stopPropagation();
      if (k === 'v') audio.currentTime = Math.max(0, Math.min(vDur(), audio.currentTime + s)); else beat.el.currentTime = Math.max(0, Math.min(bDur(), beat.el.currentTime + s));
      paintTime(k);
    });
  });
  function paintTime(k: string) {
    const t = k === 'v' ? audio.currentTime || 0 : beat.el.currentTime || 0, d = k === 'v' ? vDur() : bDur(), f = d ? Math.min(1, t / d) : 0;
    const w = $(`dk${k}Seek`); if (!w) return;
    w.style.setProperty('--f', String(f)); w.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    $(`dk${k}Time`).textContent = k === 'b' && !beat.has() ? beat.firstTitle() : `${fmt(t)} / ${d ? fmt(d) : '–:––'}`;
  }

  // the Mix chip: what beat is on, and the way to pick another (the beat's record still pauses it)
  $('dkMix').onclick = () => {
    window.dispatchEvent(new CustomEvent('mp:beatmode'));
    // Mix is often open already: a pink flash shows where the beats are
    $('beatDlg').animate([{ boxShadow: 'inset 0 0 0 2px #E10195' }, { boxShadow: 'inset 0 0 0 2px #E1019500' }], 1100);
  };

  // ---------- hide tracks ----------
  $('dkFold').onclick = () => { st.fold = !st.fold; save(); paint(); track(st.fold ? 'Memo Pad: Lanes Beat Hidden' : 'Memo Pad: Lanes Beat Shown'); };

  function status() {
    const v = vOn(), b = bOn(), bn = beat.has() ? beat.title() : beat.firstTitle();
    if (v && b) return `Playing both · ${bn}`;
    if (v) return st.b ? 'Playing the voice' : 'Voice only · beat switched out';
    if (b) return st.v ? `Playing ${bn}` : `Beat only · ${bn}`;
    if (!st.v && !st.b) return 'Both switched out: tap a record';
    return st.v && st.b ? 'Press play for voice and beat' : st.v ? 'Press play for the voice' : `Press play for ${bn}`;
  }
  function paint() {
    if (!on) return;
    const playing = any();
    $('dkPlay').innerHTML = playing ? PAUSE : PLAY; $('dkPlay').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    (['v', 'b'] as const).forEach(k => {
      const r = $(`dk${k}Rec`), spin = k === 'v' ? vOn() : bOn();
      r.classList.toggle('out', !st[k]); r.classList.toggle('spin', !!st[k] && spin);
      r.setAttribute('aria-pressed', String(st[k]));
      r.setAttribute('aria-label', `${k === 'v' ? 'Voice' : 'Beat'} ${st[k] ? 'switched in' : 'switched out'}: tap to switch it ${st[k] ? 'out' : 'in'}`);
      paintKnob(k); paintTime(k);
    });
    $('dkMix').hidden = !shown('mix_chip'); $('dkMixB').textContent = beat.has() ? beat.title() : 'No beat';
    $('dkSt').textContent = status();
    $('dkFold').innerHTML = st.fold ? `${UP} Show tracks` : `${DOWN} Hide tracks`;
    $('dkFold').setAttribute('aria-expanded', String(!st.fold));
    box.classList.toggle('folded', st.fold);
  }

  // ---------- keep it up to date ----------
  let raf = 0; const tick = () => { raf = 0; if (!st.fold) { paintTime('v'); paintTime('b'); } };
  function soon() { if (!raf) raf = requestAnimationFrame(tick); }
  ['timeupdate', 'seeked', 'durationchange'].forEach(ev => { audio.addEventListener(ev, soon); beat.el.addEventListener(ev, soon); });
  ['play', 'pause', 'ended', 'loadedmetadata', 'emptied', 'volumechange'].forEach(ev => { audio.addEventListener(ev, () => setTimeout(paint, 0)); beat.el.addEventListener(ev, () => setTimeout(paint, 0)); });

  function refresh() {
    const want = shown('lanes') && !!getCur();
    if (want !== on) { on = want; box.hidden = !on; document.body.classList.toggle('lanes', on); beat.setIndependent(on); if (on && !st.b) beat.hold(true); } // switched out last time: it stays out
    paint();
  }
  refresh();
  return { refresh };
}
