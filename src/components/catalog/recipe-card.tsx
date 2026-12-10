"use client";

import { Check, CheckCircle2, Lock, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS_BY_ID } from "@/lib/game-data";
import { getRecipeProgress } from "@/lib/hunting-list";
import { cn } from "@/lib/utils";
import type { Locale, MaterialProgress, Recipe, RecipeId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface RecipeCardProps {
  recipe: Recipe;
  completedRecipeIds: readonly RecipeId[];
  materialsProgress: Record<string, MaterialProgress>;
  onToggleCompleted: (recipeId: RecipeId) => void;
}

export function RecipeCard({
  recipe,
  completedRecipeIds,
  materialsProgress,
  onToggleCompleted,
}: RecipeCardProps) {
  const locale = useLocale() as Locale;
  const tCatalog = useTranslations("catalogPage");
  const tStatus = useTranslations("status");

  const progressInfo = getRecipeProgress(recipe, {
    completedRecipeIds: completedRecipeIds as RecipeId[],
    materials: materialsProgress,
  });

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

        {!progressInfo.isCompleted && !progressInfo.prerequisitesMet && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{tCatalog("prerequisitesPending")}</span>
          </div>
        )}
      </CardHeader>

      <CardContent>
        <ul className="flex flex-col gap-1.5">
          {recipe.ingredients.map((ingredient) => {
            const material = MATERIALS_BY_ID.get(ingredient.materialId);
            const matProgress = materialsProgress[ingredient.materialId];
            const delivered =
              matProgress?.deliveredByVendor?.[recipe.vendor] ?? 0;
            const inInventory = matProgress?.inInventory ?? 0;
            const isSatisfied =
              progressInfo.isCompleted || delivered >= ingredient.quantity;

            return (
              <li
                key={ingredient.materialId}
                className="flex items-center justify-between gap-2 rounded-sm bg-muted/60 px-2.5 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <CheckCircle2
                    className={cn(
                      "size-3.5 shrink-0",
                      isSatisfied
                        ? "text-status-delivered"
                        : "text-muted-foreground/50"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate text-foreground">
                    {material ? material.name[locale] : ingredient.materialId}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                  {!progressInfo.isCompleted && inInventory > 0 && (
                    <span className="text-[11px] text-status-inventory">
                      {tCatalog("inHorseShort", { count: inInventory })}
                    </span>
                  )}
                  <span
                    className={cn(
                      "font-medium",
                      isSatisfied
                        ? "text-status-delivered"
                        : "text-muted-foreground"
                    )}
                  >
                    {Math.min(delivered, ingredient.quantity)}/
                    {ingredient.quantity}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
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
