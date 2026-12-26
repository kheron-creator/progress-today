// Problems the app hits on people's devices go to memopad_problems, so Kheron hears about bugs before users report them
// (Kheron 26 Dec 2026). Admins get a bell with the new ones (lib/main.ts problemBell). Nothing personal is sent:
// what broke, where, which track, and the browser/device type.
import { supabase } from './cloud';
import { LIVE } from './flags';

const sent = new Set<string>();
let count = 0, signedIn = false;
export const problemsSignedIn = (on: boolean) => { signedIn = on; };

export function reportProblem(kind: string, message: string, extra: { detail?: string; track?: string } = {}) {
  try {
    const key = kind + '|' + message.slice(0, 120);
    if (sent.has(key) || count >= 15 || location.hostname === 'localhost') return; // once per problem per visit, never a flood
    sent.add(key); count++;
    const ua = navigator.userAgent, device = (/iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other')
      + ' · ' + (/CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'browser') + (matchMedia('(display-mode: standalone)').matches ? ' · home-screen app' : '');
    supabase.from('memopad_problems').insert({
      kind: kind.slice(0, 40), message: message.slice(0, 500), detail: extra.detail?.slice(0, 2000) || null,
      page: location.pathname.slice(0, 200), track_id: extra.track?.slice(0, 80) || null, device: device.slice(0, 200),
      site: LIVE ? 'live' : 'staging', signed_in: signedIn,
    }).then(() => {}, () => {});
  } catch {}
}

export type Problem = { id: number; created_at: string; kind: string; message: string; detail: string | null; page: string | null; track_id: string | null; device: string | null; site: string | null; signed_in: boolean; seen: boolean };
export async function newProblems(): Promise<Problem[]> {
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data, error } = await supabase.from('memopad_problems').select('*').eq('seen', false).gte('created_at', since).order('created_at', { ascending: false }).limit(200);
  if (error) return [];
  return data as Problem[];
}
export async function markSeen(ids: number[]) { if (ids.length) await supabase.from('memopad_problems').update({ seen: true }).in('id', ids); }
