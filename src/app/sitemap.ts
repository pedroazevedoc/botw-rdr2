import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { buildLocalizedUrl, PUBLIC_ROUTES } from "@/config/site";
import { routing } from "@/i18n/routing";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");

  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of PUBLIC_ROUTES) {
    const priority = route === "" ? 1 : 0.9;
    const changeFrequency = route === "" ? "weekly" : "monthly";

    for (const locale of routing.locales) {
      entries.push({
        url: buildLocalizedUrl(locale, route),
        lastModified,
        changeFrequency,
        priority,
        alternates: {
          languages: {
            "pt-BR": buildLocalizedUrl("pt", route),
            en: buildLocalizedUrl("en", route),
          },
        },
      });
    }
  }

  return entries;
}
