"use client";

import { useMemo } from "react";
import { usePathname as useFullPathname, useRouter as useNextRouter } from "next/navigation";

import { stripBasePath, withBasePath } from "@/lib/base-path";

export { useSearchParams } from "next/navigation";

/** Next's router for Progress Pad's own pages: paths are written without the base path, like "/home". */
export function useRouter() {
  const router = useNextRouter();

  return useMemo<typeof router>(
    () => ({
      ...router,
      push: (href, options) => router.push(withBasePath(href), options),
      replace: (href, options) => router.replace(withBasePath(href), options),
      prefetch: (href, options) => router.prefetch(withBasePath(href), options),
    }),
    [router],
  );
}

/** The current path without the base path ("/progress-pad/home" → "/home"). */
export function usePathname() {
  const pathname = useFullPathname();
  return stripBasePath(pathname) ?? pathname;
}

/**
 * Opens a Progress Pad page with a full page load. Used where someone enters the app after signing in:
 * the server may send them on to Memo Pad or a connected app, which the in-page router can't follow reliably.
 */
export function openPage(path: string, { replace = false } = {}) {
  const address = withBasePath(path);

  if (replace) {
    window.location.replace(address);
  } else {
    window.location.assign(address);
  }
}
