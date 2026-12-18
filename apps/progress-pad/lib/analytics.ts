import { initAnalytics } from "@progress-today/analytics";

export { identifyUser, PROGRESS_PAD_PAGES, resetAnalytics, track, WRITING_ADDED } from "@progress-today/analytics";

/** Starts Mixpanel for Progress Pad in the browser. Needs NEXT_PUBLIC_MIXPANEL_TOKEN. */
export function startAnalytics() {
  initAnalytics({
    token: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN,
    apiHost: process.env.NEXT_PUBLIC_MIXPANEL_API_HOST,
    app: "Progress Pad",
    debug: process.env.NODE_ENV === "development",
  });
}
