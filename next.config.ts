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
};

export default nextConfig;
