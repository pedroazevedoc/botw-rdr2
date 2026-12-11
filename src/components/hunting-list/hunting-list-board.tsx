"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { MATERIALS, MATERIALS_BY_ID, RECIPES } from "@/lib/game-data";
import {
  DEFAULT_HUNTING_FILTERS,
  filterHuntingList,
  hasActiveHuntingFilters,
  type HuntingListFilterState,
} from "@/lib/filters";
import {
  calculateHuntingList,
  getHuntingListSummary,
} from "@/lib/hunting-list";
import { createMaterialSearchIndex, searchMaterialIds } from "@/lib/search";
import { useProgressStore } from "@/store/use-progress-store";
import type {
  DeliveryType,
  MaterialHuntingStatus,
  MaterialId,
  MaterialQuality,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HuntingMaterialCard } from "@/components/hunting-list/hunting-material-card";
import {
  FilterChipGroup,
  type FilterChipOption,
} from "@/components/shared/filter-chip-group";
import { MaterialDetailSheet } from "@/components/shared/material-detail-sheet";
import { SearchInput } from "@/components/shared/search-input";

const MATERIAL_SEARCH_INDEX = createMaterialSearchIndex(MATERIALS);

function HuntingListSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
      <Skeleton className="h-28 w-full rounded-lg" />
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
  const tSearch = useTranslations("search");
  const tFilters = useTranslations("filters");
  const tStatus = useTranslations("status");
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");

  const [filters, setFilters] = useState<HuntingListFilterState>(
    DEFAULT_HUNTING_FILTERS
  );
  const [selectedMaterialId, setSelectedMaterialId] =
    useState<MaterialId | null>(null);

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

  const matchingIds = useMemo(
    () => searchMaterialIds(MATERIAL_SEARCH_INDEX, filters.query),
    [filters.query]
  );

  const filteredNeeds = useMemo(
    () => filterHuntingList(needs, MATERIALS_BY_ID, filters, matchingIds),
    [needs, filters, matchingIds]
  );

  const filtersActive = hasActiveHuntingFilters(filters);

  const statusOptions: FilterChipOption<MaterialHuntingStatus | "all">[] = [
    { value: "all", label: tFilters("all") },
    { value: "missing", label: tStatus("missing") },
    { value: "in-inventory", label: tStatus("inInventory") },
    { value: "delivered", label: tStatus("delivered") },
  ];

  const qualityOptions: FilterChipOption<MaterialQuality | "all">[] = [
    { value: "all", label: tFilters("allFeminine") },
    { value: "perfect", label: tQuality("perfect") },
    { value: "legendary", label: tQuality("legendary") },
    { value: "any", label: tQuality("any") },
  ];

  const deliveryOptions: FilterChipOption<DeliveryType | "all">[] = [
    { value: "all", label: tFilters("all") },
    { value: "pelt", label: tDelivery("pelt") },
    { value: "carcass", label: tDelivery("carcass") },
    { value: "part", label: tDelivery("part") },
    { value: "unique", label: tDelivery("unique") },
  ];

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

      {needs.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <SearchInput
                  value={filters.query}
                  onChange={(query) =>
                    setFilters((prev) => ({ ...prev, query }))
                  }
                  placeholder={tSearch("huntingPlaceholder")}
                />
              </div>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <Badge variant="outline">
                  {tSearch("resultsCount", {
                    shown: filteredNeeds.length,
                    total: needs.length,
                  })}
                </Badge>
                {filtersActive && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setFilters(DEFAULT_HUNTING_FILTERS)}
                  >
                    <RotateCcw data-icon="inline-start" aria-hidden="true" />
                    <span>{tFilters("clear")}</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <FilterChipGroup
                label={tFilters("statusLabel")}
                value={filters.status}
                options={statusOptions}
                onChange={(status) =>
                  setFilters((prev) => ({ ...prev, status }))
                }
              />
              <FilterChipGroup
                label={tFilters("qualityLabel")}
                value={filters.quality}
                options={qualityOptions}
                onChange={(quality) =>
                  setFilters((prev) => ({ ...prev, quality }))
                }
              />
              <FilterChipGroup
                label={tFilters("deliveryLabel")}
                value={filters.deliveryType}
                options={deliveryOptions}
                onChange={(deliveryType) =>
                  setFilters((prev) => ({ ...prev, deliveryType }))
                }
              />
            </div>
          </CardContent>
        </Card>
      )}

      {needs.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="font-serif text-lg">
              {tPage("allDoneTitle")}
            </CardTitle>
            <CardDescription>{tPage("allDoneDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : filteredNeeds.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="font-serif text-lg">
              {tFilters("emptyTitle")}
            </CardTitle>
            <CardDescription>{tFilters("emptyDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilters(DEFAULT_HUNTING_FILTERS)}
            >
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              <span>{tFilters("clear")}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredNeeds.map((need) => {
            const material = MATERIALS_BY_ID.get(need.materialId);
            if (!material) return null;

            return (
              <HuntingMaterialCard
                key={need.materialId}
                need={need}
                material={material}
                onInspectMaterial={setSelectedMaterialId}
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

      <MaterialDetailSheet
        materialId={selectedMaterialId}
        onOpenChange={(open) => {
          if (!open) setSelectedMaterialId(null);
        }}
      />
    </div>
  );
}
