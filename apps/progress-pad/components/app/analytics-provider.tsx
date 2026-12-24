"use client";

import type { ProgressPadPage } from "@progress-today/analytics";
import { usePathname } from "@/lib/navigation";
import { useEffect, useRef } from "react";

import { identifyUser, PROGRESS_PAD_PAGES, resetAnalytics, startAnalytics, track } from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";

/** The readable name of a Progress Pad page, e.g. "/triggers" → "Triggers". */
export function pageForPath(pathname: string): { page: ProgressPadPage; step?: string } {
  const exact = PROGRESS_PAD_PAGES[pathname as keyof typeof PROGRESS_PAD_PAGES];
  if (exact) {
    return { page: exact };
  }
  if (pathname.startsWith("/onboarding/")) {
    return { page: "Onboarding", step: pathname.slice("/onboarding/".length) };
  }
  return { page: "Other" };
}

/**
 * Starts Mixpanel, links events to the signed-in user, records a "Viewed <Page> Page" event on
 * every page, and a "Clicked <what>" event for any element marked with data-track="<what>".
 */
export function AnalyticsProvider() {
  const pathname = usePathname();
  const pageRef = useRef<ProgressPadPage>("Other");

  useEffect(() => {
    startAnalytics();

    function handleClick(event: MouseEvent) {
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-track]");
      const what = target?.dataset.track;
      if (what) {
        track(`Progress Pad: Clicked ${what}`, { page: pageRef.current });
      }
    }
    document.addEventListener("click", handleClick, { capture: true });

    let unsubscribe = () => {};
    try {
      const supabase = createClient();
      void supabase.auth.getSession().then(({ data }) => identifyUser(data.session?.user.id));
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          resetAnalytics();
        } else {
          identifyUser(session?.user.id);
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      // Supabase is not configured; page views and clicks still work.
    }

    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const { page, step } = pageForPath(pathname);
    pageRef.current = page;
    track(`Progress Pad: Viewed ${page} Page`, step ? { path: pathname, step } : { path: pathname });
  }, [pathname]);

  return null;
}
