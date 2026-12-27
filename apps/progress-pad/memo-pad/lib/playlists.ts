// Everyone owns their own playlists. They are kept on this device for everyone, and on your account when signed in
// (table memopad_playlists, see supabase/12_memopad_playlists.sql). Nothing is ever linked to someone else's playlist:
// a shared one is copied when it reaches you, so changes on either side stay on that side.
import { supabase } from './cloud';

const TABLE = 'memopad_playlists';
export type PlItem = { m: string; t0?: number | null; t1?: number | null; label: string };
export type Playlist = { id: string; name: string; items: PlItem[]; src?: string; at?: number; builtin?: boolean };
export type Gone = { id: string; src?: string; at: number }; // deleted, remembered so it stays deleted on every device
let uid: string | null = null, ok = false; // ok: signed in and the table is there

const row = (p: Playlist) => ({ user_id: uid, id: p.id, name: p.name, items: p.items, source: p.src || null, deleted: false, updated_at: new Date(p.at || Date.now()).toISOString() });
const goneRow = (g: Gone) => ({ user_id: uid, id: g.id, name: '', items: [], source: g.src || null, deleted: true, updated_at: new Date(g.at).toISOString() });

/** Sends changes to the account. If it fails (offline), the next syncPlaylists sends them. */
export async function pushPlaylists(changed: Playlist[], gone: Gone[]) {
  const rows = [...changed.map(row), ...gone.map(goneRow)];
  if (!supabase || !uid || !ok || !rows.length || !navigator.onLine) return;
  const { error } = await supabase.from(TABLE).upsert(rows);
  if (error) console.warn('Playlists not saved to the account yet:', error.message);
}

/** Brings this device and the account together; for each playlist the newer change wins. Edits both lists in place.
 *  Resolves to false when the account could not be reached, so callers don't act on half a picture. */
export async function syncPlaylists(userId: string, list: Playlist[], gone: Gone[]): Promise<boolean> {
  uid = userId; ok = false;
  if (!supabase || !navigator.onLine) return false;
  const { data, error } = await supabase.from(TABLE).select('id,name,items,source,deleted,updated_at').eq('user_id', uid).order('created_at');
  if (error) return error.code === '42P01' || error.code === 'PGRST205'; // the table isn't set up yet: this device is the whole picture
  if (uid !== userId) return false;
  ok = true;
  const seen = new Map<string, number>();
  data.forEach(r => {
    const at = Date.parse(r.updated_at) || 0; seen.set(r.id, at);
    const i = list.findIndex(p => p.id === r.id), g = gone.findIndex(x => x.id === r.id);
    if (Math.max(i >= 0 ? list[i].at || 0 : 0, g >= 0 ? gone[g].at : 0) >= at) return; // this device's version is as new or newer
    if (g >= 0) gone.splice(g, 1);
    if (r.deleted) { if (i >= 0) list.splice(i, 1); gone.push({ id: r.id, src: r.source || undefined, at }); return; }
    const p = { id: r.id, name: r.name, items: r.items || [], src: r.source || undefined, at };
    if (i >= 0) Object.assign(list[i], p); else list.push(p);
  });
  const newer = (x: { id: string; at?: number }) => !seen.has(x.id) || (x.at || 0) > seen.get(x.id);
  await pushPlaylists(list.filter(newer), gone.filter(newer));
  return true;
}
