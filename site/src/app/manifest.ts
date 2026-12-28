import type { MetadataRoute } from "next";
import { en } from "@/i18n/en";
import { viewport } from "./site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Guandan 掼蛋",
    short_name: en.header.brand,
    description: en.meta.description,
    start_url: "/",
    display: "standalone",
    background_color: String(viewport.themeColor),
    theme_color: String(viewport.themeColor),
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
