import type { NextConfig } from "next";

/**
 * Burrito is a local app (`npm run dev` / `npm run start`), served by Next's
 * own Node server: pages render on request from data/burrito.duckdb, chart
 * series come from /api/chart/<asset>/<slug>, and the data refresh and Ask
 * AI run as route handlers. Nothing is exported or deployed.
 */
const nextConfig: NextConfig = {
  // DuckDB is a native addon: load it with Node's require, never bundle it.
  serverExternalPackages: ["@duckdb/node-api"],

  // No image optimizer needed for the handful of static icons.
  images: { unoptimized: true },

  // `next dev` blocks its dev-only resources (JS chunks, HMR, fonts) for any
  // origin other than localhost, so opening the app from another device or by
  // the machine's LAN address left charts blank. Allow private-network hosts;
  // Next matches these per DNS label, so `192.168.*.*` can't match a public name.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
};

export default nextConfig;
