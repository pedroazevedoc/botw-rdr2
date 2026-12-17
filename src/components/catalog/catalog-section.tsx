"use client";

import { CheckCheck, ChevronDown, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SectionBatchState } from "@/lib/quick-sync";
import { cn } from "@/lib/utils";
import type {
  MaterialId,
  MaterialProgress,
  Recipe,
  RecipeId,
  VendorId,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RecipeCard } from "@/components/catalog/recipe-card";

interface CatalogSectionProps {
  title: string;
  items: readonly Recipe[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  showDivider: boolean;
  sectionState: SectionBatchState;
  completedRecipeIds: readonly RecipeId[];
  materialsProgress: Record<string, MaterialProgress>;
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >;
  onToggleSection: () => void;
  onToggleRecipe: (recipeId: RecipeId) => void;
  onInspectMaterial: (materialId: MaterialId) => void;
}

export function CatalogSection({
  title,
  items,
  isOpen,
  onOpenChange,
  showDivider,
  sectionState,
  completedRecipeIds,
  materialsProgress,
  impliedLegendaryDeliveries,
  onToggleSection,
  onToggleRecipe,
  onInspectMaterial,
}: CatalogSectionProps) {
  const tCatalog = useTranslations("catalogPage");
  const toggleAllLabel = sectionState.allCompleted
    ? tCatalog("unmarkSectionAll")
    : tCatalog("markSectionAll");

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={onOpenChange}
      render={<section className="flex flex-col gap-4" />}
    >
      {showDivider && <Separator />}

      <div className="flex items-center justify-between gap-2">
        <CollapsibleTrigger
          render={
            <button
              type="button"
              aria-label={tCatalog("toggleSectionAria", { section: title })}
              className="group/trigger flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          }
        >
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
              !isOpen && "-rotate-90"
            )}
            aria-hidden="true"
          />
          <h2 className="truncate text-lg font-bold text-foreground transition-colors group-hover/trigger:text-primary sm:text-xl">
            {title}
          </h2>
          <Badge
            variant={sectionState.allCompleted ? "crafted" : "secondary"}
            className="shrink-0 tabular-nums"
          >
            {sectionState.completedCount}/{sectionState.totalCount}
          </Badge>
        </CollapsibleTrigger>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="shrink-0"
                onClick={onToggleSection}
                aria-label={toggleAllLabel}
              />
            }
          >
            {sectionState.allCompleted ? (
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
            ) : (
              <CheckCheck data-icon="inline-start" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{toggleAllLabel}</span>
          </TooltipTrigger>
          <TooltipContent>{toggleAllLabel}</TooltipContent>
        </Tooltip>
      </div>

      <CollapsibleContent>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              completedRecipeIds={completedRecipeIds}
              materialsProgress={materialsProgress}
              impliedLegendaryDeliveries={impliedLegendaryDeliveries}
              onToggleCompleted={onToggleRecipe}
              onInspectMaterial={onInspectMaterial}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
