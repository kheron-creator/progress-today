import type { NextConfig } from "next";

import { BASE_PATH } from "./lib/base-path";

const MEMO_PAD_ORIGIN = process.env.MEMO_PAD_ORIGIN ?? "http://localhost:5173";

// Memo Pad's pages besides its home page.
const MEMO_PAD_PAGES = "create|listen|mix|reader|sweep";

const nextConfig: NextConfig = {
  transpilePackages: ["@progress-today/auth"],
  basePath: BASE_PATH,
  images: {
    qualities: [75, 100],
  },
  devIndicators: false,
  async redirects() {
    return [
      { source: "/", destination: BASE_PATH, basePath: false, permanent: false },
      // Older Memo Pad links ended in .html; send them to the clean address.
      { source: `/memo-pad/:page(${MEMO_PAD_PAGES}).html`, destination: "/memo-pad/:page", basePath: false, permanent: false },
      { source: "/memo-pad/tutorials/index.html", destination: "/memo-pad/tutorials", basePath: false, permanent: false },
      { source: "/memo-pad/index.html", destination: "/memo-pad", basePath: false, permanent: false },
      // MCP clients that look for OAuth metadata at the site root are sent to Progress Pad's copy.
      {
        source: "/.well-known/oauth-protected-resource/:path*",
        destination: `${BASE_PATH}/.well-known/oauth-protected-resource/:path*`,
        basePath: false,
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // Memo Pad is a separate app (zone) served on the same origin.
        { source: "/memo-pad", destination: `${MEMO_PAD_ORIGIN}/memo-pad`, basePath: false },
        { source: "/memo-pad/:path*", destination: `${MEMO_PAD_ORIGIN}/memo-pad/:path*`, basePath: false },
      ],
    };
  },
};

export default nextConfig;
