// Feature switches for MemoPad (the playlist launch, January 2027).
//
// Every feature that the launch hides is still in the code. Each one has a switch here, and the page
// marks its parts with data-ff="<key>" so one stylesheet rule hides them (or blurs them, "locked").
// Nothing is deleted, so a feature comes back by turning its switch on.
//
// Where the defaults come from:
// - The live site (the `production` branch) starts in launch mode: the simple playlist app.
// - Every other deploy (staging, previews, your computer) starts with everything on.
//   Add ?launch=1 to a preview link to see launch mode there, and ?launch=0 to go back.
// - Kheron's admin page (/memo-pad/flags) can override any switch. Overrides are saved in the
//   memopad_flags table of that site's own Supabase project, so production and staging keep their own.
//   Users pick up a change on their next page refresh.
//
// Because the defaults depend on where the site runs, not on the code, merging staging into
// production does not bring hidden features back.
import { supabase } from './cloud';

export type FlagState = 'on' | 'off' | 'locked';
export type FlagDef = { key: string; name: string; where: string; launch: FlagState; staging?: FlagState };

// launch = the default on the live site; staging = the default everywhere else (on, unless given)
export const FLAGS: FlagDef[] = [
  { key: 'side_notes', name: 'Notes tab', where: 'Right side', launch: 'off' },
  { key: 'note_content', name: 'Notes: "✦ Make content" (Claude turns a note into a script, reel, caption or LinkedIn post in your voice) and ▶ Teleprompter with voice scrolling', where: 'Note editor', launch: 'off' },
  { key: 'notes_soon', name: 'Notes tab with its "Coming soon" screen (only while the Notes tab is off)', where: 'Right side', launch: 'off', staging: 'off' },
  { key: 'side_pad', name: 'Pad tab', where: 'Right side', launch: 'off' },
  { key: 'create', name: 'Make your own affirmations (Reader, Play, add audio)', where: 'Left side', launch: 'off' },
  { key: 'edit_memo', name: 'Edit a memo (cut parts, remove silence, move chapter bars, record more)', where: 'Right side and ⋯ menu', launch: 'off' },
  { key: 'record_memo', name: 'Record a memo (speak into the mic, hear it back, save to My Affirmations)', where: 'Left side', launch: 'off' },
  { key: 'theme_tabs', name: 'Theme tabs (Confidence, Tasks, Mornings, Mindset, Gratitude)', where: 'Left side', launch: 'off' },
  { key: 'left_pp_link', name: '"Open Progress Pad" link', where: 'Left side', launch: 'off' },
  { key: 'recent_added', name: '"Recently added" filter', where: 'Left side', launch: 'off', staging: 'off' },
  { key: 'list_player', name: 'Small player inside the affirmations list (off: simple rows, a tap plays in the centre)', where: 'Left side', launch: 'off', staging: 'off' },
  { key: 'listen_ring', name: 'Listening ring (minutes today)', where: 'Left side', launch: 'on' },
  { key: 'sweep_pop', name: '"Pop out your Mind Sweep" icon', where: 'Header', launch: 'off' },
  { key: 'pp_icon', name: 'Progress Pad icon (and the logo opening the Pad)', where: 'Header', launch: 'off' },
  { key: 'play_count', name: 'Play count ("Played 3 times")', where: 'Centre', launch: 'off', staging: 'off' },
  { key: 'add_category', name: '"Add category" button', where: 'Centre', launch: 'off' },
  { key: 'share_memopad', name: '"Share to MemoPad" switch (admins always see it)', where: 'Centre', launch: 'off' },
  { key: 'pad_view', name: 'Pad tab', where: 'Centre', launch: 'off' },
  { key: 'pad_centre', name: 'Pad (with its tabs and Notes) in the centre on a computer (off: the centre is just the player; Notes and the Pad are in the right panel beside Chapters; phones keep the Pad in the centre)', where: 'Centre', launch: 'on', staging: 'off' },
  { key: 'view_waves', name: 'Waves view', where: 'Centre', launch: 'off' },
  { key: 'view_bars', name: 'Bars view', where: 'Centre', launch: 'off' },
  { key: 'view_captions', name: 'Captions view (the words, read along)', where: 'Centre', launch: 'on' },
  { key: 'lofi', name: 'Lofi scenes', where: 'Centre', launch: 'off', staging: 'off' },
  { key: 'transcribe', name: 'Transcribe: a "Make captions" button for your own memos, and new recordings and uploads make their captions by themselves', where: 'Centre', launch: 'off' },
  { key: 'voice_fx', name: 'Voice: vocal production for your own memos (Optimise voice and presets, a Logic-style EQ with low and high cut, even volume, quieter pauses; over the captions, the original is kept)', where: 'Centre', launch: 'off' },
  { key: 'transcript_btn', name: 'Transcript button', where: 'Centre, bottom left', launch: 'off' },
  { key: 'lanes', name: 'Voice and beat lanes (X3-2): two players under the main one, each with play, a waveform to drag and its own volume, plus Play both', where: 'Player', launch: 'on' },
  { key: 'lane_fold', name: '"Hide beat" button (folds the beat player away)', where: 'Player', launch: 'off', staging: 'off' },
  { key: 'lane_btns', name: 'Speed and Mix buttons under the two players (off: both are in the Mix tab)', where: 'Player', launch: 'off', staging: 'off' },
  { key: 'pl_edit_play', name: 'Play button inside Edit playlist', where: 'Playlists', launch: 'off', staging: 'off' },
  { key: 'pl_line', name: 'Playlist line under the title ("Playlist · name · 2 of 6" with ‹ › ✕)', where: 'Player', launch: 'off', staging: 'off' },
  { key: 'beat_chip', name: '"Add a beat" button under the player', where: 'Player', launch: 'on' },
  { key: 'old_tracks', name: 'All shared tracks (off: only the launch playlist)', where: 'Library', launch: 'off' },
  { key: 'youtube', name: 'YouTube beats, search and links', where: 'Beat panel', launch: 'off' },
  { key: 'make_beat', name: '"Make a beat" (AI beats)', where: 'Beat panel', launch: 'off' },
  { key: 'make_new', name: '"Make something new" button', where: 'Beat panel', launch: 'off' },
  { key: 'beat_playlists', name: 'Beat playlists and "New playlist"', where: 'Beat panel', launch: 'off' },
  { key: 'all_genres', name: 'Every beat genre (off: Hip hop, Afro, Gentle, Calm, in the simple Mix panel)', where: 'Beat panel', launch: 'off', staging: 'off' },
  { key: 'more_settings', name: '"More settings" (tips, colours, themes)', where: 'Beat panel', launch: 'off' },
  { key: 'guest_play', name: 'Play without an account (sign-up prompt with Skip)', where: 'Sign-up', launch: 'on' },
  { key: 'memo_ends', name: 'When a memo ends: play next, repeat memo, repeat chapter, shuffle, stop', where: 'Beat panel', launch: 'on' },
  { key: 'mix_sleep', name: 'Sleep timer', where: 'Beat panel', launch: 'off' },
  { key: 'own_beats', name: 'Your own genres and beats: rename, mute, archive or delete them just for yourself (Edit in Mix, and Settings)', where: 'Beat panel', launch: 'on' },
  { key: 'beat_mute', name: 'Mute a beat so the playlist skips it (🔊 on each beat in Mix)', where: 'Beat panel', launch: 'off' },
  { key: 'cap_looks', name: 'Caption options under the captions: Lyric drift, Card, Glow and ↻ timing (off: everyone sees the look picked below)', where: 'Player', launch: 'off' },
  { key: 'guest_trial', name: 'Free trial: guests get everything for a set time, then the sign-up prompt', where: 'Sign-up', launch: 'off', staging: 'off' },
  { key: 'trial_skip', name: '"Skip" on the sign-up prompt after the free trial (off: carrying on needs an account)', where: 'Sign-up', launch: 'off' },
  { key: 'nudge_signup', name: 'Gentle sign-up nudges for guests (after 15 minutes of listening, then now and then)', where: 'Nudges', launch: 'off' },
  { key: 'nudge_milestone', name: '"One more minute gets you to 10" when today is just short of a round number', where: 'Nudges', launch: 'off' },
  { key: 'nudge_share', name: '"Know someone who needs this?" when someone is enjoying a track', where: 'Nudges', launch: 'off' },
  { key: 'mix_chip', name: 'Mix chip under the two records, with the beat picked (opens the Mix tab)', where: 'Player', launch: 'on' },
  { key: 'track_drag', name: 'Drag the affirmations into your own order (⠿ in the list)', where: 'Left side', launch: 'on' },
  { key: 'tour', name: 'Welcome tips for new accounts (four small tips, spread over their first visits)', where: 'Help', launch: 'on' },
  { key: 'beta_notice', name: 'Beta tag beside the date, and "Captions out of sync?" under the captions', where: 'Help', launch: 'on' },
];

