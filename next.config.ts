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
  // Fontes do PDF das cartas, lidas do disco nas rotas de impressão.
  outputFileTracingIncludes: {
    "/master/viagens/[id]/cartas": ["./assets/fonts/**/*"],
    "/master/catalogo/cartas": ["./assets/fonts/**/*"],
  },
  experimental: {
    // Fotos já chegam reduzidas pelo navegador (~300 KB), mas deixamos folga.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
