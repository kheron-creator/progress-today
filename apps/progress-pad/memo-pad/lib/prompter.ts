// MemoPad Teleprompter: full screen, big words, a reading line in the top third.
// Voice follow: the script moves as you speak (prompter-match.ts). Two listening engines:
//  - Live: the mic streamed to ElevenLabs Scribe v2 Realtime (livestt.ts). The default on iPhone and wherever the
//    browser has no speech recognition of its own (in-app browsers).
//  - Browser: the Web Speech API (Chrome, Edge). The default on computers that have it; Live is one tap away.
// If one engine can't work (no key, mic refused, keeps failing) it tries the other, then steady scrolling, and says why.
// Controls: play/pause (tap or Space), text size, mirror, 3-2-1 countdown, timer, close (Esc). Keeps the screen awake.
import { norm, makeFollower } from './prompter-match';
import { track } from './analytics';
import { at } from './base';
import { createLive, type LiveFail, type LiveState } from './livestt';

type Tok = { token?: string; error?: string };
type Opts = {
  title?: string; toast?: (t: string, warn?: boolean, ms?: number) => void;
  /** the signed-in session's access token: turns on the Live engine (it fetches /api/stt-token with it) */
  auth?: () => Promise<string>;
  liveToken?: () => Promise<Tok>; liveWs?: string; // tests
};
type Engine = 'browser' | 'live';
type Prefs = { size: number; speed: number; mirror: boolean; mode: 'voice' | 'auto'; engine?: Engine };