// The launch playlist: Kheron's six voice-only Staff Wellbeing tracks, Pillar 1 to 6 (production ids).
// The admin page can replace the list (setting "launch_tracks").
export const LAUNCH_TRACKS_DEFAULT = [
  '2aafca62-6d1b-4621-bb8e-5c4f2670fc3c',
  '64e3dcd8-4dc8-46a9-aa75-02db9f08e968',
  'bc1d6889-ee66-43cb-9af5-7dbe78684629',
  '5539e93d-5b8b-4cdf-89b1-5f13516c8630',
  '876b5cc1-abba-4297-96a5-dd99c8d586df',
  '03aec0ed-008a-4bd9-9449-2336ee510ca5',
];
export const LAUNCH_PLAYLIST_NAME = 'The Six Pillars of Personal Progression'; // Kheron 26 Dec

const CACHE = 'mp.flags';
const PREVIEW = 'mp.launchPreview';
const AS_USER = 'mp.asUser';

/** The live site is built from the production branch (set in next.config.ts). */
export const LIVE = process.env.NEXT_PUBLIC_MP_LAUNCH === '1';

function previewChoice() {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(location.search).get('launch');
  if (q === '1' || q === '0') { try { localStorage.setItem(PREVIEW, q); } catch {} }
  try { return localStorage.getItem(PREVIEW); } catch { return null; }
}

