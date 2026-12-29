// Mixpanel for MemoPad's live pages (see packages/analytics for the list of events, and EVENTS.md).
// Pages the launch hides (Reader, Play, Create, the Mind Sweep pop-out) and Progress Pad send nothing.
import {
  identifyUser,
  initAnalytics,
  MEMO_PAD_PAGES,
  resetAnalytics,
  track,
  trackNow,
  type MemoPadPageKey,
  type PromptReason,
  type SignUpMethod,
  type TrackInfo,
} from '@progress-today/analytics';
import { supabase } from './cloud';
import { launchSub } from './flags';

export { markAdmin, track, trackNow } from '@progress-today/analytics';
export type { PromptReason } from '@progress-today/analytics';

/** Which track, by its pillar. Tracks outside the launch playlist are "Other", so people's own titles are never sent. */
export const trackInfo = (t: { id: string }): TrackInfo => ({ track_id: t.id, track: launchSub(t.id).replace(' · Progress Today', '') || 'Other' });

// ---------- signing up and in, across the pages it takes (this tab only) ----------
const PROMPT = 'mp.an.prompt', GOOGLE = 'mp.an.google';
const take = (key: string) => { try { const v = sessionStorage.getItem(key); sessionStorage.removeItem(key); return v; } catch { return null; } };
const keep = (key: string, value: string) => { try { sessionStorage.setItem(key, value); } catch {} };

/** The prompt that sent someone to sign up, remembered until they do. */
export const rememberPrompt = (reason: PromptReason) => keep(PROMPT, reason);
export const signedUp = (method: SignUpMethod) => { take(GOOGLE); trackNow('Signed Up', { method, prompt: (take(PROMPT) as PromptReason | null) ?? 'None' }); };
export const signedIn = (method: SignUpMethod) => { take(GOOGLE); take(PROMPT); trackNow('Signed In', { method }); };
/** Google takes people away and back, so the result is only known on the page they come back to. */
export function leavingToGoogle(from: 'signup' | 'signin') {
  if (from === 'signup') trackNow('Sign Up Submitted', { method: 'Google' });
  keep(GOOGLE, from);
}
/** Google never opened, or people came back without finishing. */
export function googleFailed(problem: 'not_opened' | 'not_finished') {
  const from = take(GOOGLE); if (from) track(from === 'signup' ? 'Sign Up Failed' : 'Sign In Failed', { method: 'Google', problem });
}

function backFromGoogle(user: { created_at?: string; last_sign_in_at?: string } | undefined) {
  if (!user) { googleFailed('not_finished'); return; }
  if (!take(GOOGLE)) return;
  // someone new: the account was made by this very sign-in (whichever Google button they pressed)
  const isNew = Math.abs(Date.parse(user.last_sign_in_at || '') - Date.parse(user.created_at || '')) < 60e3;
  if (isNew) signedUp('Google'); else signedIn('Google');
}

/** Starts Mixpanel on a page, ties events to the signed-in person, and records the page view. */
export function startAnalytics(pageKey: MemoPadPageKey) {
  initAnalytics({
    token: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN,
    apiHost: process.env.NEXT_PUBLIC_MIXPANEL_API_HOST,
    debug: process.env.NODE_ENV === 'development',
  });
  const viewed = () => track('Page Viewed', { page: MEMO_PAD_PAGES[pageKey] });
  if (!supabase) { viewed(); return; }
  // who it is comes first, so the page view already says Guest or Member
  supabase.auth.getSession().then(({ data }) => { identifyUser(data.session?.user.id); viewed(); backFromGoogle(data.session?.user); }, viewed);
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') resetAnalytics();
    else identifyUser(session?.user.id);
  });
}
