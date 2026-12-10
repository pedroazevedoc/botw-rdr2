"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/game";
import { cn } from "@/lib/utils";

export function LocaleSwitcher() {
  const activeLocale = useLocale() as Locale;
  const t = useTranslations("locale");
  const pathname = usePathname();
  const router = useRouter();

  const handleLocaleChange = (nextLocale: Locale) => {
    if (nextLocale === activeLocale) return;
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <div
      role="group"
      aria-label={t("switchLabel")}
      className="inline-flex h-9 items-center rounded-md border border-border/80 bg-card/80 p-0.5 text-xs font-medium"
    >
      {routing.locales.map((locale) => {
        const isActive = locale === activeLocale;
        const shortLabel = locale === "pt" ? t("shortPt") : t("shortEn");
        const fullLabel = locale === "pt" ? t("pt") : t("en");

        return (
          <button
            key={locale}
            type="button"
            onClick={() => handleLocaleChange(locale)}
            aria-pressed={isActive}
            aria-label={fullLabel}
            title={fullLabel}
            className={cn(
              "inline-flex h-7 items-center justify-center rounded-sm px-2.5 tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {shortLabel}
          </button>
        );
      })}
    </div>
  );
}
