import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bicho da Vez",
    short_name: "Bicho da Vez",
    description: "O jogo de avistamentos da viagem de mergulho.",
    start_url: "/",
    display: "standalone",
    background_color: "#0C1E34",
    theme_color: "#0C1E34",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
