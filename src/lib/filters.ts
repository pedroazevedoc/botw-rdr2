import { getRecipeProgress } from "./hunting-list.ts";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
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

export type HuntingListStatusFilter =
  | MaterialHuntingStatus
  | "crafted"
  | "all";

export interface HuntingListFilterState {
  query: string;
  status: HuntingListStatusFilter;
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
  if (filters.status === "crafted") {
    return [];
  }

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

/**
 * Filtra materiais 100% fabricados para exibição na Lista de Caça.
 * - Exibidos apenas quando `filters.status === "crafted"` OU quando o usuário
 *   busca explicitamente por um termo com `filters.status === "all"`.
 */
export function filterCraftedMaterials(
  crafted: readonly CraftedMaterialSummary[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  filters: HuntingListFilterState,
  matchingMaterialIds: ReadonlySet<MaterialId> | null
): CraftedMaterialSummary[] {
  const showInAllWithSearch =
    filters.status === "all" && filters.query.trim().length > 0;

  if (filters.status !== "crafted" && !showInAllWithSearch) {
    return [];
  }

  return crafted.filter((item) => {
    if (matchingMaterialIds && !matchingMaterialIds.has(item.materialId)) {
      return false;
    }

    if (filters.vendor !== "all" && !item.vendors.includes(filters.vendor)) {
      return false;
    }

    const material = materialsById.get(item.materialId);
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
