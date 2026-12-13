import type { Metadata } from "next";
import {
  buildLocalizedUrl,
  getGoogleSiteVerification,
  getSiteUrl,
  SITE_LINKS,
} from "@/config/site";
import type { Locale } from "@/types/game";

interface PageMetadataOptions {
  locale: Locale;
  pathname: string;
  title: string;
  description: string;
  siteName: string;
}

interface BaseMetadataOptions extends Omit<PageMetadataOptions, "pathname"> {
  keywords: string[];
}

const OG_LOCALE_BY_LOCALE: Record<Locale, string> = {
  pt: "pt_BR",
  en: "en_US",
};

/**
 * Constrói metadados bilíngues completos (canonical, hreflang, Open Graph e Twitter Cards)
 * sem sobrescrever `openGraph.images`, permitindo que o Next.js use `opengraph-image.tsx`.
 */
export function buildPageMetadata({
  locale,
  pathname,
  title,
  description,
  siteName,
}: PageMetadataOptions): Metadata {
  const canonicalUrl = buildLocalizedUrl(locale, pathname);
  const alternateLocale: Locale = locale === "pt" ? "en" : "pt";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        "pt-BR": buildLocalizedUrl("pt", pathname),
        en: buildLocalizedUrl("en", pathname),
        "x-default": buildLocalizedUrl("pt", pathname),
      },
    },
    openGraph: {
      type: "website",
      siteName,
      title,
      description,
      url: canonicalUrl,
      locale: OG_LOCALE_BY_LOCALE[locale],
      alternateLocale: [OG_LOCALE_BY_LOCALE[alternateLocale]],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function buildBaseMetadata({
  locale,
  title,
  description,
  siteName,
  keywords,
}: BaseMetadataOptions): Metadata {
  const base = buildPageMetadata({
    locale,
    pathname: "",
    title,
    description,
    siteName,
  });

  const googleVerification = getGoogleSiteVerification();

  return {
    ...base,
    metadataBase: new URL(getSiteUrl()),
    applicationName: siteName,
    generator: "Next.js",
    referrer: "origin-when-cross-origin",
    keywords,
    authors: [{ name: SITE_LINKS.authorName, url: SITE_LINKS.authorUrl }],
    creator: SITE_LINKS.authorName,
    publisher: SITE_LINKS.authorName,
    category: "gaming",
    robots: {
      index: true,
      follow: true,
    },
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    verification: googleVerification
      ? { google: googleVerification }
      : undefined,
    title: {
      default: title,
      template: `%s | ${siteName}`,
    },
  };
}
