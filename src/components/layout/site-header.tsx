"use client";

import * as React from "react";
import { BookOpen, Compass, Crosshair, Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface NavItem {
  href: "/catalog" | "/hunting-list";
  labelKey: "catalog" | "huntingList";
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/catalog", labelKey: "catalog", icon: BookOpen },
  { href: "/hunting-list", labelKey: "huntingList", icon: Crosshair },
];

export function SiteHeader() {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/90 bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-primary/40 bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Compass className="h-4 w-4" aria-hidden="true" />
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
            {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
              const isActive =
                pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tNav(labelKey)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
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
                    className="h-9 w-9 border-border/80 bg-card/80"
                  />
                }
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-72 bg-card p-0">
                <SheetHeader className="border-b border-border/80 px-4 py-4">
                  <SheetTitle className="font-serif text-left text-lg">
                    {tBrand("name")}
                  </SheetTitle>
                </SheetHeader>
                <nav
                  aria-label={tNav("primaryLabel")}
                  className="flex flex-col gap-1 p-3"
                >
                  {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
                    const isActive =
                      pathname === href || pathname.startsWith(`${href}/`);

                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-primary/12 text-primary"
                            : "text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{tNav(labelKey)}</span>
                      </Link>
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
