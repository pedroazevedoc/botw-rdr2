import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Best of the West — RDR2 Hunting Tracker",
    short_name: "Best of the West",
    description:
      "Organize and track pelts, carcasses, feathers, and unique items for Pearson, the Trapper, and the Fence in Red Dead Redemption 2.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4ECD8",
    theme_color: "#8B1E1E",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "32x32",
        type: "image/x-icon",
      },
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
