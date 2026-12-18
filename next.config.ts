import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static so it can be hosted on Cloudflare Pages / any static CDN.
  devIndicators: false,
  output: "export",
  // Allow a throwaway build/dev directory when the default .next is locked.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Serve the supplied WebP originals directly — no server-side image optimiser.
  images: { unoptimized: true },
};

export default nextConfig;