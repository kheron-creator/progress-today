// The switches page (/memo-pad/flags): Kheron turns each MemoPad feature on, off or "locked" (a blurred preview
// with a lock) for everyone on this site. Changes reach people on their next page refresh.
import { MEMO_AUTH, withMemoNext } from '@/lib/auth/memo-next';
import { supabase } from './cloud';
import { HOME } from './base';
import { FLAGS, LIVE, LAUNCH, flag, defaultOf, override, loadFlags, isAdmin, saveFlag, resetFlag, setting, launchTracks, LAUNCH_TRACKS_DEFAULT, setAsUser, type FlagState } from './flags';

const app = document.getElementById('ffApp');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATES: [FlagState, string][] = [['on', 'On'], ['off', 'Off'], ['locked', 'Locked']];
let busy = '';
let titles: Record<string, string> = {};

function say(t: string) { app.innerHTML = `<p class="ffmsg">${t}</p>`; }

async function start() {
  if (!supabase) return say('MemoPad is not set up on this site.');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.replace(withMemoNext(MEMO_AUTH.signin, '/memo-pad/flags')); return; }
  await loadFlags(session.user.id);
  // anyone who isn't an admin gets the plain "not found" answer, so the page gives nothing away
  if (!isAdmin()) return say('Page not found. <a href="' + HOME + '">Back to MemoPad</a>');
  const { data } = await supabase.from('memopad_memos').select('id,title').in('id', [...new Set([...launchTracks(), ...LAUNCH_TRACKS_DEFAULT])]);
  (data || []).forEach(r => { titles[r.id] = r.title; });
  render();
}

function render() {
  const where = LIVE ? 'the live site' : LAUNCH ? 'this preview, in launch mode' : 'staging';
  const groups = [...new Set(FLAGS.map(f => f.where))];
  const asUser = localStorage.getItem('mp.asUser') === '1';
  const speeds = setting<Record<string, number>>('track_speeds', {}) || {};
  app.innerHTML = `
    <header class="ffhd"><a href="${HOME}" class="ffback">‹ MemoPad</a><h1>Switches</h1>
      <p>Only you can see this page. Each switch applies to everyone on <b>${where}</b> from their next refresh. <b>Locked</b> shows a blurred preview with a lock instead of hiding it.</p>
      <label class="ffas"><input type="checkbox" id="ffAs" ${asUser ? 'checked' : ''}> See MemoPad as a user (hides your Share switch and this link)</label></header>
    ${groups.map(g => `<section><h2>${esc(g)}</h2>${FLAGS.filter(f => f.where === g).map(f => {
      const s = flag(f.key), o = override(f.key);
      return `<div class="ffrow${busy === f.key ? ' busy' : ''}"><div class="ffname"><b>${esc(f.name)}</b><small>${o ? `Changed by you · default ${defaultOf(f)} <button type="button" class="fflnk" data-reset="${f.key}">use default</button>` : `Default for this site`}</small></div>
        <div class="ffseg" role="group" aria-label="${esc(f.name)}">${STATES.map(([v, l]) => `<button type="button" data-k="${f.key}" data-v="${v}" class="${s === v ? 'on ' + v : ''}" aria-pressed="${s === v}">${l}</button>`).join('')}</div></div>`;
    }).join('')}</section>`).join('')}
    <section><h2>Captions look</h2><p class="ffnote">The look people see first. With "Listeners can switch the captions look" off, everyone sees this one.</p>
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
    if (b.dataset.k) { busy = b.dataset.k; render(); await saveFlag(b.dataset.k, b.dataset.v as FlagState); busy = ''; render(); said('Saved. People see it on their next refresh.'); }
    else if (b.dataset.reset) { await resetFlag(b.dataset.reset); render(); said('Back to the default.'); }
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