/** Launch mode: the simple playlist app. Always on the live site; on other sites only with ?launch=1. */
export const LAUNCH = LIVE || previewChoice() === '1';

type Stored = { flags: Record<string, FlagState>; settings: Record<string, unknown> };
let stored: Stored = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || { flags: {}, settings: {} }; } catch { return { flags: {}, settings: {} }; } })();
let admin = false;

export const defaultOf = (f: FlagDef): FlagState => (LAUNCH ? f.launch : f.staging || 'on');
/** A feature's state on this site: an admin override if there is one, otherwise the default. */
export function flag(key: string): FlagState {
  const f = FLAGS.find(x => x.key === key); if (!f) return 'on';
  const o = stored.flags[key];
  // on a preview in launch mode, the live site's defaults apply, so overrides made for staging don't mix in
  return o && (!LAUNCH || LIVE) ? o : defaultOf(f);
}
export const on = (key: string) => flag(key) === 'on';
export const shown = (key: string) => flag(key) !== 'off';
export function setting<T>(key: string, fallback: T): T { const v = stored.settings[key]; return (v === undefined || v === null ? fallback : v) as T; }
// small line under each launch title (Kheron 26 Dec: song titles, with the pillar underneath)
const PILLARS = ['Mentally', 'Emotionally', 'Professionally', 'Physically', 'Socially', 'Romantically'];
export const launchSub = (id: string) => { const i = launchTracks().indexOf(id); return i >= 0 && i < PILLARS.length ? `Pillar ${i + 1} · ${PILLARS[i]} · Progress Today` : ''; };
export const launchTracks = () => { const v = setting<string[]>('launch_tracks', LAUNCH_TRACKS_DEFAULT); return Array.isArray(v) && v.length ? v : LAUNCH_TRACKS_DEFAULT; };

