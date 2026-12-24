import type { Metadata, Viewport } from "next";

/** Shared by every Memo Pad page. Memo Pad has its own icons and app manifest. */
export function pageMetadata(title: string, description?: string): Metadata {
  return {
    title,
    description,
    manifest: "/memo-pad/manifest.webmanifest",
    icons: { icon: "/memo-pad/favicon-64.png", apple: "/memo-pad/apple-touch-icon.png" },
  };
}

export function pageViewport(themeColor: string): Viewport {
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor };
}
