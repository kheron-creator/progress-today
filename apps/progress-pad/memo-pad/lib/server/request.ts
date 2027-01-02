// What every Memo Pad server function checks before it spends any credits.
import { SUPABASE_URL_FALLBACK } from '@progress-today/auth';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_URL_FALLBACK;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhpd2dheXduZnh6ZXB0Zmx4cnNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3NDQyNDcsImV4cCI6MjEwMzMyMDI0N30.Kce8oAmx7SSkoytOuGZTaD8jDc84bM2yQ5rqUuw3hxw';

export const json = (status: number, data: unknown, headers?: HeadersInit) => Response.json(data, { status, headers });

/** Only our own pages (same site) may use these, so other websites can't spend the credits. */
export function fromOurSite(req: Request) {
  let host = '';
  try { host = new URL(req.headers.get('origin') || req.headers.get('referer') || '').host; } catch {}
  return !!host && [req.headers.get('host'), req.headers.get('x-forwarded-host')].includes(host);
}

/** Checks the Supabase session token with Supabase itself. */
export async function signedIn(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return false;
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
  return who.ok;
}

/** The signed-in user's id (checked with Supabase), or '' when the token isn't valid. */
export async function userId(req: Request): Promise<string> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return '';
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
  if (!who.ok) return '';
  try { return String((await who.json())?.id || ''); } catch { return ''; }
}

// Kheron's account on the live site (the same id memo-pad/lib/audiofix.ts uses)
const OWNER_ID = 'be936802-c0c3-4abf-b40e-6bf32cf44055';
/** Kheron: the owner's account, or a MemoPad admin (memopad_admins, the same list the /memo-pad/flags page uses,
 *  so it also works on staging, whose Supabase project has its own user ids). */
export async function isOwner(req: Request, uid: string): Promise<boolean> {
  if (!uid) return false;
  if (uid === OWNER_ID) return true;
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/memopad_admins?select=user_id&user_id=eq.${encodeURIComponent(uid)}`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
    if (!r.ok) return false;
    const rows = await r.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch { return false; }
}

export async function readBody(req: Request): Promise<any> {
  try { return await req.json(); } catch { return {}; }
}

/** The Anthropic key, tidied after pasting: no spaces, line breaks, quotes or a leading "ANTHROPIC_API_KEY=". */
export const anthropicKey = () =>
  (process.env.ANTHROPIC_API_KEY || '').replace(/^\s*ANTHROPIC_API_KEY\s*=\s*/, '').replace(/[\s"']/g, '');
