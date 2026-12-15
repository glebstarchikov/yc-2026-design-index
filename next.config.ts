import { execSync } from "node:child_process";
import type { NextConfig } from "next";

// Vercel runs `next build`, which skips npm's prebuild hook, so the
// thumbnails have to be produced when this config loads. `next start`
// also loads the config and must not: sharp is a devDependency, and a
// production install would crash on boot even when the files already exist.
const nextCommand = process.argv[2];
if (nextCommand === "build" || nextCommand === "dev") {
  execSync("node scripts/thumbs.mjs", { stdio: "inherit" });
}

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
