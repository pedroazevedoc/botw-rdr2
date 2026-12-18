"use client";

import { useMemo } from "react";
import {
  ArrowRight,
  Backpack,
  CheckCircle2,
  Crosshair,
  Flame,
  Hammer,
  ListChecks,
  Shield,
  Tent,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MATERIALS_BY_ID, RECIPES } from "@/lib/game-data";
import { calculateHomeDashboard } from "@/lib/home-dashboard";
import { useProgressStore } from "@/store/use-progress-store";
import type { VendorId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCard } from "@/components/shared/metric-card";
import { QuickSyncDialog } from "@/components/shared/quick-sync-dialog";

const VENDOR_ITEMS: ReadonlyArray<{
  id: VendorId;
  icon: LucideIcon;
}> = [
  { id: "pearson", icon: Tent },
  { id: "trapper", icon: Flame },
  { id: "fence", icon: Shield },
];

function HomeDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function HomeDashboard() {
  const tHome = useTranslations("home");
  const tDash = useTranslations("home.dashboard");
  const tHunting = useTranslations("huntingListPage");
  const tVendors = useTranslations("vendors");

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materials = useProgressStore((state) => state.materials);

  const dashboard = useMemo(
    () =>
      calculateHomeDashboard(RECIPES, MATERIALS_BY_ID, {
        completedRecipeIds,
        materials,
      }),
    [completedRecipeIds, materials]
  );

  if (!hasHydrated) {
    return <HomeDashboardSkeleton />;
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold text-foreground">
            {tDash("title")}
          </h2>
          <p className="text-sm text-muted-foreground">{tDash("subtitle")}</p>
        </div>

        <QuickSyncDialog
          trigger={
            <Button type="button" variant="outline" size="sm">
              <ListChecks data-icon="inline-start" aria-hidden="true" />
              <span>{tDash("syncAction")}</span>
            </Button>
          }
        />
      </div>

      <Card>
        <CardContent className="pt-1">
          <Progress value={dashboard.overallPercent} className="gap-2.5">
            <ProgressLabel>{tDash("overallLabel")}</ProgressLabel>
            <ProgressValue>
              {() =>
                tDash("overallCount", {
                  completed: dashboard.completedRecipes,
                  total: dashboard.totalRecipes,
                  percent: dashboard.overallPercent,
                })
              }
            </ProgressValue>
          </Progress>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label={tDash("readyToCraftLabel")}
          value={dashboard.readyToCraftCount}
          icon={Hammer}
          toneClassName="text-status-delivered"
          description={tDash("readyToCraftHelp")}
          infoAriaLabel={tHunting("summaryInfoAria", {
            label: tDash("readyToCraftLabel"),
          })}
        />
        <MetricCard
          label={tHunting("summaryToHunt")}
          value={dashboard.unitsLeftToHunt}
          icon={Crosshair}
          toneClassName="text-status-missing"
          description={tHunting("summaryToHuntHelp")}
          infoAriaLabel={tHunting("summaryInfoAria", {
            label: tHunting("summaryToHunt"),
          })}
        />
        <MetricCard
          label={tHunting("summaryInInventory")}
          value={dashboard.unitsInInventory}
          icon={Backpack}
          toneClassName="text-status-inventory"
          description={tHunting("summaryInInventoryHelp")}
          infoAriaLabel={tHunting("summaryInfoAria", {
            label: tHunting("summaryInInventory"),
          })}
        />
        <MetricCard
          label={tHunting("summaryCraftedMaterials")}
          value={`${dashboard.craftedMaterialsCount}/${dashboard.totalMaterialsCount}`}
          icon={CheckCircle2}
          toneClassName="text-status-crafted"
          description={tHunting("summaryCraftedMaterialsHelp")}
          infoAriaLabel={tHunting("summaryInfoAria", {
            label: tHunting("summaryCraftedMaterials"),
          })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-bold text-foreground">
            {tHome("quickOverviewTitle")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {tHome("quickOverviewSubtitle")}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {VENDOR_ITEMS.map(({ id, icon: Icon }) => {
            const stats = dashboard.byVendor[id];
            return (
              <Card key={id} className="flex flex-col justify-between">
                <CardHeader className="gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xl">
                      {tVendors(`${id}.name`)}
                    </CardTitle>
                    <span className="flex size-8 items-center justify-center rounded-sm border border-border bg-secondary text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                  <CardDescription className="text-xs font-medium uppercase tracking-wider text-primary">
                    {tVendors(`${id}.role`)}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col gap-3">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {tVendors(`${id}.description`)}
                  </p>

                  <Progress value={stats.percent} className="gap-1.5">
                    <ProgressLabel className="text-xs font-normal text-muted-foreground">
                      {tDash("vendorProgressCount", {
                        completed: stats.completed,
                        total: stats.total,
                      })}
                    </ProgressLabel>
                    <ProgressValue className="text-xs">
                      {() => `${stats.percent}%`}
                    </ProgressValue>
                  </Progress>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2">
                  {stats.readyCount > 0 ? (
                    <Badge variant="delivered" className="tabular-nums">
                      {tDash("vendorReadyBadge", { count: stats.readyCount })}
                    </Badge>
                  ) : (
                    <span />
                  )}

                  <Button
                    variant="ghost"
                    size="xs"
                    nativeButton={false}
                    render={<Link href="/catalog" />}
                  >
                    <span>{tDash("openVendorCatalog")}</span>
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
