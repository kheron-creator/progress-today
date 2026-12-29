// The switches page (/memo-pad/flags): Kheron picks where each MemoPad feature is on: staging, production, both or nowhere,
// or "locks" it on this site (a blurred preview with a lock). Changes reach people on their next page refresh.
//
// Each site only lets its own signed-in admins save its switches. So this page saves this site's half straight away, and
// opens the other site's Switches page for its half (?apply=<feature>:<state>), where the admin presses one button to confirm.
// Nothing is ever changed by the address alone.
import { MEMO_AUTH, withMemoNext } from '@/lib/auth/memo-next';
import { supabase } from './cloud';
import { HOME } from './base';
import { HERE, THERE, SITES, STARTS, readSwitches, type Site } from './sites';
import { FLAGS, override, loadFlags, isAdmin, saveFlag, resetFlag, setting, launchTracks, LAUNCH_TRACKS_DEFAULT, setAsUser, type FlagDef, type FlagState } from './flags';

const app = document.getElementById('ffApp');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
type Where = 'off' | Site | 'both';
const WHERE: [Where, string][] = [['staging', 'Staging'], ['production', 'Production'], ['both', 'Both'], ['off', 'Off']];
let there: Record<string, string> | null = null; // the other site's switches (null: couldn't be read)
const original = (site: Site, f: FlagDef): FlagState => STARTS[site][f.key] || (site === 'production' ? f.launch : f.staging || 'on');
const stateOn = (site: Site, f: FlagDef) => ((site === HERE ? override(f.key) : there?.[f.key]) || original(site, f)) as FlagState;
const whereOf = (f: FlagDef): Where => { const s = stateOn('staging', f) === 'on', p = stateOn('production', f) === 'on'; return s && p ? 'both' : s ? 'staging' : p ? 'production' : 'off'; };
const wanted = (w: Where, site: Site) => w === 'both' || w === site;

// ---------- sent here by the other site's Switches page ----------
const ask = (() => {
  const [key, state] = (new URLSearchParams(location.search).get('apply') || '').split(':'); if (!key) return null;
  return { f: FLAGS.find(x => x.key === key), state: (state === 'on' ? 'on' : 'off') as FlagState, done: '' };
})();
function askBox() {
  if (!ask) return '';
  const site = `<b>${SITES[HERE].name}</b>`;
  if (ask.done) return `<section class="ffask"><p>${ask.done}</p></section>`;
  if (!ask.f) return `<section class="ffask"><p>${site} doesn't have this feature yet. It arrives there with the next release, and then you can turn it on.</p></section>`;
  if (stateOn(HERE, ask.f) === ask.state) return `<section class="ffask"><p>"${esc(ask.f.name)}" is already ${ask.state} on ${site}. You can close this tab.</p></section>`;
  return `<section class="ffask"><p>Turn <b>${ask.state}</b> on ${site}: "${esc(ask.f.name)}"?</p><button type="button" class="ffsave" id="ffApply">Turn ${ask.state} on ${SITES[HERE].name}</button></section>`;
}
let busy = '';
let titles: Record<string, string> = {};

function say(t: string) { app.innerHTML = `<p class="ffmsg">${t}</p>`; }

async function start() {
  if (!supabase) return say('MemoPad is not set up on this site.');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.replace(withMemoNext(MEMO_AUTH.signin, '/memo-pad/flags' + location.search)); return; }
  await loadFlags(session.user.id);
  // anyone who isn't an admin gets the plain "not found" answer, so the page gives nothing away
  if (!isAdmin()) return say('Page not found. <a href="' + HOME + '">Back to MemoPad</a>');
  const { data } = await supabase.from('memopad_memos').select('id,title').in('id', [...new Set([...launchTracks(), ...LAUNCH_TRACKS_DEFAULT])]);
  (data || []).forEach(r => { titles[r.id] = r.title; });
  there = await readSwitches(THERE);
  render();
}
// back from confirming on the other site: show what it says now
addEventListener('focus', async () => { if (!isAdmin()) return; there = await readSwitches(THERE); render(); });

