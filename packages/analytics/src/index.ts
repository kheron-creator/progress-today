// Mixpanel for Progress Today. Both apps share one Mixpanel project ("Progress & Memo Pad")
// and one identity: the Supabase user id. They run on the same origin, so the anonymous id
// before sign-in is shared too.
import mixpanel from "mixpanel-browser";

import type { AppName, EventCatalog, EventName } from "./events";

export type { AppName, EventCatalog, EventName, MemoPadPage, MemoPadPageKey, PadVia, ProgressPadPage } from "./events";
export { MEMO_PAD_PAGES, PROGRESS_PAD_PAGES, WRITING_ADDED } from "./events";

let ready = false;
let identified: string | null = null;

export type AnalyticsOptions = {
  /** Mixpanel project token. Without one, nothing is sent (handy for local work). */
  token: string | undefined;
  app: AppName;
  /** Set to https://api-eu.mixpanel.com for an EU-resident project. */
  apiHost?: string;
  debug?: boolean;
};

export function initAnalytics({ token, app, apiHost, debug }: AnalyticsOptions) {
  if (ready || !token || typeof window === "undefined") {
    return;
  }

  mixpanel.init(token, {
    api_host: apiHost || undefined,
    debug: Boolean(debug),
    persistence: "localStorage",
    track_pageview: false,
    ip: false,
  });
  mixpanel.register({ App: app });
  ready = true;
}

export function track<E extends EventName>(event: E, ...props: EventCatalog[E] extends Record<string, never> ? [] : [EventCatalog[E]]) {
  if (!ready) {
    return;
  }

  try {
    mixpanel.track(event, props[0] ?? {});
  } catch {
    // Analytics must never break the app.
  }
}

/** Ties events to the signed-in Supabase user. Safe to call on every page load. */
export function identifyUser(userId: string | null | undefined) {
  if (!ready || !userId || identified === userId) {
    return;
  }

  identified = userId;
  mixpanel.identify(userId);
}

/** Call on sign out so the next person on this device starts fresh. */
export function resetAnalytics() {
  if (!ready) {
    return;
  }

  identified = null;
  mixpanel.reset();
}
