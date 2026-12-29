// Mixpanel for MemoPad. Signed-in people are identified by their Supabase user id. Before that, events go to
// an anonymous device id, which Mixpanel joins to the account when they sign up or sign in on that device.
import mixpanel from "mixpanel-browser";

import type { EventCatalog, EventName } from "./events";

export type {
  BeatHow, BeatInfo, Deck, EventCatalog, EventName, MemoPadPage, MemoPadPageKey, PlaylistKind, PromptReason, SignUpMethod, TrackInfo,
} from "./events";
export { MEMO_PAD_PAGES } from "./events";

let ready = false;
let identified: string | null = null;

export type AnalyticsOptions = {
  /** Mixpanel project token. Without one, nothing is sent (handy for local work). */
  token: string | undefined;
  /** Set to https://api-eu.mixpanel.com for an EU-resident project. */
  apiHost?: string;
  debug?: boolean;
};

/** Details sent with every event. */
const everyEvent = { App: "Memo Pad", listener: "Guest", is_admin: false };

export function initAnalytics({ token, apiHost, debug }: AnalyticsOptions) {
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
  ready = true;
  mixpanel.register(everyEvent);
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

/** For the last thing before a page is left or its storage is cleared: sent at once, in a way browsers finish while leaving. */
export function trackNow<E extends EventName>(event: E, ...props: EventCatalog[E] extends Record<string, never> ? [] : [EventCatalog[E]]) {
  if (!ready) {
    return;
  }

  try {
    mixpanel.track(event, props[0] ?? {}, { send_immediately: true, transport: "sendBeacon" });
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
  mixpanel.register({ listener: "Member" });
}

/** Marks the team's own visits, so dashboards can leave them out. */
export function markAdmin(isAdmin: boolean) {
  if (ready) {
    mixpanel.register({ is_admin: isAdmin });
  }
}

/** Call on sign out so the next person on this device starts fresh. */
export function resetAnalytics() {
  if (!ready) {
    return;
  }

  identified = null;
  mixpanel.reset();
  mixpanel.register(everyEvent);
}
