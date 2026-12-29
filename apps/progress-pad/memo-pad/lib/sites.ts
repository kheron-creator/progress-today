// The two MemoPad sites and their databases, for the Switches page. Each site keeps its own switches.
// These keys are the public ones every visitor's browser already has: they can read the switches, never change them.
export type Site = 'staging' | 'production';
type Info = { name: string; url: string; db: string; key: string };
export const SITES: Record<Site, Info> = {
  staging: { name: 'Staging', url: 'https://progress-today-staging.vercel.app', db: 'https://ytcxewmdzpmhoqueydfr.supabase.co', key: 'sb_publishable_H3Hmijn6ZxQIvAH1o6_rkw_N1YW1Q_4' },
  production: { name: 'Production', url: 'https://pt.progresstoday.co.uk', db: 'https://hiwgaywnfxzeptflxrsi.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhpd2dheXduZnh6ZXB0Zmx4cnNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3NDQyNDcsImV4cCI6MjEwMzMyMDI0N30.Kce8oAmx7SSkoytOuGZTaD8jDc84bM2yQ5rqUuw3hxw' },
};
/** Which site's switches this page saves to: it goes by the database, so a computer connected to production says so. */
export const HERE: Site = (process.env.NEXT_PUBLIC_SUPABASE_URL || SITES.production.db).startsWith(SITES.staging.db) ? 'staging' : 'production';
export const THERE: Site = HERE === 'staging' ? 'production' : 'staging';

/** Features the two sites start with set differently from what the other site's own list (lib/flags.ts) says. Keep this the same on both. */
export const STARTS: Record<Site, Record<string, 'on' | 'off'>> = {
  staging: { all_genres: 'off', mix_loop: 'on', mix_sleep: 'on' },
  production: { side_notes: 'on' },
};

/** The switches changed by an admin on the other site, or null if it can't be read. */
export async function readSwitches(site: Site): Promise<Record<string, string> | null> {
  const { db, key } = SITES[site];
  try {
    const r = await fetch(`${db}/rest/v1/memopad_flags?select=key,state`, { headers: { apikey: key }, cache: 'no-store' });
    if (!r.ok) return null;
    return Object.fromEntries((await r.json()).map((x: { key: string; state: string }) => [x.key, x.state]));
  } catch { return null; }
}
