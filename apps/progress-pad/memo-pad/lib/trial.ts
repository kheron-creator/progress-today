// Free trial (prompt 3a): a guest gets every feature for a set number of minutes of ACTIVE use
// (the voice playing, or a tap/scroll/key in the last minute, with the tab in view), then a sign-up prompt.
// The count lives in localStorage under a generated device id, so a refresh doesn't reset it.
// Signed-in people never see any of this.
import { track } from './analytics';

const DEV = 'mp.dev', IDLE_MS = 60_000;
export const TRIAL_MINUTES_DEFAULT = 10;

type State = { used: number; started?: boolean; ended?: boolean };
const devId = () => {
  let d = localStorage.getItem(DEV);
  if (!d) { d = (crypto as any).randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(DEV, d); }
  return d;
};
const key = () => 'mp.trial.' + devId();
function read(): State { try { return JSON.parse(localStorage.getItem(key())) || { used: 0 }; } catch { return { used: 0 }; } }
let st: State = { used: 0 }, opts: TrialOpts | null = null, lastInput = 0, timer: any = 0;
const save = () => { try { localStorage.setItem(key(), JSON.stringify(st)); } catch {} };

type TrialOpts = {
  audio: HTMLAudioElement;
  isGuest: () => boolean;
  enabled: () => boolean; // the switch
  minutes: () => number; // the config value
  onEnd: () => void; // fade, pause and show the prompt
};

/** true while a guest is inside the free minutes: everything works and nothing mentions sign-up */
export const trialOn = () => !!opts && opts.isGuest() && opts.enabled() && !st.ended;
/** true once this device's free minutes are used up */
export const trialOver = () => !!opts && opts.isGuest() && opts.enabled() && !!st.ended;
export const trialLeft = () => (opts ? Math.max(0, opts.minutes() * 60 - st.used) : 0);

function tick() {
  if (!opts || !trialOn()) return;
  const active = document.visibilityState === 'visible' && (!opts.audio.paused || Date.now() - lastInput < IDLE_MS);
  if (!active) return;
  if (!st.started) { st.started = true; save(); track('trial_start', { minutes: opts.minutes() }); }
  st.used++;
  if (st.used % 5 === 0) save();
  if (st.used >= opts.minutes() * 60) { st.ended = true; save(); opts.onEnd(); }
}

export function initTrial(o: TrialOpts) {
  opts = o; st = read();
  const poke = () => { lastInput = Date.now(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, poke, { passive: true, capture: true }));
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', save);
  clearInterval(timer); timer = setInterval(tick, 1000);
  // a lowered length (or the switch flipped back on) after the time ran out still ends straight away
  if (trialOn() && st.used >= o.minutes() * 60) { st.ended = true; save(); }
}

/** fade the voice out over a couple of seconds, then pause (the beat follows the voice's pause) */
export function fadeAndPause(audio: HTMLAudioElement, ms = 2500): Promise<void> {
  return new Promise(res => {
    if (audio.paused) return res();
    const v0 = audio.volume, t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = Math.max(0, v0 * (1 - k));
      if (k < 1) requestAnimationFrame(step); else { audio.pause(); audio.volume = v0; res(); }
    };
    requestAnimationFrame(step);
  });
}

// ---------- carry-over: what a guest made on this device moves into their new account ----------
const GUEST_KEYS = ['mp.favs', 'mp.favch', 'mp.playlists', 'mp.stats', 'mp.recent'];
function merge(a: any, b: any): any {
  if (a == null) return b;
  if (b == null) return a;
  if (Array.isArray(a) && Array.isArray(b)) { const seen = new Set(a.map(x => JSON.stringify(x))); return [...a, ...b.filter(x => !seen.has(JSON.stringify(x)))]; }
  if (typeof a === 'object' && typeof b === 'object') { const o = { ...a }; for (const k of Object.keys(b)) o[k] = merge(a[k], b[k]); return o; }
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  return a;
}
/** call before the account's own lists load. Returns true if anything moved. */
export function carryGuestData(userId: string): boolean {
  let moved = false;
  for (const k of GUEST_KEYS) {
    const g = localStorage.getItem(k + '.guest'); if (!g) continue;
    try {
      const mine = localStorage.getItem(k + '.' + userId);
      localStorage.setItem(k + '.' + userId, JSON.stringify(merge(mine ? JSON.parse(mine) : null, JSON.parse(g))));
      localStorage.removeItem(k + '.guest'); moved = true;
    } catch {}
  }
  return moved;
}
