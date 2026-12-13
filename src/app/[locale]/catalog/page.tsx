import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/layout/page-header";
import { VendorCatalog } from "@/components/catalog/vendor-catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const tPage = await getTranslations({ locale, namespace: "catalogPage" });
  const tBrand = await getTranslations({ locale, namespace: "brand" });

  return buildPageMetadata({
    locale,
    pathname: "/catalog",
    title: tPage("title"),
    description: tPage("description"),
    siteName: tBrand("name"),
  });
}

export default async function CatalogPage() {
  const tPage = await getTranslations("catalogPage");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={BookOpen}
      />
      <VendorCatalog />
    </div>
  );
}
