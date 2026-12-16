import { getRecipeProgress } from "./hunting-list.ts";
import type {
  ConsolidatedMaterialNeed,
  DeliveryType,
  Material,
  MaterialHuntingStatus,
  MaterialId,
  MaterialQuality,
  PersistedProgressState,
  Recipe,
  RecipeCategory,
  RecipeId,
  VendorId,
} from "../types/game.ts";

export interface HuntingListFilterState {
  query: string;
  status: MaterialHuntingStatus | "all";
  quality: MaterialQuality | "all";
  deliveryType: DeliveryType | "all";
  vendor: VendorId | "all";
}

export const DEFAULT_HUNTING_FILTERS: HuntingListFilterState = {
  query: "",
  status: "all",
  quality: "all",
  deliveryType: "all",
  vendor: "all",
};

export function hasActiveHuntingFilters(
  filters: HuntingListFilterState
): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.status !== "all" ||
    filters.quality !== "all" ||
    filters.deliveryType !== "all" ||
    filters.vendor !== "all"
  );
}

export function filterHuntingList(
  needs: readonly ConsolidatedMaterialNeed[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  filters: HuntingListFilterState,
  matchingMaterialIds: ReadonlySet<MaterialId> | null
): ConsolidatedMaterialNeed[] {
  return needs.filter((need) => {
    if (matchingMaterialIds && !matchingMaterialIds.has(need.materialId)) {
      return false;
    }

    if (filters.status !== "all") {
      if (filters.status === "in-inventory") {
        if (need.inInventory === 0) return false;
      } else if (need.status !== filters.status) {
        return false;
      }
    }

    if (filters.vendor !== "all" && !need.byVendor[filters.vendor]) {
      return false;
    }

    const material = materialsById.get(need.materialId);
    if (!material) return false;

    if (filters.quality !== "all" && material.quality !== filters.quality) {
      return false;
    }

    if (
      filters.deliveryType !== "all" &&
      material.deliveryType !== filters.deliveryType
    ) {
      return false;
    }

    return true;
  });
}

export type CatalogRecipeStatusFilter =
  | "all"
  | "pending"
  | "ready"
  | "completed";

export interface CatalogFilterState {
  query: string;
  category: RecipeCategory | "all";
  status: CatalogRecipeStatusFilter;
}

export const DEFAULT_CATALOG_FILTERS: CatalogFilterState = {
  query: "",
  category: "all",
  status: "all",
};

export function hasActiveCatalogFilters(filters: CatalogFilterState): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.category !== "all" ||
    filters.status !== "all"
  );
}

export function filterVendorRecipes(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">,
  filters: CatalogFilterState,
  matchingRecipeIds: ReadonlySet<RecipeId> | null,
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >
): Recipe[] {
  return recipes.filter((recipe) => {
    if (matchingRecipeIds && !matchingRecipeIds.has(recipe.id)) {
      return false;
    }

    if (filters.category !== "all" && recipe.category !== filters.category) {
      return false;
    }

    if (filters.status !== "all") {
      const info = getRecipeProgress(
        recipe,
        progress,
        impliedLegendaryDeliveries
      );
      if (filters.status === "completed" && !info.isCompleted) return false;
      if (filters.status === "pending" && info.isCompleted) return false;
      if (filters.status === "ready" && !info.readyToCraft) return false;
    }

    return true;
  });
}
