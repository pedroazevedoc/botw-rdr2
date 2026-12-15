"use client";

import type { ComponentType } from "react";
import {
  Boxes,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type TrapperRuleKey =
  | "ruleIndependentStock"
  | "ruleSafeStorage"
  | "ruleSharedStalls"
  | "ruleLegendaryPelts";

const TRAPPER_RULES: ReadonlyArray<{
  key: TrapperRuleKey;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}> = [
  { key: "ruleIndependentStock", icon: Boxes },
  { key: "ruleSafeStorage", icon: ShieldCheck },
  { key: "ruleSharedStalls", icon: Store },
  { key: "ruleLegendaryPelts", icon: Sparkles },
];

export function TrapperInfoSheet() {
  const tInfo = useTranslations("vendors.trapper.info");
  const tTrapper = useTranslations("vendors.trapper");
  const locations = tInfo.raw("locationsList") as string[];

  return (
    <Sheet>
      <SheetTrigger
        render={<Button type="button" variant="outline" size="sm" />}
      >
        <MapPin data-icon="inline-start" aria-hidden="true" />
        <span>{tInfo("buttonLabel")}</span>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-md"
      >
        <SheetHeader className="gap-1.5 pb-0">
          <SheetTitle className="text-xl">
            {tInfo("title")}
          </SheetTitle>
          <SheetDescription>{tTrapper("description")}</SheetDescription>
        </SheetHeader>

        {/* How it works */}
        <div className="flex flex-col gap-5 px-4 pb-6">
          <Separator />

          <section className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
              {tInfo("howItWorksTitle")}
            </h3>

            <ul className="flex flex-col gap-2.5">
              {TRAPPER_RULES.map(({ key, icon: Icon }) => (
                <li
                  key={key}
                  className="flex items-start gap-2.5 rounded-md border border-border bg-card/70 px-3 py-2.5 text-sm leading-relaxed text-foreground/90"
                >
                  <Icon
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden={true}
                  />
                  <span>{tInfo(key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <Separator />

          {/* Locations */}
          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
                {tInfo("locationsTitle")}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tInfo("locationsNote")}
              </p>
            </div>

            <ol className="flex flex-col gap-2">
              {locations.map((location, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 rounded-md border border-border bg-background/60 px-3 py-2 text-sm leading-relaxed text-foreground/90"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary tabular-nums">
                    {index + 1}
                  </span>
                  <span>{location}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
