// Everyone starts with the same genres and beats, and can then rename, mute, archive or delete them for themselves
// (switch "own_beats"). Only the changes are kept: on this device under each person's own account, and on the account
// itself when signed in (table memopad_user_beats, supabase/14_memopad_user_beats.sql), so nobody else's set changes.
// Archived ones wait under "Archived". Deleted ones come back only with a factory reset.
import { supabase } from './cloud';

const TABLE = 'memopad_user_beats', PRE = 'mp.beatset.';
export type Pref = { name?: string; muted?: boolean; gone?: 'archived' | 'deleted' };
export type Kind = 'genres' | 'beats';
/** A playlist of beats someone made in Mix, from any genre. ids are beat ids, in the order they play. */
export type BeatPl = { id: string; name: string; ids: string[] };
/** tracks: the affirmations in the order this person dragged them into (switch "track_drag").
 *  loved: beats with ♥ (newest last). pls: their own beat playlists. Both ride along in the same row, so no new table. */
type Prefs = { genres: Record<string, Pref>; beats: Record<string, Pref>; tracks?: string[]; loved?: string[]; pls?: BeatPl[]; at: number };

const empty = (at = 0): Prefs => ({ genres: {}, beats: {}, at });
const tidy = (p: any, at?: number): Prefs => ({ genres: p?.genres || {}, beats: p?.beats || {}, tracks: Array.isArray(p?.tracks) ? p.tracks : undefined, loved: Array.isArray(p?.loved) ? p.loved : undefined, pls: Array.isArray(p?.pls) ? p.pls.filter((x: any) => x && x.id && Array.isArray(x.ids)) : undefined, at: at ?? (+p?.at || 0) });
const read = (who: string): Prefs => { try { return tidy(JSON.parse(localStorage.getItem(PRE + who))); } catch { return empty(); } };
const write = (who: string, p: Prefs) => { try { localStorage.setItem(PRE + who, JSON.stringify(p)); } catch {} };
let uid: string | null = null, mine: Prefs = read('guest');

export const pref = (kind: Kind, id: string): Pref => mine[kind][id] || {};
export const changed = () => Object.keys(mine.genres).length + Object.keys(mine.beats).length > 0;

export function setPref(kind: Kind, id: string, change: Pref) {
  const p: Pref = { ...mine[kind][id], ...change };
  (Object.keys(p) as (keyof Pref)[]).forEach(k => { if (!p[k]) delete p[k]; });
  if (Object.keys(p).length) mine[kind][id] = p; else delete mine[kind][id];
  save();
}
/** Factory reset: the genres and beats everyone starts with. */
export function resetPrefs() { mine = { ...empty(), tracks: mine.tracks, loved: mine.loved, pls: mine.pls }; save(); } // loved beats and beat playlists are theirs, so they stay

export const lovedBeats = (): string[] => mine.loved || [];
export function setLoved(id: string, on: boolean) { const L = lovedBeats().filter(x => x !== id); mine.loved = on ? [...L, id] : L; save(); }
export const beatPls = (): BeatPl[] => mine.pls || [];
export function setBeatPls(pls: BeatPl[]) { mine.pls = pls; save(); }

export const trackOrder = (): string[] => mine.tracks || [];
export function setTrackOrder(ids: string[]) { mine.tracks = ids; save(); }

function save() { mine.at = Date.now(); write(uid || 'guest', mine); push(); }
async function push() {
  if (!supabase || !uid || !navigator.onLine) return;
  const { error } = await supabase.from(TABLE).upsert({ user_id: uid, prefs: { genres: mine.genres, beats: mine.beats, tracks: mine.tracks, loved: mine.loved, pls: mine.pls }, updated_at: new Date(mine.at).toISOString() });
  if (error) console.warn('Genres and beats not saved to the account yet:', error.message);
}
/** Call when someone starts (null = guest). Without the table, or offline, changes stay on this device. The newer copy wins. */
export async function loadPrefs(userId: string | null) {
  uid = userId; mine = read(uid || 'guest'); if (!uid) return;
  const guest = read('guest'), own = mine.at > 0; localStorage.removeItem(PRE + 'guest');
  if (supabase && navigator.onLine) {
    const { data, error } = await supabase.from(TABLE).select('prefs,updated_at').eq('user_id', userId).maybeSingle();
    if (uid !== userId) return;
    if (!error && data) {
      const at = Date.parse(data.updated_at) || 0;
      if (at >= mine.at) { mine = tidy(data.prefs, at); write(uid, mine); } else push();
      return;
    }
  }
  // the account has none of its own: changes made on this device before signing in move in
  if (!own && guest.at) mine = guest;
  if (mine.at) { write(uid, mine); push(); }
}
