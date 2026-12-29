// The order each person drags the beats into, per genre. Kept on this device under their own account, and on the
// account itself when signed in, so it is there next time and on their other devices. The newer of the two wins.
import { supabase } from './cloud';

const TABLE = 'memopad_beat_order', PRE = 'mp.beatord.';
type Order = { ids: string[] | null; at: number }; // ids null = put back to our order
type Orders = Record<string, Order>;
const read = (who: string): Orders => { try { return JSON.parse(localStorage.getItem(PRE + who)) || {}; } catch { return {}; } };
const write = (who: string, o: Orders) => { try { localStorage.setItem(PRE + who, JSON.stringify(o)); } catch {} };
let uid: string | null = null, all: Orders = read('guest');

export const beatOrder = (genre: string): string[] => all[genre]?.ids || [];
export function setBeatOrder(genre: string, ids: string[] | null) {
  all[genre] = { ids, at: Date.now() }; write(uid || 'guest', all); push([genre]);
}
// the order used to be one per device, for whoever was using it: it goes to the first person who signs in and has none
export function adoptDeviceOrder(ord: Record<string, string[]>) {
  const g = read('guest');
  for (const k of Object.keys(ord)) if (ord[k]?.length && !g[k]) g[k] = { ids: ord[k], at: 1 };
  write('guest', g); if (!uid) all = g;
}
async function push(genres: string[]) {
  if (!supabase || !uid || !genres.length || !navigator.onLine) return;
  await supabase.from(TABLE).upsert(genres.map(g => ({ user_id: uid, genre: g, beats: all[g].ids, updated_at: new Date(all[g].at).toISOString() })));
}
// call when someone starts (null = guest). Without the table, or offline, the order stays on this device.
export async function loadBeatOrder(userId: string | null) {
  uid = userId; all = read(uid || 'guest'); if (!uid) return;
  const g = read('guest'); // made on this device before signing in: fills gaps only, never replaces the account's own
  for (const k of Object.keys(g)) if (!all[k] && g[k].ids) all[k] = { ids: g[k].ids, at: 1 };
  write(uid, all); localStorage.removeItem(PRE + 'guest');
  if (!supabase || !navigator.onLine) return;
  const { data, error } = await supabase.from(TABLE).select('genre,beats,updated_at').eq('user_id', userId);
  if (error || !Array.isArray(data) || uid !== userId) return;
  const srv = new Map(data.map(r => [r.genre, Date.parse(r.updated_at) || 0]));
  data.forEach(r => { const at = srv.get(r.genre); if (at > (all[r.genre]?.at || 0)) all[r.genre] = { ids: Array.isArray(r.beats) ? r.beats : null, at }; });
  write(uid, all); push(Object.keys(all).filter(k => all[k].at > (srv.get(k) || 0)));
}
