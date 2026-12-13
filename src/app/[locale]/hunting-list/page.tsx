import type { Metadata } from "next";
import { Crosshair } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/layout/page-header";
import { HuntingListBoard } from "@/components/hunting-list/hunting-list-board";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const tPage = await getTranslations({ locale, namespace: "huntingListPage" });
  const tBrand = await getTranslations({ locale, namespace: "brand" });

  return buildPageMetadata({
    locale,
    pathname: "/hunting-list",
    title: tPage("title"),
    description: tPage("description"),
    siteName: tBrand("name"),
  });
}

export default async function HuntingListPage() {
  const tPage = await getTranslations("huntingListPage");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={tPage("title")}
        description={tPage("description")}
        icon={Crosshair}
      />
      <HuntingListBoard />
    </div>
  );
}
