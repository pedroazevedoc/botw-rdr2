"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/game";
import { Button } from "@/components/ui/button";

const LOCALE_KEYS: Record<Locale, { short: "shortPt" | "shortEn"; full: "pt" | "en" }> = {
  pt: { short: "shortPt", full: "pt" },
  en: { short: "shortEn", full: "en" },
};

export function LocaleSwitcher() {
  const activeLocale = useLocale() as Locale;
  const t = useTranslations("locale");
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleLocaleChange = (nextLocale: Locale) => {
    if (nextLocale === activeLocale) return;

    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <div
      role="group"
      aria-label={t("switchLabel")}
      className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5"
    >
      {routing.locales.map((locale) => {
        const isActive = locale === activeLocale;
        const { short, full } = LOCALE_KEYS[locale];
        const fullLabel = t(full);

        return (
          <Button
            key={locale}
            type="button"
            variant={isActive ? "default" : "ghost"}
            size="xs"
            disabled={isPending}
            onClick={() => handleLocaleChange(locale)}
            aria-pressed={isActive}
            aria-label={fullLabel}
            title={fullLabel}
          >
            {t(short)}
          </Button>
        );
      })}
    </div>
  );
}
