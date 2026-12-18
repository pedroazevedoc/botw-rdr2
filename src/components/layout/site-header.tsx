"use client";

import * as React from "react";
import {
  BookOpen,
  Crosshair,
  Database,
  ListChecks,
  Menu,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  isRouteActive,
  PRIMARY_NAV_ITEMS,
  type PrimaryRoute,
} from "@/config/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
import { QuickSyncDialog } from "@/components/shared/quick-sync-dialog";
import { BrandMark } from "@/components/shared/brand-mark";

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
  const tLocale = useTranslations("locale");
  const tTheme = useTranslations("theme");
  const tBackup = useTranslations("backup");
  const tQuickSync = useTranslations("quickSync");

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [quickSyncOpen, setQuickSyncOpen] = React.useState(false);
  const [backupOpen, setBackupOpen] = React.useState(false);

  const handleOpenQuickSyncFromMobile = () => {
    setMobileMenuOpen(false);
    setQuickSyncOpen(true);
  };

  const handleOpenBackupFromMobile = () => {
    setMobileMenuOpen(false);
    setBackupOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              href="/"
              className="group flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandMark className="size-8 shrink-0 transition-transform group-hover:scale-105" />
              <div className="flex min-w-0 flex-col leading-none">
                <span className="truncate font-serif text-base font-bold tracking-tight text-foreground sm:text-lg">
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

          <div className="hidden items-center gap-2 md:flex">
            <LocaleSwitcher />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setQuickSyncOpen(true)}
              aria-label={tQuickSync("openButtonAria")}
              title={tQuickSync("openButtonTooltip")}
            >
              <ListChecks aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setBackupOpen(true)}
              aria-label={tBackup("openButtonAria")}
              title={tBackup("sheetTitle")}
            >
              <Database aria-hidden="true" />
            </Button>
            <ThemeToggle />
          </div>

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
              <SheetContent
                side="right"
                className="w-72 overflow-y-auto p-0"
              >
                <SheetHeader className="border-b border-border px-4 py-4">
                  <SheetTitle className="font-serif text-left text-lg">
                    {tBrand("name")}
                  </SheetTitle>
                </SheetHeader>

                <div className="flex flex-col gap-4 p-4">
                  <section className="flex flex-col gap-1.5">
                    <span className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {tNav("sectionNavigation")}
                    </span>
                    <nav
                      aria-label={tNav("primaryLabel")}
                      className="flex flex-col gap-1"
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
                  </section>

                  <Separator />

                  <section className="flex flex-col gap-1.5">
                    <span className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {tNav("sectionProgress")}
                    </span>
                    <div className="flex flex-col gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        className="justify-start"
                        onClick={handleOpenQuickSyncFromMobile}
                      >
                        <ListChecks
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
                        <span>{tQuickSync("openButtonTooltip")}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="justify-start"
                        onClick={handleOpenBackupFromMobile}
                      >
                        <Database
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
                        <span>{tBackup("sheetTitle")}</span>
                      </Button>
                    </div>
                  </section>

                  <Separator />

                  <section className="flex flex-col gap-2.5">
                    <span className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {tNav("sectionPreferences")}
                    </span>
                    <div className="flex items-center justify-between px-2">
                      <span className="text-sm font-medium text-foreground">
                        {tLocale("label")}
                      </span>
                      <LocaleSwitcher />
                    </div>
                    <div className="flex items-center justify-between px-2">
                      <span className="text-sm font-medium text-foreground">
                        {tTheme("label")}
                      </span>
                      <ThemeToggle />
                    </div>
                  </section>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <QuickSyncDialog
        open={quickSyncOpen}
        onOpenChange={setQuickSyncOpen}
        hideTrigger
      />
      <BackupSheet
        open={backupOpen}
        onOpenChange={setBackupOpen}
        hideTrigger
      />
    </>
  );
}
