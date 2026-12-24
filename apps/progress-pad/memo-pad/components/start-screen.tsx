"use client";

import { useEffect } from "react";

// Each screen's behaviour lives in lib/. It looks its elements up by id, so it starts once the page is on screen.
const SCREENS = {
  home: () => import("@/memo-pad/lib/main"),
  create: () => import("@/memo-pad/lib/create"),
  mix: () => import("@/memo-pad/lib/mix"),
  reader: () => import("@/memo-pad/lib/reader"),
  listen: () => import("@/memo-pad/lib/listen"),
  sweep: () => import("@/memo-pad/lib/sweep-window"),
};

export function StartScreen({ name }: { name: keyof typeof SCREENS }) {
  useEffect(() => {
    void SCREENS[name]();
  }, [name]);

  return null;
}
