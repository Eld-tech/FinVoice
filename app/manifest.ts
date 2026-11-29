import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FinVoice - Assistant financier intelligent",
    short_name: "FinVoice",
    description:
      "Assistant financier intelligent pour gérer les ventes et les dépenses, même hors ligne.",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#020617",
    lang: "fr",
  };
}
