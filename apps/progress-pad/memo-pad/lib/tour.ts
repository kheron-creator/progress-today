// Welcome tips after sign-up (switch "tour"): four small tips that walk the app from left to right.
// They come one at a time and spread out: at most two in a visit, the rest on later visits.
// Only new accounts see them, never guests. Progress is kept on this device, per account.
import { track } from './analytics';

const NEW_FOR = 30 * 864e5, PER_VISIT = 2, FIRST = 6e3, GAP = 60e3, VISIT = 'mp.tourVisit';
const phone = () => innerWidth <= 820;
const shows = (id: string) => !!document.querySelector<HTMLElement>(id)?.offsetWidth; // the buttons under the players can be hidden (switch "lane_btns")
const STEPS: { el: () => string; say: () => string[] }[] = [
  { el: () => (innerWidth > 1180 ? '.libtitle' : '#moreBtn'), say: () => ['Here are your affirmations.'] },
  { el: () => (document.body.classList.contains('lanes') ? '#lanes' : '#play'), say: () => document.body.classList.contains('lanes')
    ? ['Voice: This is where you play your affirmation.', 'Beat: This is where you play your beat.'] : ['This is where you play your affirmation.'] },
  { el: () => (shows('#setBtn') ? '#setBtn' : '#mixTab'), say: () => [shows('#setBtn') ? 'Adjust the speed to your liking here.' : 'Adjust the speed to your liking here, in the Mix tab.'] },
  { el: () => (phone() && shows('#beatBtn') ? '#beatBtn' : '#mixTab'), say: () => [`Here’s ${phone() && shows('#beatBtn') ? 'Mix' : 'the Mix tab'}, where you can explore beat options, run a beat on loop or shuffle them.`] },
];

let started = false;
export function startTour(user: { id: string; created_at?: string }) {
  if (started || !(Date.now() - Date.parse(user.created_at || '') < NEW_FOR)) return; started = true;
  const key = 'mp.tour.' + user.id, next = () => +(localStorage.getItem(key) || 0), inVisit = () => +(sessionStorage.getItem(VISIT) || 0);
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
    const i = next(); if (i >= STEPS.length || inVisit() >= PER_VISIT) { clearInterval(watch); return; }
    const el = document.querySelector(STEPS[i].el()); if (!clear(el)) { setTimeout(show, 3000); return; }
    at = el; box = document.createElement('div'); box.className = 'tiphint tour'; box.setAttribute('role', 'status');
    STEPS[i].say().forEach(x => { const p = document.createElement('p'); p.textContent = x; box.appendChild(p); });
    box.insertAdjacentHTML('beforeend', `<div class="touract"><small>${i + 1} of ${STEPS.length}</small><button type="button" class="tskip">Skip tips</button><button type="button" class="tgo">Got it</button></div><i class="tharrow"></i>`);
    (box.querySelector('.tskip') as HTMLElement).onclick = () => { track('Welcome Tips Skipped', { step: i + 1 }); end(STEPS.length); };
    (box.querySelector('.tgo') as HTMLElement).onclick = () => { if (i + 1 >= STEPS.length) track('Welcome Tips Finished'); end(i + 1); setTimeout(show, GAP); };
    document.body.appendChild(box); place(); requestAnimationFrame(() => box?.classList.add('in'));
    sessionStorage.setItem(VISIT, String(inVisit() + 1)); track('Welcome Tip Seen', { step: i + 1 });
  }
  if (next() >= STEPS.length) clearInterval(watch); else setTimeout(show, FIRST);
}
