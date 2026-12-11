"use client";

import * as React from "react";
import { BookOpen, Compass, Crosshair, Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  isRouteActive,
  PRIMARY_NAV_ITEMS,
  type PrimaryRoute,
} from "@/config/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BackupSheet } from "@/components/layout/backup-sheet";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const ROUTE_ICONS: Record<
  PrimaryRoute,
  React.ComponentType<{ className?: string }>
> = {
  "/catalog": BookOpen,
  "/hunting-list": Crosshair,
};

export function SiteHeader() {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-8 items-center justify-center rounded-sm border border-primary/40 bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Compass className="size-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-serif text-base font-bold tracking-tight text-foreground sm:text-lg">
                {tBrand("name")}
              </span>
              <span className="hidden text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:inline">
                {tBrand("subtitle")}
              </span>
            </div>
          </Link>

          <nav
            aria-label={tNav("primaryLabel")}
            className="hidden items-center gap-1 md:flex"
          >
            {PRIMARY_NAV_ITEMS.map(({ href, labelKey }) => {
              const Icon = ROUTE_ICONS[href];
              const active = isRouteActive(pathname, href);

              return (
                <Button
                  key={href}
                  variant={active ? "secondary" : "ghost"}
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                    />
                  }
                >
                  <Icon data-icon="inline-start" aria-hidden="true" />
                  <span>{tNav(labelKey)}</span>
                </Button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <BackupSheet />
          <ThemeToggle />

          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={tNav("openMenu")}
                  />
                }
              >
                <Menu aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0">
                <SheetHeader className="border-b border-border px-4 py-4">
                  <SheetTitle className="font-serif text-left text-lg">
                    {tBrand("name")}
                  </SheetTitle>
                </SheetHeader>
                <nav
                  aria-label={tNav("primaryLabel")}
                  className="flex flex-col gap-1 p-3"
                >
                  {PRIMARY_NAV_ITEMS.map(({ href, labelKey }) => {
                    const Icon = ROUTE_ICONS[href];
                    const active = isRouteActive(pathname, href);

                    return (
                      <Button
                        key={href}
                        variant={active ? "secondary" : "ghost"}
                        className="justify-start"
                        nativeButton={false}
                        render={
                          <Link
                            href={href}
                            onClick={() => setMobileMenuOpen(false)}
                            aria-current={active ? "page" : undefined}
                          />
                        }
                      >
                        <Icon data-icon="inline-start" aria-hidden="true" />
                        <span>{tNav(labelKey)}</span>
                      </Button>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