function render() {
  const groups = [...new Set(FLAGS.map(f => f.where))];
  const asUser = localStorage.getItem('mp.asUser') === '1';
  const speeds = setting<Record<string, number>>('track_speeds', {}) || {};
  app.innerHTML = `
    <header class="ffhd"><a href="${HOME}" class="ffback">‹ MemoPad</a><h1>Switches</h1>
      <p>Only admins can see this page. Pick where each feature is on. People see a change on their next refresh.</p>
      <p>You are on <b>${SITES[HERE].name}</b>. A change to ${SITES[THERE].name} opens its own Switches page, where you press one button to confirm.${there ? '' : ` <span class="ffbad">${SITES[THERE].name}'s switches couldn't be read just now, so its original settings are shown.</span>`}</p>
      <label class="ffas"><input type="checkbox" id="ffAs" ${asUser ? 'checked' : ''}> See MemoPad as a user (hides your Share switch and this link)</label></header>
    ${askBox()}
    ${groups.map(g => `<section><h2>${esc(g)}</h2>${FLAGS.filter(f => f.where === g).map(f => {
      const w = whereOf(f), locked = (['staging', 'production'] as Site[]).filter(x => stateOn(x, f) === 'locked'), lockedHere = stateOn(HERE, f) === 'locked';
      const notes = [locked.length ? `Locked on ${locked.join(' and ')}` : '', override(f.key) ? `Changed on ${HERE} · originally ${original(HERE, f)} <button type="button" class="fflnk" data-reset="${f.key}">use original</button>` : ''].filter(Boolean);
      return `<div class="ffrow${busy === f.key ? ' busy' : ''}"><div class="ffname"><b>${esc(f.name)}</b><small>${[...notes, `<button type="button" class="fflnk" data-lock="${f.key}">${lockedHere ? 'Unlock' : 'Lock'} on ${HERE}</button>`].join(' · ')}</small></div>
        <div class="ffseg" role="group" aria-label="${esc(f.name)}: where it is on">${WHERE.map(([v, l]) => `<button type="button" data-k="${f.key}" data-v="${v}" class="${w === v ? 'on ' + (v === 'off' ? 'off' : 'on') : ''}" aria-pressed="${w === v}">${l}</button>`).join('')}</div></div>`;
    }).join('')}</section>`).join('')}
    <section><h2>Captions look</h2><p class="ffnote">The look people see first. With "Caption options under the captions" off, everyone sees this one.</p>
      <label class="ffspd">Look <select id="ffCapLook">${[['drift', 'Lyric drift'], ['card', 'Card and counter'], ['glow', 'Glow ring']].map(([v, l]) => `<option value="${v}" ${String(setting('cap_look', 'drift')) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
    <section><h2>Free trial</h2><p class="ffnote">How many minutes of active listening a guest gets before the sign-up prompt. They finish the chapter they're on first.</p>
      <label class="ffspd">Minutes <input type="number" id="ffTrialMin" min="1" max="120" value="${esc(String(setting<number>('trial_minutes', 10)))}"></label>
      <button type="button" class="ffsave" id="ffTrialSave">Save the trial length</button></section>
    <section><h2>Launch playlist</h2><p class="ffnote">The tracks people see when "All shared tracks" is off, in this order. They must be shared (and public, for guests). Best speed is used each time the track starts.</p>
      ${launchTracks().map((id, i) => `<div class="ffrow"><div class="ffname"><b>${i + 1}. ${esc(titles[id] || 'Unknown track')}</b><small>${esc(id)}</small></div>
        <label class="ffspd">Best speed <select data-speed="${id}">${['', '0.8', '0.85', '0.9', '0.95', '1', '1.1'].map(v => `<option value="${v}" ${String(speeds[id] ?? '') === v ? 'selected' : ''}>${v ? v + '×' : 'auto'}</option>`).join('')}</select></label></div>`).join('')}
      <label class="fflist">Track ids, one per line<textarea id="ffTracks" rows="6">${esc(launchTracks().join('\n'))}</textarea></label>
      <button type="button" class="ffsave" id="ffTracksSave">Save the playlist</button></section>
    <p class="ffmsg" id="ffSaid"></p>`;
}

function said(t: string, bad = false) { const el = document.getElementById('ffSaid'); if (el) { el.textContent = t; el.className = 'ffmsg' + (bad ? ' bad' : ''); } }

app.addEventListener('click', async e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  try {
    if (b.dataset.k) {
      const f = FLAGS.find(x => x.key === b.dataset.k), w = b.dataset.v as Where, on = (site: Site) => stateOn(site, f) === 'on';
      const here = on(HERE) !== wanted(w, HERE), other = on(THERE) !== wanted(w, THERE);
      // opened inside the tap, so the browser doesn't block it
      if (other) window.open(`${SITES[THERE].url}${HOME}/flags?apply=${f.key}:${wanted(w, THERE) ? 'on' : 'off'}`, '_blank', 'noopener');
      if (here) { busy = f.key; render(); await saveFlag(f.key, wanted(w, HERE) ? 'on' : 'off'); busy = ''; render(); }
      said(other ? `${here ? `Saved on ${HERE}. ` : ''}Confirm the ${THERE} part in the tab that just opened.` : here ? 'Saved. People see it on their next refresh.' : 'Nothing to change.');
    }
    else if (b.dataset.lock) { const f = FLAGS.find(x => x.key === b.dataset.lock); await saveFlag(f.key, stateOn(HERE, f) === 'locked' ? 'off' : 'locked'); render(); said(`Saved on ${HERE}.`); }
    else if (b.id === 'ffApply') { b.disabled = true; await saveFlag(ask.f.key, ask.state); ask.done = `Done. It's ${ask.state} on <b>${SITES[HERE].name}</b>. You can close this tab.`; history.replaceState(null, '', location.pathname); render(); }
    else if (b.dataset.reset) { await resetFlag(b.dataset.reset); render(); said(`Back to the original on ${HERE}.`); }
    else if (b.id === 'ffTrialSave') {
      const m = Math.round(+(document.getElementById('ffTrialMin') as HTMLInputElement).value);
      if (!(m >= 1 && m <= 120)) return said('Pick between 1 and 120 minutes.', true);
      await saveFlag('trial_minutes', 'on', m); said(`Free trial is now ${m} minutes.`);
    }
    else if (b.id === 'ffTracksSave') {
      const ids = (document.getElementById('ffTracks') as HTMLTextAreaElement).value.split(/\s+/).map(x => x.trim()).filter(x => /^[0-9a-f-]{36}$/i.test(x));
      if (!ids.length) return said('Add at least one track id.', true);
      await saveFlag('launch_tracks', 'on', ids); await start(); said('Playlist saved.');
    }
  } catch (err) { busy = ''; render(); said('Could not save: ' + ((err as Error).message || err), true); }
});
app.addEventListener('change', async e => {
  const t = e.target as HTMLInputElement & HTMLSelectElement;
  if (t.id === 'ffAs') { setAsUser(t.checked); said(t.checked ? 'MemoPad now shows you what users see.' : 'Your admin tools are back.'); return; }
  if (t.id === 'ffCapLook') { try { await saveFlag('cap_look', 'on', t.value); said('Captions look saved.'); } catch (err) { said('Could not save: ' + ((err as Error).message || err), true); } return; }
  if (t.dataset.speed) {
    const m = { ...(setting<Record<string, number>>('track_speeds', {}) || {}) };
    if (t.value) m[t.dataset.speed] = +t.value; else delete m[t.dataset.speed];
    try { await saveFlag('track_speeds', 'on', m); said('Best speed saved.'); } catch (err) { said('Could not save: ' + ((err as Error).message || err), true); }
  }
});

start();
