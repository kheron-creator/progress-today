// Gentle nudges: one small card at a time in the bottom corner. They never cover a dialog, never stop the sound, and stay apart.
// - Guests: make a free account (switch "nudge_signup"), first after 15 minutes of listening, then now and then.
// - Listening time just short of a round number today: one more minute (switch "nudge_milestone").
// - Enjoying a track: share it with someone (switch "nudge_share").
import { track } from './analytics';
import { LAUNCH, LIVE, shown } from './flags';

type Opts = {
  audio: HTMLAudioElement;
  getCur: () => { id: string; title: string } | null;
  isGuest: () => boolean;
  signUp: string; // the sign-up page's address
  todaySecs: () => number;
  /** Seconds heard per track, ever. */
  heard: () => Record<string, number>;
  /** One of the six pillar tracks. */
  isPillar: (id: string) => boolean;
  isLoved: (id: string) => boolean;
  openShare: () => void;
};
type Card = { kind: string; title: string; text: string; go: string; run: () => void };

const FIRST_SIGNUP = 15 * 60, NEXT_SIGNUP = 25 * 60, APART = 6 * 60e3, SHARE_AFTER = 4 * 60, SHARE_EVERY = 2 * 864e5, CLOSE = 10 * 60;
const MARKS = [5, 10, 15, 20, 30, 40, 50, 60, 90, 120, 180]; // minutes in a day
const num = (k: string) => +(localStorage.getItem(k) || 0), keep = (k: string, v: number | string) => { try { localStorage.setItem(k, String(v)); } catch {} };
// a preview in launch mode is where staging shows what guests see, so nudges run there too
const on = (key: string) => (LAUNCH && !LIVE) || shown(key);
const WHY = [
  ['Listen uninterrupted', 'Create an account so you can listen uninterrupted. It’s free.'],
  ['Keep your listening time', 'Create a free account and every minute you listen is saved, on all your devices.'],
  ['Make your own playlists', 'Create a free account to put the tracks you love in your own order.'],
];

export function initNudges({ audio, getCur, isGuest, signUp, todaySecs, heard, isPillar, isLoved, openShare }: Opts) {
  let box: HTMLElement | null = null, last = 0, here = 0, hereId = '', finished = false;
  const close = () => { box?.remove(); box = null; };
  const busy = () => !!box || document.hidden || !!document.querySelector('.cv.open:not(.docked), .tiphint.in, #vFull:not([hidden]), #reader:not([hidden]), #blackout:not([hidden])');

  function show(c: Card) {
    last = Date.now(); track('Memo Pad: Saw Nudge', { kind: c.kind });
    box = document.createElement('div'); box.className = 'nudge'; box.setAttribute('role', 'status');
    box.innerHTML = '<button type="button" class="nx" aria-label="Close">✕</button><b></b><p></p><button type="button" class="ngo"></button>';
    box.querySelector('b').textContent = c.title; box.querySelector('p').textContent = c.text;
    const go = box.querySelector<HTMLElement>('.ngo'); go.textContent = c.go;
    go.onclick = () => { track('Memo Pad: Followed Nudge', { kind: c.kind }); close(); c.run(); };
    box.querySelector<HTMLElement>('.nx').onclick = close;
    document.body.appendChild(box); const mine = box; requestAnimationFrame(() => mine.classList.add('in'));
    setTimeout(() => { if (box === mine && !mine.matches(':hover,:focus-within')) close(); }, 20000);
  }

  function signup(): Card | null {
    if (!isGuest() || !on('nudge_signup')) return null;
    const n = num('mp.nd.su'), at = n ? num('mp.nd.suAt') + NEXT_SIGNUP : FIRST_SIGNUP; if (num('mp.nd.guest') < at) return null;
    keep('mp.nd.su', n + 1); keep('mp.nd.suAt', num('mp.nd.guest')); const [title, text] = WHY[n % WHY.length];
    return { kind: 'sign up', title, text, go: 'Create a free account', run: () => { location.href = signUp; } };
  }
  function milestone(): Card | null {
    if (!on('nudge_milestone')) return null;
    const s = todaySecs(), m = MARKS.find(x => s >= (x - 1) * 60 && s < x * 60 - 5); if (!m) return null;
    const key = `${new Date().toDateString()}:${m}`; if (localStorage.getItem('mp.nd.mark') === key) return null; keep('mp.nd.mark', key);
    return { kind: 'milestone', title: `${m - 1} minutes today`, text: `One more minute gets you to ${m}.`, go: audio.paused ? 'Keep listening' : 'I’m in', run: () => { if (audio.paused) audio.play().catch(() => {}); } };
  }
  function share(): Card | null {
    const c = getCur(); if (!c || !on('nudge_share') || Date.now() - num('mp.nd.share') < SHARE_EVERY) return null;
    if (!finished && here < SHARE_AFTER && !(isLoved(c.id) && here > 60)) return null;
    keep('mp.nd.share', Date.now()); finished = false;
    const H = heard(), pillars = Object.keys(H).filter(isPillar), all = pillars.reduce((s, id) => s + H[id], 0);
    const text = isPillar(c.id) && H[c.id] >= CLOSE && H[c.id] >= all * 0.5 && pillars.length > 1 ? 'This one seems close to your heart. Maybe someone you know can relate.'
      : !isGuest() ? 'Together we want to reach 100 people. Share this with somebody.'
      : 'If a friend is having a difficult time, this could be what they need to hear today.';
    return { kind: 'share', title: 'Know someone who needs this?', text, go: 'Share this track', run: openShare };
  }

  audio.addEventListener('ended', () => { finished = here > 60; });
  let was = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = Math.min(5, (now - was) / 1000); was = now;
    const id = getCur()?.id || ''; if (id !== hereId) { hereId = id; here = 0; }
    if (!audio.paused) { here += dt; if (isGuest()) keep('mp.nd.guest', num('mp.nd.guest') + dt); }
    if (busy()) return;
    // the round number only makes sense in that minute, so it doesn't wait its turn; the others keep their distance
    const c = (here > 5 || finished ? milestone() : null) || (Date.now() - last > APART ? signup() || share() : null);
    if (c) show(c);
  }, 2000);
}
