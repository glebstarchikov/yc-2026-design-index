import { execSync } from "node:child_process";
import type { NextConfig } from "next";

// Vercel invokes `next build` directly, which skips npm's prebuild hook.
execSync("node scripts/thumbs.mjs", { stdio: "inherit" });

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  async headers() {
    return [
      { source: "/screenshots/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
      { source: "/:file(llms.txt|llms-full.txt)", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }, { key: "Content-Type", value: "text/plain; charset=utf-8" }] },
    ];
  },
};

export default nextConfig;
