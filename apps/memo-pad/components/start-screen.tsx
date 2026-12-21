"use client";

import { useEffect } from "react";

// Each screen's behaviour lives in lib/. It looks its elements up by id, so it starts once the page is on screen.
const SCREENS = {
  home: () => import("@/lib/main"),
  create: () => import("@/lib/create"),
  mix: () => import("@/lib/mix"),
  reader: () => import("@/lib/reader"),
  listen: () => import("@/lib/listen"),
  sweep: () => import("@/lib/sweep-window"),
};

export function StartScreen({ name }: { name: keyof typeof SCREENS }) {
  useEffect(() => {
    void SCREENS[name]();
  }, [name]);

  return null;
}
