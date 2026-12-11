import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // Fotos já chegam reduzidas pelo navegador (~300 KB), mas deixamos folga.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
