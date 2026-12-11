"use client";

import { useMemo, useState } from "react";
import { PackageOpen, RotateCcw, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { getRecipesByVendor, MATERIALS_BY_ID, VENDORS } from "@/lib/game-data";
import {
  DEFAULT_CATALOG_FILTERS,
  filterVendorRecipes,
  hasActiveCatalogFilters,
  type CatalogFilterState,
  type CatalogRecipeStatusFilter,
} from "@/lib/filters";
import { createRecipeSearchIndex, searchRecipeIds } from "@/lib/search";
import { useProgressStore } from "@/store/use-progress-store";
import type {
  MaterialId,
  Recipe,
  RecipeCategory,
  VendorId,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RecipeCard } from "@/components/catalog/recipe-card";
import {
  FilterChipGroup,
  type FilterChipOption,
} from "@/components/shared/filter-chip-group";
import { MaterialDetailSheet } from "@/components/shared/material-detail-sheet";
import {
  SearchFilterBar,
  type ActiveFilterBadge,
} from "@/components/shared/search-filter-bar";

const PEARSON_CATEGORY_ORDER: readonly RecipeCategory[] = [
  "satchel",
  "camp-upgrade",
];

const PEARSON_RECIPES = getRecipesByVendor("pearson");
const PEARSON_RECIPE_INDEX = createRecipeSearchIndex(
  PEARSON_RECIPES,
  MATERIALS_BY_ID
);

function groupRecipesByCategory(
  recipes: readonly Recipe[],
  order: readonly RecipeCategory[]
): Array<{ category: RecipeCategory; items: Recipe[] }> {
  const map = new Map<RecipeCategory, Recipe[]>();

  for (const recipe of recipes) {
    const group = map.get(recipe.category) ?? [];
    group.push(recipe);
    map.set(recipe.category, group);
  }

  return order
    .filter((category) => (map.get(category)?.length ?? 0) > 0)
    .map((category) => ({
      category,
      items: map.get(category) ?? [],
    }));
}

function CatalogSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-52 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function VendorCatalog() {
  const tCatalog = useTranslations("catalogPage");
  const tVendors = useTranslations("vendors");
  const tCategories = useTranslations("categories");
  const tSearch = useTranslations("search");
  const tFilters = useTranslations("filters");

  const [filters, setFilters] = useState<CatalogFilterState>(
    DEFAULT_CATALOG_FILTERS
  );
  const [selectedMaterialId, setSelectedMaterialId] =
    useState<MaterialId | null>(null);

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materialsProgress = useProgressStore((state) => state.materials);
  const toggleRecipeCompleted = useProgressStore(
    (state) => state.toggleRecipeCompleted
  );

  const matchingRecipeIds = useMemo(
    () => searchRecipeIds(PEARSON_RECIPE_INDEX, filters.query),
    [filters.query]
  );

  const filteredPearsonRecipes = useMemo(
    () =>
      filterVendorRecipes(
        PEARSON_RECIPES,
        { completedRecipeIds, materials: materialsProgress },
        filters,
        matchingRecipeIds
      ),
    [completedRecipeIds, materialsProgress, filters, matchingRecipeIds]
  );

  const pearsonGroups = useMemo(
    () => groupRecipesByCategory(filteredPearsonRecipes, PEARSON_CATEGORY_ORDER),
    [filteredPearsonRecipes]
  );

  const pearsonCompletedCount = useMemo(() => {
    const completedSet = new Set(completedRecipeIds);
    return PEARSON_RECIPES.filter((recipe) => completedSet.has(recipe.id))
      .length;
  }, [completedRecipeIds]);

  const categoryOptions: FilterChipOption<RecipeCategory | "all">[] = [
    { value: "all", label: tFilters("allFeminine") },
    { value: "satchel", label: tCategories("satchel") },
    { value: "camp-upgrade", label: tCategories("camp-upgrade") },
  ];

  const statusOptions: FilterChipOption<CatalogRecipeStatusFilter>[] = [
    { value: "all", label: tFilters("allFeminine") },
    { value: "pending", label: tFilters("recipePending") },
    { value: "ready", label: tFilters("recipeReady") },
    { value: "completed", label: tFilters("recipeCompleted") },
  ];

  const activeFilterBadges: ActiveFilterBadge[] = [];
  if (filters.category !== "all") {
    activeFilterBadges.push({
      id: "category",
      label: `${tFilters("categoryLabel")}: ${tCategories(filters.category)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, category: "all" })),
    });
  }
  if (filters.status !== "all") {
    const statusLabel =
      statusOptions.find((opt) => opt.value === filters.status)?.label ??
      filters.status;
    activeFilterBadges.push({
      id: "status",
      label: `${tFilters("statusLabel")}: ${statusLabel}`,
      onRemove: () => setFilters((prev) => ({ ...prev, status: "all" })),
    });
  }

  if (!hasHydrated) {
    return <CatalogSkeleton />;
  }

  return (
    <>
      <Tabs defaultValue="pearson" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            {VENDORS.map((vendor) => (
              <TabsTrigger key={vendor.id} value={vendor.id}>
                {tVendors(`${vendor.id}.name`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <Badge variant="outline">
            {tCatalog("progressSummary", {
              completed: pearsonCompletedCount,
              total: PEARSON_RECIPES.length,
            })}
          </Badge>
        </div>

        {VENDORS.map((vendor) => {
          const vendorId: VendorId = vendor.id;

          if (vendorId !== "pearson") {
            return (
              <TabsContent key={vendorId} value={vendorId}>
                <Empty className="border border-dashed border-border bg-card/50">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <PackageOpen aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle className="font-serif text-lg">
                      {tCatalog("vendorComingSoonTitle")}
                    </EmptyTitle>
                    <EmptyDescription>
                      {tCatalog("vendorComingSoonDescription")}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TabsContent>
            );
          }

          return (
            <TabsContent
              key={vendorId}
              value={vendorId}
              className="flex flex-col gap-6"
            >
              <SearchFilterBar
                query={filters.query}
                onQueryChange={(query) =>
                  setFilters((prev) => ({ ...prev, query }))
                }
                searchPlaceholder={tSearch("catalogPlaceholder")}
                resultsLabel={tSearch("resultsCount", {
                  shown: filteredPearsonRecipes.length,
                  total: PEARSON_RECIPES.length,
                })}
                sheetTitle={tFilters("catalogSheetTitle")}
                sheetDescription={tFilters("catalogSheetDescription")}
                activeFilters={activeFilterBadges}
                hasAnyFilter={hasActiveCatalogFilters(filters)}
                onClearAll={() => setFilters(DEFAULT_CATALOG_FILTERS)}
              >
                <FilterChipGroup
                  label={tFilters("categoryLabel")}
                  value={filters.category}
                  options={categoryOptions}
                  onChange={(category) =>
                    setFilters((prev) => ({ ...prev, category }))
                  }
                />
                <Separator />
                <FilterChipGroup
                  label={tFilters("statusLabel")}
                  value={filters.status}
                  options={statusOptions}
                  onChange={(status) =>
                    setFilters((prev) => ({ ...prev, status }))
                  }
                />
              </SearchFilterBar>

              {pearsonGroups.length === 0 ? (
                <Empty className="border border-dashed border-border bg-card/50">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <SearchX aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle className="font-serif text-lg">
                      {tFilters("emptyTitle")}
                    </EmptyTitle>
                    <EmptyDescription>
                      {tFilters("emptyDescription")}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setFilters(DEFAULT_CATALOG_FILTERS)}
                    >
                      <RotateCcw data-icon="inline-start" aria-hidden="true" />
                      <span>{tFilters("clear")}</span>
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <div className="flex flex-col gap-8">
                  {pearsonGroups.map(({ category, items }, index) => (
                    <section key={category} className="flex flex-col gap-4">
                      {index > 0 && <Separator />}
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-xl font-bold text-foreground">
                          {tCategories(category)}
                        </h2>
                        <Badge variant="secondary">{items.length}</Badge>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((recipe) => (
                          <RecipeCard
                            key={recipe.id}
                            recipe={recipe}
                            completedRecipeIds={completedRecipeIds}
                            materialsProgress={materialsProgress}
                            onToggleCompleted={toggleRecipeCompleted}
                            onInspectMaterial={setSelectedMaterialId}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      <MaterialDetailSheet
        materialId={selectedMaterialId}
        onOpenChange={(open) => {
          if (!open) setSelectedMaterialId(null);
        }}
      />
    </>
  );
}
