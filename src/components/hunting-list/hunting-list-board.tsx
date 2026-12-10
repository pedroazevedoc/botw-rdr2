"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { MATERIALS_BY_ID, RECIPES } from "@/lib/game-data";
import {
  calculateHuntingList,
  getHuntingListSummary,
} from "@/lib/hunting-list";
import { useProgressStore } from "@/store/use-progress-store";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HuntingMaterialCard } from "@/components/hunting-list/hunting-material-card";

function HuntingListSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-48 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function HuntingListBoard() {
  const tPage = useTranslations("huntingListPage");

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materialsProgress = useProgressStore((state) => state.materials);
  const incrementInInventory = useProgressStore(
    (state) => state.incrementInInventory
  );
  const decrementInInventory = useProgressStore(
    (state) => state.decrementInInventory
  );
  const incrementDelivered = useProgressStore(
    (state) => state.incrementDelivered
  );
  const decrementDelivered = useProgressStore(
    (state) => state.decrementDelivered
  );
  const deliverFromInventory = useProgressStore(
    (state) => state.deliverFromInventory
  );

  const needs = useMemo(
    () =>
      calculateHuntingList(RECIPES, {
        completedRecipeIds,
        materials: materialsProgress,
      }),
    [completedRecipeIds, materialsProgress]
  );

  const summary = useMemo(() => getHuntingListSummary(needs), [needs]);

  if (!hasHydrated) {
    return <HuntingListSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryToHunt")}</CardDescription>
            <CardTitle className="font-serif text-3xl text-status-missing tabular-nums">
              {summary.totalUnitsToHunt}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryInInventory")}</CardDescription>
            <CardTitle className="font-serif text-3xl text-status-inventory tabular-nums">
              {summary.totalUnitsInInventory}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryReadyDelivered")}</CardDescription>
            <CardTitle className="font-serif text-3xl text-status-delivered tabular-nums">
              {summary.deliveredCount}/{summary.totalMaterials}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {needs.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="font-serif text-lg">
              {tPage("allDoneTitle")}
            </CardTitle>
            <CardDescription>{tPage("allDoneDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {needs.map((need) => {
            const material = MATERIALS_BY_ID.get(need.materialId);
            if (!material) return null;

            return (
              <HuntingMaterialCard
                key={need.materialId}
                need={need}
                material={material}
                onIncrementInventory={incrementInInventory}
                onDecrementInventory={decrementInInventory}
                onIncrementDelivered={incrementDelivered}
                onDecrementDelivered={decrementDelivered}
                onDeliverFromInventory={deliverFromInventory}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
