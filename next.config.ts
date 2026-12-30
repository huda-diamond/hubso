// The Next.js settings. This file came with the project template.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Hide the small "N" badge for the demo. Real errors still show.
  devIndicators: false,
  // On Vercel the API routes read the JSON data files with fs, so ship them with the server code.
  outputFileTracingIncludes: {
    "/api/**": ["./data/**/*.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
