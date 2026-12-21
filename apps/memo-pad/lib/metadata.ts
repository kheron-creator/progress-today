import type { Metadata, Viewport } from "next";

/** Shared by every Memo Pad page. Next does not add the base path to icon addresses, so they carry it here. */
export function pageMetadata(title: string, description?: string): Metadata {
  return {
    title,
    description,
    icons: { icon: "/memo-pad/favicon-64.png", apple: "/memo-pad/apple-touch-icon.png" },
  };
}

export function pageViewport(themeColor: string): Viewport {
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor };
}
