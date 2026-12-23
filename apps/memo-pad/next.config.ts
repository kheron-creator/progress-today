import { existsSync } from "node:fs";
import path from "node:path";

import type { NextConfig } from "next";

// One env file for the whole site: Progress Pad's .env.local. Values already set (like on Vercel) win.
const sharedEnv = path.resolve(process.cwd(), "../progress-pad/.env.local");
if (existsSync(sharedEnv)) {
  process.loadEnvFile(sharedEnv);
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
      // Memo Pad's own Vercel address has nothing at the root; open the app instead of a 404.
      { source: "/", destination: "/memo-pad", basePath: false, permanent: false },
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
