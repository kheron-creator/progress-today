// Where you left each voice track (7c): kept on this device for everyone, and on your account when signed in,
// so a track carries on from the same spot on your phone and laptop. The newer of the two wins.
// The beat is separate and keeps looping on its own; only the voice resumes.
import { supabase } from './cloud';

const TABLE = 'memopad_positions';
type Pos = { t: number; at: number };
let srv: Record<string, Pos> = {}, uid: string | null = null, ok = true;
const dirty = new Map<string, Pos | null>();
let pushT: any = 0;

function local(id: string): Pos | null {
  const t = +localStorage.getItem('mp.pos.' + id);
  return t > 0 ? { t, at: +localStorage.getItem('mp.posAt.' + id) || 0 } : null;
}
// the spot to carry on from, in seconds (0 = start)
export function posOf(id: string): number {
  const a = local(id), b = srv[id];
  const p = a && b ? (b.at > a.at ? b : a) : a || b;
  return p ? p.t : 0;
}
// remember a spot (t = null: the track finished or was removed, so start from the beginning next time)
export function setPos(id: string, t: number | null, now = false) {
  const at = Date.now();
  if (t == null) { localStorage.removeItem('mp.pos.' + id); localStorage.removeItem('mp.posAt.' + id); delete srv[id]; }
  else { localStorage.setItem('mp.pos.' + id, t.toFixed(1)); localStorage.setItem('mp.posAt.' + id, String(at)); }
  if (!uid || !ok) return;
  dirty.set(id, t == null ? null : { t, at });
  clearTimeout(pushT); pushT = setTimeout(push, now ? 0 : 15000);
}
async function push() {
  if (!supabase || !uid || !ok || !dirty.size || !navigator.onLine) return;
  const all = [...dirty]; dirty.clear();
  const up = all.filter(([, p]) => p).map(([id, p]) => ({ user_id: uid, memo_id: id, pos: Math.round(p.t * 10) / 10, updated_at: new Date(p.at).toISOString() }));
  const gone = all.filter(([, p]) => !p).map(([id]) => id);
  if (up.length) { const { error } = await supabase.from(TABLE).upsert(up); if (error) ok = false; }
  if (gone.length && ok) { const { error } = await supabase.from(TABLE).delete().eq('user_id', uid).in('memo_id', gone); if (error) ok = false; }
}
// signed in: fetch the spots saved from your other devices (quietly does nothing if the table isn't set up yet)
export async function loadPositions(userId: string | null) {
  uid = userId; srv = {}; ok = true;
  if (!supabase || !uid || !navigator.onLine) return;
  const { data, error } = await supabase.from(TABLE).select('memo_id,pos,updated_at').eq('user_id', uid);
  if (error || !Array.isArray(data)) { ok = false; return; }
  data.forEach(r => { srv[r.memo_id] = { t: +r.pos || 0, at: Date.parse(r.updated_at) || 0 }; });
}
// after sign-in: spots saved on this device (e.g. while listening as a guest) that are newer than the account's go up
export function adoptLocal() {
  if (!uid || !ok) return;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); if (!k || !k.startsWith('mp.pos.')) continue;
    const id = k.slice(7), a = local(id), b = srv[id];
    if (a && (!b || a.at > b.at)) dirty.set(id, a);
  }
  if (dirty.size) { clearTimeout(pushT); pushT = setTimeout(push, 0); }
}
export const flushPositions = () => { clearTimeout(pushT); push(); };
