"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { getRecipesByVendor, VENDORS } from "@/lib/game-data";
import { useProgressStore } from "@/store/use-progress-store";
import type { Recipe, RecipeCategory, VendorId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RecipeCard } from "@/components/catalog/recipe-card";

const PEARSON_CATEGORY_ORDER: readonly RecipeCategory[] = [
  "satchel",
  "camp-upgrade",
];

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

  const hasHydrated = useProgressStore((state) => state.hasHydrated);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materialsProgress = useProgressStore((state) => state.materials);
  const toggleRecipeCompleted = useProgressStore(
    (state) => state.toggleRecipeCompleted
  );

  const pearsonRecipes = useMemo(() => getRecipesByVendor("pearson"), []);
  const pearsonGroups = useMemo(
    () => groupRecipesByCategory(pearsonRecipes, PEARSON_CATEGORY_ORDER),
    [pearsonRecipes]
  );

  const pearsonCompletedCount = useMemo(() => {
    const completedSet = new Set(completedRecipeIds);
    return pearsonRecipes.filter((recipe) => completedSet.has(recipe.id))
      .length;
  }, [completedRecipeIds, pearsonRecipes]);

  if (!hasHydrated) {
    return <CatalogSkeleton />;
  }

  return (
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
            total: pearsonRecipes.length,
          })}
        </Badge>
      </div>

      {VENDORS.map((vendor) => {
        const vendorId: VendorId = vendor.id;

        if (vendorId !== "pearson") {
          return (
            <TabsContent key={vendorId} value={vendorId}>
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="font-serif text-lg">
                    {tCatalog("vendorComingSoonTitle")}
                  </CardTitle>
                  <CardDescription>
                    {tCatalog("vendorComingSoonDescription")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </TabsContent>
          );
        }

        return (
          <TabsContent
            key={vendorId}
            value={vendorId}
            className="flex flex-col gap-8"
          >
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
                    />
                  ))}
                </div>
              </section>
            ))}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
