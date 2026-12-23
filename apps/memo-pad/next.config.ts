import { existsSync } from "node:fs";
import path from "node:path";

import type { NextConfig } from "next";

// One env file for the whole site: Progress Pad's .env.local. Values already set (like on Vercel) win.
const sharedEnv = path.resolve(process.cwd(), "../progress-pad/.env.local");
if (existsSync(sharedEnv)) {
  process.loadEnvFile(sharedEnv);
}

// The main site (Progress Pad's Vercel project), where signing in happens. Memo Pad's own Vercel address sends people
// there. On Vercel it is this deployment's twin: production to production, a branch to the same branch.
function mainSite(): string {
  if (process.env.PROGRESS_PAD_ORIGIN) return process.env.PROGRESS_PAD_ORIGIN;
  if (!process.env.VERCEL) return "http://localhost:3000";
  const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL;
  return host?.startsWith("progress-today-memo-pad")
    ? `https://${host.replace("progress-today-memo-pad", "progress-today")}`
    : "https://progress-today.vercel.app";
}

const nextConfig: NextConfig = {
  basePath: "/memo-pad",
  transpilePackages: ["@progress-today/analytics", "@progress-today/auth"],
  devIndicators: false,
  turbopack: {
    root: path.resolve(process.cwd(), "../.."),
    resolveAlias: {
      fs: { browser: "./lib/node-stub.ts" },
      path: { browser: "./lib/node-stub.ts" },
    },
  },
  async redirects() {
    return [
      // Only reached on Memo Pad's own address: the main site answers these itself.
      { source: "/", destination: `${mainSite()}/memo-pad`, basePath: false, permanent: false },
      { source: "/progress-pad/:path*", destination: `${mainSite()}/progress-pad/:path*`, basePath: false, permanent: false },
    ];
  },
  async headers() {
    return [
      // Lets the offline worker cover the home page itself (/memo-pad), not only the pages under it.
      { source: "/sw.js", headers: [{ key: "Service-Worker-Allowed", value: "/memo-pad" }] },
    ];
  },
};

export default nextConfig;
