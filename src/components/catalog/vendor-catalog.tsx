"use client";

import { useMemo, useState } from "react";
import {
  ChevronsDownUp,
  ChevronsUpDown,
  LayoutGrid,
  Layers,
  RotateCcw,
  SearchX,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  getRecipesByVendor,
  MATERIALS_BY_ID,
  RECIPES,
  RECIPES_BY_ID,
  VENDORS,
} from "@/lib/game-data";
import {
  calculateCraftMaterialConsumption,
  getImpliedLegendaryDeliveries,
  invertDeliveredAdjustments,
} from "@/lib/hunting-list";
import {
  DEFAULT_CATALOG_FILTERS,
  filterVendorRecipes,
  hasActiveCatalogFilters,
  type CatalogFilterState,
  type CatalogRecipeStatusFilter,
} from "@/lib/filters";
import {
  collectRecipesWithPrerequisites,
  collectRecipeWithPrerequisites,
  getSectionBatchState,
} from "@/lib/quick-sync";
import { createRecipeSearchIndex, searchRecipeIds } from "@/lib/search";
import {
  DEFAULT_CATALOG_SORT,
  sortCatalogRecipes,
  type CatalogSortOption,
} from "@/lib/sorting";
import { useViewMode } from "@/hooks/use-view-mode";
import { useProgressStore } from "@/store/use-progress-store";
import type {
  Locale,
  MaterialId,
  Recipe,
  RecipeCategory,
  RecipeId,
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "@/components/ui/toast";
import { CatalogSection } from "@/components/catalog/catalog-section";
import { CatalogTable } from "@/components/catalog/catalog-table";
import { TrapperInfoSheet } from "@/components/catalog/trapper-info-sheet";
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
import { ViewModeToggle } from "@/components/shared/view-mode-toggle";

const VENDOR_CATEGORY_ORDER: Record<VendorId, readonly RecipeCategory[]> = {
  pearson: [
    "satchel",
    "arthurs-lodging",
    "johns-lodging",
    "camp-tables",
    "chuckwagon",
    "main-campfire",
    "scout-campfire",
  ],
  trapper: [
    "saddle",
    "hat",
    "coat",
    "vest",
    "chaps",
    "boots",
    "gloves",
    "accessory",
  ],
  fence: ["talisman", "trinket"],
};

type TrapperGroupMode = "category" | "outfitSet";

interface RecipeSectionGroup {
  key: string;
  title: string;
  items: Recipe[];
}

const RECIPES_BY_VENDOR: Record<VendorId, readonly Recipe[]> = {
  pearson: getRecipesByVendor("pearson"),
  trapper: getRecipesByVendor("trapper"),
  fence: getRecipesByVendor("fence"),
};

const RECIPE_INDEX_BY_VENDOR = {
  pearson: createRecipeSearchIndex(RECIPES_BY_VENDOR.pearson, MATERIALS_BY_ID),
  trapper: createRecipeSearchIndex(RECIPES_BY_VENDOR.trapper, MATERIALS_BY_ID),
  fence: createRecipeSearchIndex(RECIPES_BY_VENDOR.fence, MATERIALS_BY_ID),
};

function groupRecipesByCategory(
  recipes: readonly Recipe[],
  order: readonly RecipeCategory[],
  getCategoryLabel: (category: RecipeCategory) => string
): RecipeSectionGroup[] {
  const map = new Map<RecipeCategory, Recipe[]>();

  for (const recipe of recipes) {
    const group = map.get(recipe.category) ?? [];
    group.push(recipe);
    map.set(recipe.category, group);
  }

  return order
    .filter((category) => (map.get(category)?.length ?? 0) > 0)
    .map((category) => ({
      key: category,
      title: getCategoryLabel(category),
      items: map.get(category) ?? [],
    }));
}

function groupTrapperRecipesByOutfitSet(
  recipes: readonly Recipe[],
  locale: Locale,
  standaloneTitle: string,
  saddlesTitle: string
): RecipeSectionGroup[] {
  const outfitMap = new Map<string, { title: string; items: Recipe[] }>();
  const standalone: Recipe[] = [];
  const saddles: Recipe[] = [];

  for (const recipe of recipes) {
    if (recipe.outfitSet) {
      const setKey = recipe.outfitSet.en;
      const existing = outfitMap.get(setKey);
      if (existing) {
        existing.items.push(recipe);
      } else {
        outfitMap.set(setKey, {
          title: recipe.outfitSet[locale],
          items: [recipe],
        });
      }
    } else if (recipe.category === "saddle") {
      saddles.push(recipe);
    } else {
      standalone.push(recipe);
    }
  }

  const sections: RecipeSectionGroup[] = Array.from(outfitMap.entries()).map(
    ([setKey, group]) => ({
      key: `set:${setKey}`,
      title: group.title,
      items: group.items,
    })
  );

  if (standalone.length > 0) {
    sections.push({
      key: "trapper:standalone",
      title: standaloneTitle,
      items: standalone,
    });
  }

  if (saddles.length > 0) {
    sections.push({
      key: "trapper:saddles",
      title: saddlesTitle,
      items: saddles,
    });
  }

  return sections;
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
  const locale = useLocale() as Locale;
  const tCatalog = useTranslations("catalogPage");
  const tVendors = useTranslations("vendors");
  const tCategories = useTranslations("categories");
  const tSearch = useTranslations("search");
  const tFilters = useTranslations("filters");
  const tSorting = useTranslations("sorting");
  const tToast = useTranslations("toast");

  const [activeVendor, setActiveVendor] = useState<VendorId>("pearson");
  const [trapperGroupBy, setTrapperGroupBy] =
    useState<TrapperGroupMode>("outfitSet");
  const [filters, setFilters] = useState<CatalogFilterState>(
    DEFAULT_CATALOG_FILTERS
  );
  const [sortBy, setSortBy] =
    useState<CatalogSortOption>(DEFAULT_CATALOG_SORT);
  const [viewMode, setViewMode] = useViewMode("botw-rdr2-view-mode:catalog");
  const [sectionOpenOverrides, setSectionOpenOverrides] = useState<
    Record<string, boolean>
  >({});
  const [selectedMaterialId, setSelectedMaterialId] =
    useState<MaterialId | null>(null);

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materialsProgress = useProgressStore((state) => state.materials);
  const setRecipeCompleted = useProgressStore(
    (state) => state.setRecipeCompleted
  );
  const setRecipesCompletedBatch = useProgressStore(
    (state) => state.setRecipesCompletedBatch
  );

  const completedRecipeSet = useMemo(
    () => new Set(completedRecipeIds),
    [completedRecipeIds]
  );

  const impliedLegendaryDeliveries = useMemo(
    () =>
      getImpliedLegendaryDeliveries(
        RECIPES,
        completedRecipeSet,
        MATERIALS_BY_ID
      ),
    [completedRecipeSet]
  );

  const handleToggleRecipe = (recipeId: RecipeId) => {
    const wasCompleted = completedRecipeSet.has(recipeId);

    if (wasCompleted) {
      setRecipeCompleted(recipeId, false);
      return;
    }

    const idsToComplete = collectRecipeWithPrerequisites(
      recipeId,
      RECIPES_BY_ID
    );
    const newlyCompletedIds = idsToComplete.filter(
      (id) => !completedRecipeSet.has(id)
    );

    if (newlyCompletedIds.length === 0) return;

    const consumption = calculateCraftMaterialConsumption(
      newlyCompletedIds,
      RECIPES_BY_ID,
      MATERIALS_BY_ID,
      materialsProgress
    );

    setRecipesCompletedBatch(newlyCompletedIds, true, consumption);

    const recipe = RECIPES_BY_ID.get(recipeId);
    if (!recipe) return;

    const autoPrereqCount = newlyCompletedIds.length - 1;
    const title =
      autoPrereqCount > 0
        ? tToast("recipeCraftedWithPrereqs", {
            name: recipe.name[locale],
            count: autoPrereqCount,
          })
        : tToast("recipeCrafted", { name: recipe.name[locale] });

    const id = toast.add({
      type: "success",
      title,
      actionProps: {
        children: tToast("undo"),
        onClick: () => {
          setRecipesCompletedBatch(
            newlyCompletedIds,
            false,
            invertDeliveredAdjustments(consumption)
          );
          toast.close(id);
        },
      },
    });
  };

  const handleToggleSection = (title: string, items: readonly Recipe[]) => {
    const { allCompleted } = getSectionBatchState(items, completedRecipeSet);

    if (allCompleted) {
      const idsToUnmark = items
        .map((r) => r.id)
        .filter((id) => completedRecipeSet.has(id));
      if (idsToUnmark.length === 0) return;

      setRecipesCompletedBatch(idsToUnmark, false);

      const id = toast.add({
        type: "info",
        title: tToast("sectionUnmarked", {
          section: title,
          count: idsToUnmark.length,
        }),
        actionProps: {
          children: tToast("undo"),
          onClick: () => {
            setRecipesCompletedBatch(idsToUnmark, true);
            toast.close(id);
          },
        },
      });
      return;
    }

    const idsToComplete = collectRecipesWithPrerequisites(
      items.map((r) => r.id),
      RECIPES_BY_ID
    );
    const newlyCompletedIds = idsToComplete.filter(
      (id) => !completedRecipeSet.has(id)
    );
    if (newlyCompletedIds.length === 0) return;

    const consumption = calculateCraftMaterialConsumption(
      newlyCompletedIds,
      RECIPES_BY_ID,
      MATERIALS_BY_ID,
      materialsProgress
    );

    setRecipesCompletedBatch(newlyCompletedIds, true, consumption);

    const id = toast.add({
      type: "success",
      title: tToast("sectionMarked", {
        section: title,
        count: newlyCompletedIds.length,
      }),
      actionProps: {
        children: tToast("undo"),
        onClick: () => {
          setRecipesCompletedBatch(
            newlyCompletedIds,
            false,
            invertDeliveredAdjustments(consumption)
          );
          toast.close(id);
        },
      },
    });
  };

  const activeVendorRecipes = RECIPES_BY_VENDOR[activeVendor];
  const activeVendorCategories = VENDOR_CATEGORY_ORDER[activeVendor];

  const handleVendorChange = (nextVendor: string) => {
    const vendor = nextVendor as VendorId;
    setActiveVendor(vendor);
    setFilters((prev) => ({
      ...prev,
      category: "all",
    }));
    if (
      vendor === "pearson" &&
      (sortBy === "price-asc" || sortBy === "price-desc")
    ) {
      setSortBy(DEFAULT_CATALOG_SORT);
    }
  };

  const matchingRecipeIds = useMemo(
    () => searchRecipeIds(RECIPE_INDEX_BY_VENDOR[activeVendor], filters.query),
    [activeVendor, filters.query]
  );

  const filteredRecipes = useMemo(
    () =>
      filterVendorRecipes(
        activeVendorRecipes,
        { completedRecipeIds, materials: materialsProgress },
        filters,
        matchingRecipeIds,
        impliedLegendaryDeliveries
      ),
    [
      activeVendorRecipes,
      completedRecipeIds,
      materialsProgress,
      filters,
      matchingRecipeIds,
      impliedLegendaryDeliveries,
    ]
  );

  const recipeGroups = useMemo(() => {
    const rawGroups =
      activeVendor === "trapper" && trapperGroupBy === "outfitSet"
        ? groupTrapperRecipesByOutfitSet(
            filteredRecipes,
            locale,
            tCatalog("standaloneClothingTitle"),
            tCatalog("saddlesSectionTitle")
          )
        : groupRecipesByCategory(
            filteredRecipes,
            activeVendorCategories,
            (category) => tCategories(category)
          );

    if (sortBy === "default") {
      return rawGroups;
    }

    const progressSnapshot = {
      completedRecipeIds,
      materials: materialsProgress,
    };

    return rawGroups.map((group) => ({
      ...group,
      items: sortCatalogRecipes(
        group.items,
        progressSnapshot,
        sortBy,
        locale,
        impliedLegendaryDeliveries
      ),
    }));
  }, [
    activeVendor,
    trapperGroupBy,
    filteredRecipes,
    locale,
    activeVendorCategories,
    tCatalog,
    tCategories,
    sortBy,
    completedRecipeIds,
    materialsProgress,
    impliedLegendaryDeliveries,
  ]);

  const sortOptions: SortOption<CatalogSortOption>[] = [
    { value: "default", label: tSorting("catalog.default") },
    { value: "ready-first", label: tSorting("catalog.readyFirst") },
    { value: "name-asc", label: tSorting("catalog.nameAsc") },
    ...(activeVendor !== "pearson"
      ? [
          {
            value: "price-asc" as const,
            label: tSorting("catalog.priceAsc"),
          },
          {
            value: "price-desc" as const,
            label: tSorting("catalog.priceDesc"),
          },
        ]
      : []),
  ];

  const completedCount = useMemo(() => {
    const completedSet = new Set(completedRecipeIds);
    return activeVendorRecipes.filter((recipe) => completedSet.has(recipe.id))
      .length;
  }, [activeVendorRecipes, completedRecipeIds]);

  const categoryOptions: FilterChipOption<RecipeCategory | "all">[] = [
    { value: "all", label: tFilters("allFeminine") },
    ...activeVendorCategories.map((category) => ({
      value: category,
      label: tCategories(category),
    })),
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
      <Tabs
        value={activeVendor}
        onValueChange={handleVendorChange}
        className="flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            {VENDORS.map((vendor) => (
              <TabsTrigger key={vendor.id} value={vendor.id}>
                {tVendors(`${vendor.id}.name`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            {activeVendor === "trapper" && (
              <>
                {viewMode === "grid" && (
                  <ToggleGroup
                    variant="outline"
                    size="sm"
                    spacing={0}
                    value={[trapperGroupBy]}
                    onValueChange={(values) => {
                      const next = values[0] as TrapperGroupMode | undefined;
                      if (next) setTrapperGroupBy(next);
                    }}
                    aria-label={tCatalog("groupByLabel")}
                  >
                    <ToggleGroupItem value="outfitSet">
                      <Layers data-icon="inline-start" aria-hidden="true" />
                      <span>{tCatalog("groupByOutfitSet")}</span>
                    </ToggleGroupItem>
                    <ToggleGroupItem value="category">
                      <LayoutGrid data-icon="inline-start" aria-hidden="true" />
                      <span>{tCatalog("groupByCategory")}</span>
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}

                <TrapperInfoSheet />
              </>
            )}

            <Badge variant="outline" className="tabular-nums">
              {tCatalog("progressSummary", {
                completed: completedCount,
                total: activeVendorRecipes.length,
              })}
            </Badge>
          </div>
        </div>

        <TabsContent value={activeVendor} className="flex flex-col gap-6">
          <SearchFilterBar
            query={filters.query}
            onQueryChange={(query) =>
              setFilters((prev) => ({ ...prev, query }))
            }
            searchPlaceholder={tSearch("catalogPlaceholder")}
            resultsLabel={tSearch("resultsCount", {
              shown: filteredRecipes.length,
              total: activeVendorRecipes.length,
            })}
            sheetTitle={tFilters("catalogSheetTitle")}
            sheetDescription={tFilters("catalogSheetDescription")}
            activeFilters={activeFilterBadges}
            hasAnyFilter={hasActiveCatalogFilters(filters)}
            onClearAll={() => setFilters(DEFAULT_CATALOG_FILTERS)}
            viewModeControl={
              <ViewModeToggle value={viewMode} onChange={setViewMode} />
            }
            sortControl={
              viewMode === "grid" ? (
                <SortSelect
                  value={sortBy}
                  options={sortOptions}
                  onChange={setSortBy}
                  ariaLabel={tSorting("ariaLabel")}
                />
              ) : undefined
            }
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
              onChange={(status) => setFilters((prev) => ({ ...prev, status }))}
            />
          </SearchFilterBar>

          {recipeGroups.length === 0 ? (
            <Empty className="border border-dashed border-border bg-card/50">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle className="text-lg">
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
          ) : viewMode === "table" ? (
            <CatalogTable
              key={activeVendor}
              vendor={activeVendor}
              recipes={filteredRecipes}
              completedRecipeIds={completedRecipeIds}
              materialsProgress={materialsProgress}
              impliedLegendaryDeliveries={impliedLegendaryDeliveries}
              onToggleCompleted={handleToggleRecipe}
              onInspectMaterial={setSelectedMaterialId}
            />
          ) : (
            (() => {
              const hasSearchQuery = filters.query.trim().length > 0;
              const sectionsWithState = recipeGroups.map((group) => {
                const sectionState = getSectionBatchState(
                  group.items,
                  completedRecipeSet
                );
                const isOpen = hasSearchQuery
                  ? true
                  : (sectionOpenOverrides[group.key] ??
                    !sectionState.allCompleted);
                return { group, sectionState, isOpen };
              });

              const allCollapsed = sectionsWithState.every(
                (section) => !section.isOpen
              );

              const handleToggleAllSections = () => {
                const nextOpen = allCollapsed;
                setSectionOpenOverrides((prev) => {
                  const next = { ...prev };
                  for (const { group } of sectionsWithState) {
                    next[group.key] = nextOpen;
                  }
                  return next;
                });
              };

              return (
                <div className="flex flex-col gap-6">
                  {sectionsWithState.length > 1 && !hasSearchQuery && (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={handleToggleAllSections}
                      >
                        {allCollapsed ? (
                          <>
                            <ChevronsUpDown
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                            <span>{tCatalog("expandAllSections")}</span>
                          </>
                        ) : (
                          <>
                            <ChevronsDownUp
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                            <span>{tCatalog("collapseAllSections")}</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  <div className="flex flex-col gap-8">
                    {sectionsWithState.map(
                      ({ group, sectionState, isOpen }, index) => (
                        <CatalogSection
                          key={group.key}
                          title={group.title}
                          items={group.items}
                          isOpen={isOpen}
                          onOpenChange={(nextOpen) =>
                            setSectionOpenOverrides((prev) => ({
                              ...prev,
                              [group.key]: nextOpen,
                            }))
                          }
                          showDivider={index > 0}
                          sectionState={sectionState}
                          completedRecipeIds={completedRecipeIds}
                          materialsProgress={materialsProgress}
                          impliedLegendaryDeliveries={
                            impliedLegendaryDeliveries
                          }
                          onToggleSection={() =>
                            handleToggleSection(group.title, group.items)
                          }
                          onToggleRecipe={handleToggleRecipe}
                          onInspectMaterial={setSelectedMaterialId}
                        />
                      )
                    )}
                  </div>
                </div>
              );
            })()
          )}
        </TabsContent>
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
