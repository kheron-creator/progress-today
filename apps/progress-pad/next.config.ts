import path from "node:path";

import type { NextConfig } from "next";

import { BASE_PATH } from "./lib/base-path";

// Memo Pad's pages besides its home page.
const MEMO_PAD_PAGES = "create|listen|mix|reader|sweep";

// MemoPad's launch mode (the simple playlist app) is the default only on the live site, built from the
// production branch. Staging and previews keep every feature. See memo-pad/lib/flags.ts.
const MP_LAUNCH =
  process.env.VERCEL_ENV === "production" || process.env.VERCEL_GIT_COMMIT_REF === "production" ? "1" : "";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_MP_LAUNCH: MP_LAUNCH },
  transpilePackages: ["@progress-today/analytics", "@progress-today/auth"],
  images: {
    qualities: [75, 100],
  },
  devIndicators: false,
  turbopack: {
    root: path.resolve(process.cwd(), "../.."),
    // Memo Pad's free voices mention Node modules in code that never runs in a browser.
    resolveAlias: {
      fs: { browser: "./memo-pad/lib/node-stub.ts" },
      path: { browser: "./memo-pad/lib/node-stub.ts" },
    },
  },
  async redirects() {
    return [
      { source: "/", destination: BASE_PATH, permanent: false },
      // Progress Today Play, the live game show, is a static app in public/play.
      { source: "/play", destination: "/play/index.html", permanent: false },
      // Older Memo Pad links ended in .html; send them to the clean address.
      { source: `/memo-pad/:page(${MEMO_PAD_PAGES}).html`, destination: "/memo-pad/:page", permanent: false },
      { source: "/memo-pad/tutorials/index.html", destination: "/memo-pad/tutorials", permanent: false },
      { source: "/memo-pad/index.html", destination: "/memo-pad", permanent: false },
      // MCP clients that look for OAuth metadata at the site root are sent to Progress Pad's copy.
      {
        source: "/.well-known/oauth-protected-resource/:path*",
        destination: `${BASE_PATH}/.well-known/oauth-protected-resource/:path*`,
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      // Lets the offline worker cover Memo Pad's home page itself (/memo-pad), not only the pages under it.
      { source: "/memo-pad/sw.js", headers: [{ key: "Service-Worker-Allowed", value: "/memo-pad" }] },
    ];
  },
};

export default nextConfig;