/** Admins see the simple app too, with the Share switch and a link to the switches. "See it as a user" hides those. */
export const isAdmin = () => admin;
export const adminTools = () => admin && localStorage.getItem(AS_USER) !== '1';
export const setAsUser = (v: boolean) => { try { localStorage.setItem(AS_USER, v ? '1' : '0'); } catch {} };

// ---------- applying the switches to the page ----------
const LOCK_SVG = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round'%3E%3Crect x='5' y='11' width='14' height='9' rx='2'/%3E%3Cpath d='M8 11V8a4 4 0 0 1 8 0v3'/%3E%3C/svg%3E\")";
export function applyFlags() {
  if (typeof document === 'undefined') return;
  const css = FLAGS.map(f => {
    const s = flag(f.key), sel = `[data-ff~="${f.key}"]`;
    if (s === 'off') return `${sel}{display:none!important}`;
    if (s === 'locked') return `${sel}{position:relative;filter:blur(1.5px) saturate(.6);opacity:.55;pointer-events:none!important;user-select:none}${sel}::after{content:"";position:absolute;inset:0;margin:auto;width:18px;height:18px;background:${LOCK_SVG} center/contain no-repeat;filter:none}`;
    return '';
  }).join('');
  let el = document.getElementById('ffcss');
  if (!el) { el = document.createElement('style'); el.id = 'ffcss'; document.head.appendChild(el); }
  el.textContent = css;
  const R = document.documentElement;
  R.classList.toggle('launch', LAUNCH);
  R.classList.toggle('ffadmin', adminTools());
  FLAGS.forEach(f => R.classList.toggle('ffno-' + f.key, flag(f.key) === 'off'));
  try { window.dispatchEvent(new Event('mp:flags')); } catch {}
}
applyFlags();

/** Reads the switches saved for this site. Changes apply on the next refresh, as promised on the admin page. */
export async function loadFlags(userId?: string) {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('memopad_flags').select('key,state,value');
    if (!error && data) {
      const next: Stored = { flags: {}, settings: {} };
      data.forEach(r => { if (r.state === 'on' || r.state === 'off' || r.state === 'locked') next.flags[r.key] = r.state; if (r.value != null) next.settings[r.key] = r.value; });
      stored = next; try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch {}
    }
  } catch {}
  if (userId) {
    try { const { data } = await supabase.from('memopad_admins').select('user_id').eq('user_id', userId).maybeSingle(); admin = !!data; } catch { admin = false; }
    applyFlags();
  }
}

/** Admin page: save one switch (or a setting). Row-level security only lets admins write. */
export async function saveFlag(key: string, state: FlagState | null, value?: unknown) {
  const row: Record<string, unknown> = { key, state: state || 'on', updated_at: new Date().toISOString() };
  if (value !== undefined) row.value = value;
  const { error } = await supabase.from('memopad_flags').upsert(row);
  if (error) throw error;
  if (state) stored.flags[key] = state;
  if (value !== undefined) stored.settings[key] = value;
  try { localStorage.setItem(CACHE, JSON.stringify(stored)); } catch {}
}
/** Admin page: back to the default for this site. */
export async function resetFlag(key: string) {
  const { error } = await supabase.from('memopad_flags').delete().eq('key', key);
  if (error) throw error;
  delete stored.flags[key]; delete stored.settings[key];
  try { localStorage.setItem(CACHE, JSON.stringify(stored)); } catch {}
}
export const override = (key: string) => stored.flags[key];
