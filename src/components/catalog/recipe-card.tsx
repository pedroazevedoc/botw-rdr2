"use client";

import { Check, CheckCircle2, CircleDollarSign, Info, Lock, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS_BY_ID } from "@/lib/game-data";
import { getRecipeProgress } from "@/lib/hunting-list";
import { cn } from "@/lib/utils";
import type {
  Locale,
  MaterialId,
  MaterialProgress,
  Recipe,
  RecipeId,
  VendorId,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";

interface RecipeCardProps {
  recipe: Recipe;
  completedRecipeIds: readonly RecipeId[];
  materialsProgress: Record<string, MaterialProgress>;
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >;
  onToggleCompleted: (recipeId: RecipeId) => void;
  onInspectMaterial: (materialId: MaterialId) => void;
}

export function RecipeCard({
  recipe,
  completedRecipeIds,
  materialsProgress,
  impliedLegendaryDeliveries,
  onToggleCompleted,
  onInspectMaterial,
}: RecipeCardProps) {
  const locale = useLocale() as Locale;
  const tCatalog = useTranslations("catalogPage");
  const tStatus = useTranslations("status");
  const tSheet = useTranslations("materialSheet");

  const progressInfo = getRecipeProgress(
    recipe,
    {
      completedRecipeIds: completedRecipeIds as RecipeId[],
      materials: materialsProgress,
    },
    impliedLegendaryDeliveries
  );

  return (
    <Card
      className={cn(
        "flex flex-col justify-between transition-opacity",
        progressInfo.isCompleted && "opacity-75"
      )}
    >
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle
            className={cn(
              "font-serif text-base leading-snug",
              progressInfo.isCompleted && "line-through text-muted-foreground"
            )}
          >
            {recipe.name[locale]}
          </CardTitle>

          {progressInfo.isCompleted ? (
            <Badge
              variant="outline"
              className="shrink-0 border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
            >
              {tStatus("completed")}
            </Badge>
          ) : progressInfo.readyToCraft ? (
            <Badge
              variant="outline"
              className="shrink-0 border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
            >
              {tCatalog("readyToCraft")}
            </Badge>
          ) : (
            <Badge variant="secondary" className="shrink-0">
              {progressInfo.satisfiedIngredientsCount}/
              {progressInfo.totalIngredientsCount}
            </Badge>
          )}
        </div>

        {(recipe.outfitSet || recipe.price > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {recipe.outfitSet && (
              <Badge variant="outline">
                {tCatalog("outfitSetLabel", { set: recipe.outfitSet[locale] })}
              </Badge>
            )}
            {recipe.price > 0 && (
              <Badge variant="secondary" className="tabular-nums">
                <CircleDollarSign />
                {tCatalog("priceLabel", { price: recipe.price.toFixed(2) })}
              </Badge>
            )}
          </div>
        )}

        {!progressInfo.isCompleted && !progressInfo.prerequisitesMet && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{tCatalog("prerequisitesPending")}</span>
          </div>
        )}
      </CardHeader>

      <CardContent>
        <ItemGroup className="gap-1.5">
          {recipe.ingredients.map((ingredient) => {
            const material = MATERIALS_BY_ID.get(ingredient.materialId);
            const matProgress = materialsProgress[ingredient.materialId];
            const explicitDelivered =
              matProgress?.deliveredByVendor?.[recipe.vendor] ?? 0;
            const impliedDelivered =
              impliedLegendaryDeliveries?.get(ingredient.materialId)?.[
                recipe.vendor
              ] ?? 0;
            const delivered = Math.max(explicitDelivered, impliedDelivered);
            const inInventory = matProgress?.inInventory ?? 0;
            const isSatisfied =
              progressInfo.isCompleted || delivered >= ingredient.quantity;
            const displayedCount = progressInfo.isCompleted
              ? ingredient.quantity
              : Math.min(delivered, ingredient.quantity);
            const materialName = material
              ? material.name[locale]
              : ingredient.materialId;

            return (
              <Item
                key={ingredient.materialId}
                variant="muted"
                size="xs"
                className="flex-nowrap cursor-pointer text-left hover:bg-accent"
                render={
                  <button
                    type="button"
                    onClick={() => onInspectMaterial(ingredient.materialId)}
                    aria-label={tSheet("openDetailsAria", {
                      name: materialName,
                    })}
                  />
                }
              >
                <ItemMedia variant="icon">
                  <CheckCircle2
                    className={cn(
                      "size-3.5",
                      isSatisfied
                        ? "text-status-delivered"
                        : "text-muted-foreground/50"
                    )}
                    aria-hidden="true"
                  />
                </ItemMedia>

                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate text-xs font-normal text-foreground group-hover/item:text-primary">
                    {materialName}
                  </ItemTitle>
                </ItemContent>

                <ItemActions className="shrink-0 gap-1.5 tabular-nums">
                  {!progressInfo.isCompleted && inInventory > 0 && (
                    <span className="text-[11px] text-status-inventory">
                      {tCatalog("inHorseShort", { count: inInventory })}
                    </span>
                  )}
                  <span
                    className={cn(
                      "text-xs font-medium",
                      isSatisfied
                        ? "text-status-delivered"
                        : "text-muted-foreground"
                    )}
                  >
                    {displayedCount}/{ingredient.quantity}
                  </span>
                  <Info
                    className="size-3 text-muted-foreground/60 opacity-0 transition-opacity group-hover/item:opacity-100"
                    aria-hidden="true"
                  />
                </ItemActions>
              </Item>
            );
          })}
        </ItemGroup>
      </CardContent>

      <CardFooter>
        <Button
          type="button"
          variant={progressInfo.isCompleted ? "secondary" : "default"}
          size="sm"
          className="w-full"
          onClick={() => onToggleCompleted(recipe.id)}
        >
          {progressInfo.isCompleted ? (
            <>
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              <span>{tCatalog("unmarkCrafted")}</span>
            </>
          ) : (
            <>
              <Check data-icon="inline-start" aria-hidden="true" />
              <span>{tCatalog("markCrafted")}</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
