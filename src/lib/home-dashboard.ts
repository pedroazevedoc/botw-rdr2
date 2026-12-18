import {
  calculateCraftedMaterials,
  calculateHuntingList,
  getHuntingListSummary,
  getImpliedLegendaryDeliveries,
  getRecipeProgress,
} from "./hunting-list.ts";
import type {
  Material,
  MaterialId,
  PersistedProgressState,
  Recipe,
  RecipeId,
  VendorId,
} from "../types/game.ts";

export interface VendorDashboardProgress {
  completed: number;
  total: number;
  percent: number;
  readyCount: number;
}

export interface HomeDashboardSummary {
  totalRecipes: number;
  completedRecipes: number;
  overallPercent: number;
  readyToCraftCount: number;
  unitsLeftToHunt: number;
  unitsInInventory: number;
  craftedMaterialsCount: number;
  totalMaterialsCount: number;
  byVendor: Record<VendorId, VendorDashboardProgress>;
}

function toPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

/**
 * Calcula o resumo completo de progresso para o Dashboard da página inicial,
 * reutilizando as funções puras da Visão Reversa sem duplicar regras de domínio.
 */
export function calculateHomeDashboard(
  recipes: readonly Recipe[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">
): HomeDashboardSummary {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  const impliedLegendary = getImpliedLegendaryDeliveries(
    recipes,
    completedSet,
    materialsById
  );

  const byVendor: Record<VendorId, VendorDashboardProgress> = {
    pearson: { completed: 0, total: 0, percent: 0, readyCount: 0 },
    trapper: { completed: 0, total: 0, percent: 0, readyCount: 0 },
    fence: { completed: 0, total: 0, percent: 0, readyCount: 0 },
  };

  let completedRecipes = 0;
  let readyToCraftCount = 0;

  for (const recipe of recipes) {
    const vendorStats = byVendor[recipe.vendor];
    vendorStats.total += 1;

    const info = getRecipeProgress(recipe, progress, impliedLegendary);
    if (info.isCompleted) {
      completedRecipes += 1;
      vendorStats.completed += 1;
    } else if (info.readyToCraft) {
      readyToCraftCount += 1;
      vendorStats.readyCount += 1;
    }
  }

  for (const vendorId of ["pearson", "trapper", "fence"] as const) {
    byVendor[vendorId].percent = toPercent(
      byVendor[vendorId].completed,
      byVendor[vendorId].total
    );
  }

  const needs = calculateHuntingList(recipes, progress, materialsById);
  const huntingSummary = getHuntingListSummary(needs);
  const craftedMaterials = calculateCraftedMaterials(
    recipes,
    progress,
    materialsById
  );

  return {
    totalRecipes: recipes.length,
    completedRecipes,
    overallPercent: toPercent(completedRecipes, recipes.length),
    readyToCraftCount,
    unitsLeftToHunt: huntingSummary.totalUnitsToHunt,
    unitsInInventory: huntingSummary.totalUnitsInInventory,
    craftedMaterialsCount: craftedMaterials.length,
    totalMaterialsCount: needs.length + craftedMaterials.length,
    byVendor,
  };
}