const PREF_KEY = 'mp.tp';
const SR = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
const IOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const escH = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** A note's plain text, tidied for reading aloud: no title line (when it's the note's title), photos or list marks. */
export function promptText(plain: string, title?: string): string {
  const t = String(title || '').replace(/…$/, '').trim();
  const lines = String(plain || '').replace(/\r/g, '').split('\n');
  if (t && lines[0]?.trim().startsWith(t)) lines.shift();
  return lines.filter(l => l.trim() !== '[photo]').map(l => l.replace(/^\s*(?:[•☐☑]|\d+\.)\s+/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

let open: null | (() => void) = null;

export function openPrompter(text: string, opts: Opts = {}) {
  open?.();
  const LIVE_OK = !!(opts.auth || opts.liveToken);
  const engineDefault = (): Engine => (LIVE_OK && (IOS || !SR) ? 'live' : 'browser');
  const P: Prefs = { size: innerWidth < 600 ? 32 : 44, speed: 45, mirror: false, mode: SR || LIVE_OK ? 'voice' : 'auto', engine: engineDefault() };
  try { Object.assign(P, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch {}
  if (P.engine !== 'live' && P.engine !== 'browser') P.engine = engineDefault();
  if (P.engine === 'live' && !LIVE_OK) P.engine = 'browser';
  if (P.engine === 'browser' && !SR) P.engine = 'live';
  const VOICE_OK = () => !!SR || LIVE_OK;
  if (!SR && !LIVE_OK) P.mode = 'auto';
  let liveBroken = '';
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(P)); } catch {} };

  // words: every shown word gets a span; the ones with letters or digits are the ones the voice follows
  let html = '', n = 0; const keyOf: string[] = [], spanOfKey: number[] = [], parOfSpan: number[] = [], parKey: number[] = [], outline: string[] = [];
  String(text || '').trim().split(/\n{2,}/).forEach((par, pi) => {
    parKey.push(keyOf.length); outline.push(par.replace(/\s+/g, ' ').trim().split(' ').slice(0, 7).join(' '));
    html += `<p data-p="${pi}">` + par.split('\n').map(line => line.split(/\s+/).filter(Boolean).map(w => {
      const k = norm(w); if (k) { keyOf.push(k); spanOfKey.push(n); }
      parOfSpan.push(pi);
      return `<span class="w" data-i="${n++}">${escH(w)}</span>`;
    }).join(' ')).join('<br>') + '</p>';
  });
  const est = Math.max(1, Math.round(keyOf.length / 150 * 60)); // about 150 words a minute

  const el = document.createElement('div');
  el.className = 'tp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Teleprompter');
  el.innerHTML = `<div class="tpview" tabindex="-1"><div class="tptext">${html || '<p class="tpempty">Nothing to read yet.</p>'}</div></div>
    <div class="tpline" aria-hidden="true"><i></i></div>
    <div class="tpcam" aria-hidden="true"><span>camera</span></div>
    <div class="tpcount" hidden></div>
    <header class="tptop"><button type="button" class="tpx" data-a="close" aria-label="Close teleprompter">✕</button><span class="tptitle">${escH(opts.title || 'Teleprompter')}</span><span class="tplive" hidden aria-live="polite"><i></i><b>live</b></span><span class="tptime" aria-live="off">~${mmss(est)}</span></header>
    <div class="tpnote" role="status"></div>
    <div class="tpbar">
      <div class="tpseg" role="group" aria-label="Scrolling"><button type="button" data-a="voice" aria-label="Voice scrolling">🎙 Voice</button><button type="button" data-a="auto" aria-label="Steady scrolling">⏵ Steady</button></div>
      <div class="tpeng" role="group" aria-label="Listening engine"><button type="button" data-eng="live" title="ElevenLabs live transcription: works on iPhone">Live</button><button type="button" data-eng="browser" title="This browser's own speech recognition">Browser</button></div>
      <label class="tpspd"><span>Speed</span><input type="range" min="10" max="160" step="1" aria-label="Scroll speed"></label>
      <button type="button" class="tpplay" data-a="play" aria-label="Play">▶</button>
      <div class="tpsm"><button type="button" data-a="smaller" aria-label="Smaller text">A−</button><button type="button" data-a="bigger" aria-label="Bigger text">A+</button><button type="button" data-a="mirror" aria-label="Mirror text">⇋</button><button type="button" data-a="restart" aria-label="Back to the start">⟲</button></div>
      <nav class="tpout" aria-label="Script outline"><div class="tpouth">Outline</div>${outline.map((t, i) => `<button type="button" data-p="${i}">${escH(t)}${t.split(' ').length >= 7 ? '…' : ''}</button>`).join('')}</nav>
    </div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('tpon');
  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const view = $('.tpview'), tx = $('.tptext'), spans = [...el.querySelectorAll('.w')] as HTMLElement[];
  const spd = el.querySelector('.tpspd input') as HTMLInputElement;

  let playing = false, startAt = 0, spent = 0, timer = 0, raf = 0, last = 0, cur = 0, shownCur = -1, target = -1, closed = false;
  let lastMove = 0, hinted = false, shownPar = -1, fails = 0, gotAny = false, sessAt = 0;
  let rec: any = null, recOn = false, wake: any = null, countT = 0;
  const fol = makeFollower(keyOf);

  const note = (t: string, ms = 6000) => { const N = $('.tpnote'); N.textContent = t; N.classList.toggle('on', !!t); clearTimeout((N as any)._t); if (t && ms) (N as any)._t = setTimeout(() => N.classList.remove('on'), ms); };
  const lineY = () => view.clientHeight * (innerWidth >= 900 ? 0.24 : 0.33); // desk: a little higher, nearer the camera
  // word positions, measured once per layout (text size, mirror, window size)
  let tops: number[] = [];
  const measure = () => { tops = spans.map(s => s.offsetTop); };
  const topOfKey = (k: number) => tops[spanOfKey[Math.min(k, spanOfKey.length - 1)]] ?? 0;

  // highlight: said words dim right down, the next few are lit, the rest wait softly
  const paint = (k: number) => {
    const si = k >= keyOf.length ? spans.length : spanOfKey[k] ?? spans.length;
    if (si === shownCur) return;
    const lo = Math.max(0, Math.min(si, shownCur < 0 ? 0 : shownCur) - 6), hi = Math.min(spans.length, Math.max(si, shownCur < 0 ? spans.length : shownCur) + 8);
    for (let i = lo; i < hi; i++) { const s = spans[i]; s.classList.toggle('p', i < si); s.classList.toggle('n', i >= si && i < si + 5); }
    shownCur = si;
    const pi = parOfSpan[Math.min(si, spans.length - 1)] ?? 0;
    if (pi !== shownPar) { shownPar = pi; el.querySelectorAll('.tpout [data-p]').forEach(b => b.classList.toggle('on', +(b as HTMLElement).dataset.p === pi)); el.querySelector('.tpout .on')?.scrollIntoView?.({ block: 'nearest' }); }
  };
  const setCur = (k: number) => { cur = Math.max(0, Math.min(keyOf.length, k)); paint(cur); };

  // which word sits on the reading line (steady scrolling)
  const keyAtLine = () => { const y = view.scrollTop + lineY() - 4; let lo = 0, hi = spanOfKey.length; while (lo < hi) { const m = (lo + hi) >> 1; if (topOfKey(m) + 10 < y) lo = m + 1; else hi = m; } return lo; };
  const scrollForKey = (k: number) => Math.max(0, topOfKey(k) - lineY() + 6);

  const tick = (t: number) => {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (playing && P.mode === 'auto') {
      view.scrollTop += P.speed * (P.size / 44) * dt;
      setCur(keyAtLine());
      if (view.scrollTop + view.clientHeight >= view.scrollHeight - 2) { pause(); note('That’s the end ✓', 3000); }
    } else if (target >= 0) {
      // voice: glide towards the spoken word, calmly
      const d = target - view.scrollTop;
      if (Math.abs(d) < 0.6) { view.scrollTop = target; target = -1; } else view.scrollTop += d * Math.min(1, dt * 5);
    }
  };

  // ---------- listening ----------
  // iPhone (Safari and the home-screen app) has webkitSpeechRecognition but long sessions are unreliable there,
  // so it listens in short sessions (one phrase each) and starts again straight away, keeping your place.
  // Everywhere, a session that ends is simply restarted; only repeated failures (errors, or sessions that end at
  // once without hearing anything) switch to steady scrolling.
  const live = () => (playing || !!countT) && P.mode === 'voice' && !closed;
  const startRec = () => {
    if (!SR || recOn) return;
    try {
      rec = new SR(); rec.lang = 'en-GB'; rec.continuous = !IOS; rec.interimResults = true; rec.maxAlternatives = 1;
      fol.reset(); gotAny = false; sessAt = Date.now();
      rec.onresult = (e: any) => {
        gotAny = true; fails = 0;
        if (!playing) return; // heard during the 3-2-1: the mic is warming up, the script waits
        for (let i = e.resultIndex; i < e.results.length; i++) fol.hear(i, e.results[i][0].transcript);
        moved();
      };
      rec.onerror = (e: any) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') return fallback(IOS ? 'Voice needs the microphone and Speech Recognition allowed for this site (Settings › Apps › Safari, or tap aA › Website Settings). For now it scrolls steadily.' : 'The microphone isn’t allowed here, so it scrolls steadily instead. Allow the mic in your browser and tap 🎙 Voice to try again.');
        if (e.error === 'audio-capture') return fallback('No microphone found, so it scrolls steadily instead.');
        fails++; // network and other hiccups: try again, a few times
      };
      rec.onend = () => {
        recOn = false; rec = null;
        if (!live()) return;
        if (!gotAny && Date.now() - sessAt < 700) fails++; // ended at once without hearing anything
        if (fails >= 5) return fallback('Voice listening kept stopping on this device, so it scrolls steadily now. Tap 🎙 Voice to try again any time.');
        setTimeout(() => { if (live()) startRec(); }, IOS ? 60 : 150);
      };
      rec.start(); recOn = true;
    } catch { fails++; if (fails >= 5) fallback('Voice scrolling couldn’t start here, so it scrolls steadily instead.'); else setTimeout(() => { if (live()) startRec(); }, 400); }
  };
  // what both engines do with the words they hear
  function moved() {
    if (fol.pos !== cur) { setCur(fol.pos); target = scrollForKey(cur); lastMove = Date.now(); hinted = false; }
    if (cur >= keyOf.length) { pause(); note('That’s the end ✓', 3000); }
  }
  // ---------- Live engine (ElevenLabs Scribe v2 Realtime) ----------
  const liveToken = opts.liveToken || (async (): Promise<Tok> => {
    const tok = await opts.auth!().catch(() => ''); if (!tok) return { error: 'sign_in' };
    const r = await fetch(at('/api/stt-token'), { method: 'POST', headers: { Authorization: 'Bearer ' + tok } }).catch(() => null);
    if (!r) return { error: 'token' };
    const j = await r.json().catch(() => ({}));
    return r.ok ? j : { error: j.error || 'token' };
  });
  const dot = (s: LiveState) => { const D = $('.tplive'); D.hidden = s === 'stopped'; D.classList.toggle('on', s === 'live'); D.querySelector('b').textContent = s === 'live' ? 'live' : s === 'reconnecting' ? 'reconnecting…' : 'connecting…'; };
  const LIVE_WHY: Record<string, string> = {
    not_configured: 'Live voice isn’t set up on this site yet (no ElevenLabs key).',
    bad_key: 'Live voice couldn’t sign in to ElevenLabs (the key on this site needs checking).',
    sign_in: 'Live voice needs you signed in.',
    token: 'Live voice couldn’t get a connection.',
    down: 'Live voice kept losing its connection.',
    mic: IOS ? 'The microphone isn’t allowed for this site (tap aA › Website Settings › Microphone).' : 'The microphone isn’t allowed for this site.',
    no_mic: 'No microphone was found.',
    mic_ended: 'The microphone was taken by another app or a call.',
  };
  const liveEng = createLive({
    token: liveToken, wsUrl: opts.liveWs,
    onText: (i, t) => { if (!playing) return; fol.hear(i, t); moved(); },
    onState: dot,
    onFail: (why: LiveFail) => {
      const msg = LIVE_WHY[why] || 'Live voice stopped.';
      if (why === 'mic_ended') { pause(); note(msg + ' Press ▶ to carry on from here.', 8000); return; }
      if (why === 'mic' || why === 'no_mic') return fallback(msg + ' So it scrolls steadily for now.', true);
      liveBroken = why;
      if (SR) { P.engine = 'browser'; ui(); note(msg + ' Using this browser’s own listening instead.', 9000); if (playing || countT) { fol.pos = cur; startRec(); } }
      else fallback(msg + ' So it scrolls steadily for now.', true);
    },
  });
  const listenStart = () => { fails = 0; fol.pos = cur; if (P.engine === 'live' && LIVE_OK && !liveBroken) { stopRec(); liveEng.start(); } else if (SR) { liveEng.stop(); startRec(); } };
  const listenStop = () => { stopRec(); liveEng.stop(); };
  const stopRec = () => { if (rec) { rec.onend = null; rec.onresult = null; rec.onerror = null; try { rec.abort(); } catch {} } rec = null; recOn = false; };
  function fallback(why: string, fromLive = false) {
    // the browser engine gave up: try Live first, if it can work here
    if (!fromLive && LIVE_OK && !liveBroken && P.engine === 'browser' && !/microphone/i.test(why)) { stopRec(); P.engine = 'live'; ui(); note('This browser’s own listening isn’t working here. Switching to 🎙 Live voice.', 8000); if (playing || countT) { fol.pos = cur; liveEng.start(); } return; }
    listenStop(); P.mode = 'auto'; ui(); note(why, 9000);
    if (playing) { last = 0; }
  }

  // ---------- play, pause, countdown ----------
  const keepAwake = async () => { try { wake = await (navigator as any).wakeLock?.request('screen'); } catch {} };
  const letSleep = () => { try { wake?.release(); } catch {} wake = null; };
  function play() {
    if (playing || countT) return;
    if (cur >= keyOf.length) { setCur(0); fol.pos = 0; view.scrollTop = 0; }
    // start listening now, while the tap still counts as a tap (iPhone only lets the mic start from one)
    if (P.mode === 'voice') listenStart();
    const C = $('.tpcount'); let k = 3; C.hidden = false; C.textContent = '3'; el.classList.add('counting');
    const step = () => { k--; if (k > 0) { C.textContent = String(k); C.classList.remove('pop'); void C.offsetWidth; C.classList.add('pop'); countT = window.setTimeout(step, 800); return; }
      C.hidden = true; el.classList.remove('counting'); countT = 0; go(); };
    C.classList.add('pop'); countT = window.setTimeout(step, 800);
  }
  function go() {
    playing = true; startAt = Date.now(); last = 0; el.classList.add('playing'); ui(); keepAwake();
    lastMove = Date.now(); hinted = false;
    timer = window.setInterval(() => {
      $('.tptime').textContent = mmss(spent + (Date.now() - startAt) / 1000);
      // voice: no progress for a while, so offer a way back in
      if (P.mode === 'voice' && !hinted && Date.now() - lastMove > 8000 && cur < keyOf.length) { hinted = true; note('Lost your place? Tap a line to carry on from there.', 6000); }
    }, 250);
    if (P.mode === 'voice') { fol.pos = cur; if (!recOn && !liveEng.on) listenStart(); note(IOS ? 'Listening… read at your own pace. If it ever stalls, tap a line or switch to ⏵ Steady.' : 'Listening… start reading whenever you’re ready.', 4000); }
    track('Memo Pad: Started Teleprompter', { mode: P.mode === 'voice' ? (P.engine === 'live' && !liveBroken ? 'live' : 'voice') : 'auto' });
  }
  function pause() {
    if (countT) { clearTimeout(countT); countT = 0; $('.tpcount').hidden = true; el.classList.remove('counting'); }
    if (!playing) { listenStop(); return; }
    playing = false; spent += (Date.now() - startAt) / 1000; clearInterval(timer); $('.tptime').textContent = mmss(spent);
    el.classList.remove('playing'); listenStop(); letSleep(); ui(); // the mic (and its light) goes off whenever you pause
  }
  const toggle = () => (playing || countT ? pause() : play());

  // ---------- look ----------
  const layout = (keepKey = true) => {
    const k = keepKey ? cur : 0;
    tx.style.fontSize = P.size + 'px'; tx.classList.toggle('mir', P.mirror); measure();
    view.scrollTop = scrollForKey(k); target = -1;
  };
  function ui() {
    el.querySelectorAll('[data-a="voice"],[data-a="auto"]').forEach(b => { const on = (b as HTMLElement).dataset.a === P.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    ($('[data-a="voice"]') as HTMLButtonElement).disabled = !VOICE_OK();
    $('[data-a="voice"]').textContent = P.engine === 'live' && LIVE_OK && !liveBroken ? '🎙 Voice (live)' : '🎙 Voice';
    $('.tpeng').hidden = !(P.mode === 'voice' && SR && LIVE_OK);
    el.querySelectorAll('[data-eng]').forEach(b => { const on = (b as HTMLElement).dataset.eng === P.engine; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    $('.tpspd').hidden = P.mode !== 'auto'; spd.value = String(P.speed);
    const pb = $('.tpplay'); pb.textContent = playing ? '❚❚' : '▶'; pb.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('[data-a="mirror"]').classList.toggle('on', P.mirror);
  }
  const setMode = (m: 'voice' | 'auto') => {
    if (m === 'voice' && !VOICE_OK()) { note('This browser can’t listen by itself. Sign in to use live voice.', 9000); return; }
    if (P.mode === m) return;
    P.mode = m; savePrefs(); ui();
    if (!playing) return;
    if (m === 'voice') { listenStop(); listenStart(); note('🎙 Listening again from here.', 2500); } else { listenStop(); last = 0; }
  };

  // ---------- input ----------
  el.addEventListener('click', e => {
    const t = e.target as HTMLElement, a = (t.closest('[data-a]') as HTMLElement)?.dataset.a;
    if (a === 'close') return close();
    if (a === 'play') return toggle();
    if (a === 'voice' || a === 'auto') return setMode(a);
    const eg = (t.closest('[data-eng]') as HTMLElement)?.dataset.eng as Engine;
    if (eg) { if (eg === P.engine) return; if (eg === 'live') liveBroken = ''; P.engine = eg; savePrefs(); ui(); if (playing || countT) { listenStop(); listenStart(); note(eg === 'live' ? '🎙 Live voice: connecting…' : '🎙 Browser listening', 2500); } return; }
    if (a === 'smaller' || a === 'bigger') { P.size = Math.max(24, Math.min(96, P.size + (a === 'bigger' ? 4 : -4))); savePrefs(); layout(); return; }
    if (a === 'mirror') { P.mirror = !P.mirror; savePrefs(); layout(); ui(); return; }
    if (a === 'restart') { pause(); spent = 0; $('.tptime').textContent = '~' + mmss(est); setCur(0); fol.pos = 0; view.scrollTop = 0; return; }
    const op = (t.closest('.tpout [data-p]') as HTMLElement)?.dataset.p;
    if (op != null) { const k = parKey[+op] ?? 0; setCur(k); fol.pos = k; target = scrollForKey(k); lastMove = Date.now(); hinted = false; return; }
    if (t.closest('.tpbar,.tptop,.tpnote')) return;
    // tap the words: paused, a word starts reading from there; playing, it pauses
    const w = t.closest('.w') as HTMLElement;
    // listening: a tapped word is where you are now (keeps listening)
    if (playing && P.mode === 'voice' && w) { const si = +w.dataset.i; let k = spanOfKey.findIndex(x => x >= si); if (k < 0) k = keyOf.length; setCur(k); fol.pos = k; target = scrollForKey(k); lastMove = Date.now(); hinted = false; note('', 0); return; }
    if (!playing && !countT && w) { const si = +w.dataset.i; let k = spanOfKey.findIndex(x => x >= si); if (k < 0) k = keyOf.length; setCur(k); fol.pos = k; target = scrollForKey(k); return; }
    toggle();
  });
  spd.addEventListener('input', () => { P.speed = +spd.value; savePrefs(); });
  // while paused, scroll by hand to find your place; the lit words follow the reading line
  view.addEventListener('scroll', () => { if (!playing && target < 0) { const k = keyAtLine(); if (Math.abs(topOfKey(k) - topOfKey(cur)) > 5) { setCur(k); fol.pos = k; } } }, { passive: true });
  const key = (e: KeyboardEvent) => {
    if (closed || (e.target as HTMLElement)?.closest?.('input,textarea') && e.key !== 'Escape') return;
    // the teleprompter is the top layer: keys it uses go no further (not to Make content or the note behind it)
    if (['Escape', ' ', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'm', 'M'].includes(e.key) || e.code === 'Space') e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (P.mode === 'auto') { e.preventDefault(); P.speed = Math.max(10, Math.min(160, P.speed + (e.key === 'ArrowUp' ? 5 : -5))); spd.value = String(P.speed); savePrefs(); } }
    else if (e.key === '+' || e.key === '=') { P.size = Math.min(96, P.size + 4); savePrefs(); layout(); }
    else if (e.key === '-') { P.size = Math.max(24, P.size - 4); savePrefs(); layout(); }
    else if (e.key === 'm' || e.key === 'M') { P.mirror = !P.mirror; savePrefs(); layout(); ui(); }
  };
  window.addEventListener('keydown', key, true); // window capture runs before the note's and the sheet's document listeners
  const onResize = () => layout();
  addEventListener('resize', onResize);
  // leaving the app (or locking the phone) pauses, which turns the mic off; ▶ carries on from the same place
  const onVis = () => { if (document.visibilityState === 'hidden' && (playing || countT)) { pause(); note('Paused while you were away. Press ▶ to carry on.', 6000); } else if (document.visibilityState === 'visible' && playing) keepAwake(); };
  const onHide = () => { if (playing || countT) pause(); };
  addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onVis);

  function close() {
    if (closed) return; closed = true; pause();
    cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVis); removeEventListener('pagehide', onHide);
    listenStop(); el.remove(); document.documentElement.classList.remove('tpon'); open = null;
  }
  open = close;

  ui(); layout(false); setCur(0); raf = requestAnimationFrame(tick); view.focus({ preventScroll: true });
  if (!SR && !LIVE_OK) note('This browser can’t listen, so it scrolls steadily. Pick a speed and press ▶. Sign in for live voice.', 9000);
  else note('Press ▶ (or Space). After 3-2-1, read at your own pace and the words follow your voice.', 6000);
  return close;
}
