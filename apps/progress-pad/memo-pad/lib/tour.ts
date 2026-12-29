// Welcome tips after sign-up (switch "tour"): five quick tips that show what MemoPad can do, one straight after the other.
// They start as soon as MemoPad opens. Only new accounts see them, never guests. Progress is kept on this device, per account.
import { track } from './analytics';

const NEW_FOR = 30 * 864e5, FIRST = 1200, NEXT = 250, AGAIN = 700;
const has = (sel: string) => !!document.querySelector<HTMLElement>(sel)?.offsetWidth;
const pick = (...sels: string[]) => sels.find(has) || '';
// el: what the tip points at ('' = not on this screen, so the tip is skipped)
const STEPS: { el: () => string; say: () => [string, string] }[] = [
  { el: () => pick('#dkPlay', '#play'), say: () => ['Press play', 'Your affirmation and a beat play together. Tap a record to bring the voice or the beat in or out.'] },
  { el: () => pick('#mixTab', '#beatBtn', '#setBtn'), say: () => ['Make it your sound', 'Pick a genre and a beat, turn it up or down, and set your speed.'] },
  { el: () => pick('#vizSub'), say: () => ['Read along', 'Tap Captions to follow every word, or Listen time to watch your minutes grow.'] },
  { el: () => pick('#sideTabs [data-st="notes"]'), say: () => ['Catch the lines that hit', 'Open Notes and write while you listen.'] },
  { el: () => (innerWidth > 1180 ? '.libtitle' : pick('#moreBtn')), say: () => ['Build your own playlist', 'Love the tracks that speak to you and put them in your own order.'] },
];

let started = false;
export function startTour(user: { id: string; created_at?: string }) {
  if (started || !(Date.now() - Date.parse(user.created_at || '') < NEW_FOR)) return; started = true;
  const key = 'mp.tour2.' + user.id, next = () => +(localStorage.getItem(key) || 0);
  if (+(localStorage.getItem('mp.tour.' + user.id) || 0) >= 4) return; // finished or skipped the older tips
  let box: HTMLElement | null = null, at: Element | null = null;

  // the thing the tip is about must be on screen with nothing over it (a dialog, the open list, full screen)
  const clear = (el: Element | null) => {
    if (!el || document.hidden || document.querySelector('.cv.open:not(.docked), .pop.open, .tiphint.in:not(.tour)')) return false;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!r.width || y < 0 || y > innerHeight) return false;
    const top = document.elementFromPoint(x, y); return !!top && (el.contains(top) || !!box?.contains(top));
  };
  function place() {
    if (!box || !at) return; if (!clear(at)) { box.hidden = true; return; } box.hidden = false;
    const r = at.getBoundingClientRect(), b = box.getBoundingClientRect(), below = r.top < b.height + 24;
    const left = Math.max(10, Math.min(innerWidth - b.width - 10, r.left + r.width / 2 - b.width / 2));
    box.style.left = left + 'px'; box.style.top = (below ? r.bottom + 12 : r.top - b.height - 12) + 'px';
    (box.querySelector('.tharrow') as HTMLElement).style.left = Math.max(14, Math.min(b.width - 14, r.left + r.width / 2 - left)) + 'px';
    box.classList.toggle('below', below); box.classList.toggle('above', !below);
  }
  const watch = window.setInterval(place, 400); // follows its target, and steps aside while something covers it
  function end(to: number) { localStorage.setItem(key, String(to)); box?.remove(); box = at = null; if (to >= STEPS.length) clearInterval(watch); }
  function show() {
    const i = next(); if (i >= STEPS.length) { clearInterval(watch); return; }
    const sel = STEPS[i].el(); if (!sel && !document.querySelector('.cv.open:not(.docked)')) { end(i + 1); show(); return; }
    const el = sel ? document.querySelector(sel) : null; if (!clear(el)) { setTimeout(show, AGAIN); return; }
    at = el; box = document.createElement('div'); box.className = 'tiphint tour'; box.setAttribute('role', 'status');
    STEPS[i].say().forEach((x, n) => { const p = document.createElement(n ? 'p' : 'b'); p.textContent = x; box.appendChild(p); });
    box.insertAdjacentHTML('beforeend', `<div class="touract"><small>${i + 1} of ${STEPS.length}</small><button type="button" class="tskip">Skip tips</button><button type="button" class="tgo">${i + 1 >= STEPS.length ? 'Start listening' : 'Next'}</button></div><i class="tharrow"></i>`);
    (box.querySelector('.tskip') as HTMLElement).onclick = () => { track('Welcome Tips Skipped', { step: i + 1 }); end(STEPS.length); };
    (box.querySelector('.tgo') as HTMLElement).onclick = () => { if (i + 1 >= STEPS.length) track('Welcome Tips Finished'); end(i + 1); setTimeout(show, NEXT); };
    document.body.appendChild(box); place(); requestAnimationFrame(() => box?.classList.add('in'));
    track('Welcome Tip Seen', { step: i + 1 });
  }
  if (next() >= STEPS.length) clearInterval(watch); else setTimeout(show, FIRST);
}
