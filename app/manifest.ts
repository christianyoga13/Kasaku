import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kasaku — Catatan Keuangan Pribadi",
    short_name: "Kasaku",
    description:
      "Aplikasi pencatat pengeluaran pribadi berbasis email bank, budget bulanan, dan input cepat.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F9FB",
    theme_color: "#0037B0",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
