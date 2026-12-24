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

export async function readBody(req: Request): Promise<any> {
  try { return await req.json(); } catch { return {}; }
}

/** The Anthropic key, tidied after pasting: no spaces, line breaks, quotes or a leading "ANTHROPIC_API_KEY=". */
export const anthropicKey = () =>
  (process.env.ANTHROPIC_API_KEY || '').replace(/^\s*ANTHROPIC_API_KEY\s*=\s*/, '').replace(/[\s"']/g, '');
