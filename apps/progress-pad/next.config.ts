import path from "node:path";

import type { NextConfig } from "next";

import { BASE_PATH, MEMO_PAD_PATH } from "./lib/base-path";

// Memo Pad's pages besides its home page.
const MEMO_PAD_PAGES = "create|listen|mix|reader";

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
      // PRODUCTION ONLY: MemoPad is the only app here. Progress Pad's pages are closed on this branch, and its old
      // sign-in links go to MemoPad's own pages. Staging keeps Progress Pad, so don't copy this part there.
      { source: "/", destination: MEMO_PAD_PATH, permanent: false },
      { source: `${BASE_PATH}/login`, destination: `${MEMO_PAD_PATH}/signin`, permanent: false },
      { source: `${BASE_PATH}/:page(signup|forgot-password|reset-password)`, destination: `${MEMO_PAD_PATH}/:page`, permanent: false },
      { source: `${BASE_PATH}/auth/callback`, destination: `${MEMO_PAD_PATH}/auth/callback`, permanent: false },
      { source: BASE_PATH, destination: MEMO_PAD_PATH, permanent: false },
      // Still open: brand images (emails already sent may show them), and the Claude connector, which needs its own
      // address, its sign-in details and the "Connect Claude" approval screen. It has no other pages.
      { source: `${BASE_PATH}/:path((?!brand/|mcp$|oauth/consent$|\\.well-known/oauth-protected-resource(?:/|$)).*)`, destination: MEMO_PAD_PATH, permanent: false },
      { source: `${MEMO_PAD_PATH}/:page(sweep|sweep.html|tutorials|tutorials/index.html)`, destination: MEMO_PAD_PATH, permanent: false },
      // MCP clients that look for OAuth metadata at the site root are sent to the connector's copy.
      {
        source: "/.well-known/oauth-protected-resource/:path*",
        destination: `${BASE_PATH}/.well-known/oauth-protected-resource/:path*`,
        permanent: false,
      },
      // Older Memo Pad links ended in .html; send them to the clean address.
      { source: `/memo-pad/:page(${MEMO_PAD_PAGES}).html`, destination: "/memo-pad/:page", permanent: false },
      { source: "/memo-pad/index.html", destination: "/memo-pad", permanent: false },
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
