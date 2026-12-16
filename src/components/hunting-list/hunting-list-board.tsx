"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS, MATERIALS_BY_ID, RECIPES, VENDORS } from "@/lib/game-data";
import {
  DEFAULT_HUNTING_FILTERS,
  filterHuntingList,
  hasActiveHuntingFilters,
  type HuntingListFilterState,
} from "@/lib/filters";
import {
  calculateHuntingList,
  getHuntingListSummary,
  getMaterialMaxUnits,
} from "@/lib/hunting-list";
import { createMaterialSearchIndex, searchMaterialIds } from "@/lib/search";
import {
  DEFAULT_HUNTING_SORT,
  sortHuntingList,
  type HuntingListSortOption,
} from "@/lib/sorting";
import { useProgressStore } from "@/store/use-progress-store";
import type {
  DeliveryType,
  Locale,
  MaterialHuntingStatus,
  MaterialId,
  MaterialQuality,
  VendorId,
} from "@/types/game";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { HuntingMaterialCard } from "@/components/hunting-list/hunting-material-card";
import {
  FilterChipGroup,
  type FilterChipOption,
} from "@/components/shared/filter-chip-group";
import { MaterialDetailSheet } from "@/components/shared/material-detail-sheet";
import {
  SearchFilterBar,
  type ActiveFilterBadge,
} from "@/components/shared/search-filter-bar";
import { SortSelect, type SortOption } from "@/components/shared/sort-select";

const MATERIAL_SEARCH_INDEX = createMaterialSearchIndex(MATERIALS);

function HuntingListSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-48 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function HuntingListBoard() {
  const locale = useLocale() as Locale;
  const tPage = useTranslations("huntingListPage");
  const tSearch = useTranslations("search");
  const tFilters = useTranslations("filters");
  const tSorting = useTranslations("sorting");
  const tStatus = useTranslations("status");
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");
  const tVendors = useTranslations("vendors");

  const [filters, setFilters] = useState<HuntingListFilterState>(
    DEFAULT_HUNTING_FILTERS
  );
  const [sortBy, setSortBy] =
    useState<HuntingListSortOption>(DEFAULT_HUNTING_SORT);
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
      calculateHuntingList(
        RECIPES,
        {
          completedRecipeIds,
          materials: materialsProgress,
        },
        MATERIALS_BY_ID
      ),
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

  const sortedNeeds = useMemo(
    () => sortHuntingList(filteredNeeds, MATERIALS_BY_ID, sortBy, locale),
    [filteredNeeds, sortBy, locale]
  );

  const sortOptions: readonly SortOption<HuntingListSortOption>[] = [
    { value: "total-desc", label: tSorting("hunting.totalDesc") },
    { value: "total-asc", label: tSorting("hunting.totalAsc") },
    { value: "missing-desc", label: tSorting("hunting.missingDesc") },
    { value: "missing-asc", label: tSorting("hunting.missingAsc") },
    { value: "in-inventory-desc", label: tSorting("hunting.inInventoryDesc") },
    { value: "delivered-desc", label: tSorting("hunting.deliveredDesc") },
    { value: "name-asc", label: tSorting("hunting.nameAsc") },
  ];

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

  const vendorOptions: FilterChipOption<VendorId | "all">[] = [
    { value: "all", label: tFilters("all") },
    ...VENDORS.map((vendor) => ({
      value: vendor.id,
      label: tVendors(`${vendor.id}.name`),
    })),
  ];

  const activeFilterBadges: ActiveFilterBadge[] = [];
  if (filters.vendor !== "all") {
    activeFilterBadges.push({
      id: "vendor",
      label: `${tFilters("vendorLabel")}: ${tVendors(`${filters.vendor}.name`)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, vendor: "all" })),
    });
  }
  if (filters.status !== "all") {
    const label =
      statusOptions.find((opt) => opt.value === filters.status)?.label ??
      filters.status;
    activeFilterBadges.push({
      id: "status",
      label: `${tFilters("statusLabel")}: ${label}`,
      onRemove: () => setFilters((prev) => ({ ...prev, status: "all" })),
    });
  }
  if (filters.quality !== "all") {
    activeFilterBadges.push({
      id: "quality",
      label: `${tFilters("qualityLabel")}: ${tQuality(filters.quality)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, quality: "all" })),
    });
  }
  if (filters.deliveryType !== "all") {
    activeFilterBadges.push({
      id: "delivery",
      label: `${tFilters("deliveryLabel")}: ${tDelivery(filters.deliveryType)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, deliveryType: "all" })),
    });
  }

  if (!hasHydrated) {
    return <HuntingListSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryToHunt")}</CardDescription>
            <CardTitle className="text-3xl text-status-missing tabular-nums">
              {summary.totalUnitsToHunt}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryInInventory")}</CardDescription>
            <CardTitle className="text-3xl text-status-inventory tabular-nums">
              {summary.totalUnitsInInventory}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{tPage("summaryReadyDelivered")}</CardDescription>
            <CardTitle className="text-3xl text-status-delivered tabular-nums">
              {summary.deliveredCount}/{summary.totalMaterials}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {needs.length > 0 && (
        <SearchFilterBar
          query={filters.query}
          onQueryChange={(query) => setFilters((prev) => ({ ...prev, query }))}
          searchPlaceholder={tSearch("huntingPlaceholder")}
          resultsLabel={tSearch("resultsCount", {
            shown: filteredNeeds.length,
            total: needs.length,
          })}
          sheetTitle={tFilters("huntingSheetTitle")}
          sheetDescription={tFilters("huntingSheetDescription")}
          activeFilters={activeFilterBadges}
          hasAnyFilter={hasActiveHuntingFilters(filters)}
          onClearAll={() => setFilters(DEFAULT_HUNTING_FILTERS)}
          sortControl={
            <SortSelect
              value={sortBy}
              options={sortOptions}
              onChange={setSortBy}
              ariaLabel={tSorting("ariaLabel")}
            />
          }
        >
          <FilterChipGroup
            label={tFilters("vendorLabel")}
            value={filters.vendor}
            options={vendorOptions}
            onChange={(vendor) => setFilters((prev) => ({ ...prev, vendor }))}
          />
          <Separator />
          <FilterChipGroup
            label={tFilters("statusLabel")}
            value={filters.status}
            options={statusOptions}
            onChange={(status) => setFilters((prev) => ({ ...prev, status }))}
          />
          <Separator />
          <FilterChipGroup
            label={tFilters("qualityLabel")}
            value={filters.quality}
            options={qualityOptions}
            onChange={(quality) => setFilters((prev) => ({ ...prev, quality }))}
          />
          <Separator />
          <FilterChipGroup
            label={tFilters("deliveryLabel")}
            value={filters.deliveryType}
            options={deliveryOptions}
            onChange={(deliveryType) =>
              setFilters((prev) => ({ ...prev, deliveryType }))
            }
          />
        </SearchFilterBar>
      )}

      {needs.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card/50">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CheckCircle2
                className="text-status-delivered"
                aria-hidden="true"
              />
            </EmptyMedia>
            <EmptyTitle className="text-lg">
              {tPage("allDoneTitle")}
            </EmptyTitle>
            <EmptyDescription>{tPage("allDoneDescription")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : filteredNeeds.length === 0 ? (
        <Empty className="border border-dashed border-border bg-card/50">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-lg">
              {tFilters("emptyTitle")}
            </EmptyTitle>
            <EmptyDescription>{tFilters("emptyDescription")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilters(DEFAULT_HUNTING_FILTERS)}
            >
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              <span>{tFilters("clear")}</span>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sortedNeeds.map((need) => {
            const material = MATERIALS_BY_ID.get(need.materialId);
            if (!material) return null;
            const maxUnits = getMaterialMaxUnits(material);

            return (
              <HuntingMaterialCard
                key={need.materialId}
                need={need}
                material={material}
                onInspectMaterial={setSelectedMaterialId}
                onIncrementInventory={(id) =>
                  incrementInInventory(id, 1, maxUnits)
                }
                onDecrementInventory={decrementInInventory}
                onIncrementDelivered={(id, vendor) =>
                  incrementDelivered(id, vendor, 1, maxUnits)
                }
                onDecrementDelivered={decrementDelivered}
                onDeliverFromInventory={(id, vendor) =>
                  deliverFromInventory(id, vendor, 1, maxUnits)
                }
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
