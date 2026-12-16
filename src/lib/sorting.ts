import { getRecipeProgress } from "./hunting-list.ts";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
  Locale,
  Material,
  MaterialId,
  PersistedProgressState,
  Recipe,
  VendorId,
} from "../types/game.ts";

export type HuntingListSortOption =
  | "total-desc"
  | "total-asc"
  | "missing-desc"
  | "missing-asc"
  | "in-inventory-desc"
  | "delivered-desc"
  | "name-asc";

export const DEFAULT_HUNTING_SORT: HuntingListSortOption = "total-desc";

export type CatalogSortOption =
  | "default"
  | "ready-first"
  | "name-asc"
  | "price-asc"
  | "price-desc";

export const DEFAULT_CATALOG_SORT: CatalogSortOption = "default";

function compareMaterialNames(
  aId: MaterialId,
  bId: MaterialId,
  materialsById: ReadonlyMap<MaterialId, Material>,
  locale: Locale
): number {
  const aName = materialsById.get(aId)?.name[locale] ?? aId;
  const bName = materialsById.get(bId)?.name[locale] ?? bId;
  const nameDiff = aName.localeCompare(bName, locale, { sensitivity: "base" });
  return nameDiff !== 0 ? nameDiff : aId.localeCompare(bId);
}

/**
 * Ordena os itens da Lista de Caça Consolidada sem mutar o array original.
 * - Em `missing-asc`, materiais que ainda faltam caçar (`remainingToHunt > 0`)
 *   aparecem primeiro em ordem crescente, deixando itens já zerados (`0`) no final.
 */
export function sortHuntingList(
  needs: readonly ConsolidatedMaterialNeed[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  sortBy: HuntingListSortOption,
  locale: Locale
): ConsolidatedMaterialNeed[] {
  const sorted = [...needs];

  sorted.sort((a, b) => {
    let diff = 0;

    switch (sortBy) {
      case "total-desc":
        diff = b.totalRequired - a.totalRequired;
        break;
      case "total-asc":
        diff = a.totalRequired - b.totalRequired;
        break;
      case "missing-desc":
        diff = b.remainingToHunt - a.remainingToHunt;
        break;
      case "missing-asc": {
        const aDone = a.remainingToHunt === 0 ? 1 : 0;
        const bDone = b.remainingToHunt === 0 ? 1 : 0;
        diff = aDone - bDone;
        if (diff === 0) {
          diff = a.remainingToHunt - b.remainingToHunt;
        }
        break;
      }
      case "in-inventory-desc":
        diff = b.inInventory - a.inInventory;
        break;
      case "delivered-desc":
        diff = b.totalDelivered - a.totalDelivered;
        break;
      case "name-asc":
        return compareMaterialNames(
          a.materialId,
          b.materialId,
          materialsById,
          locale
        );
    }

    if (diff !== 0) return diff;
    return compareMaterialNames(
      a.materialId,
      b.materialId,
      materialsById,
      locale
    );
  });

  return sorted;
}

/**
 * Ordena materiais 100% fabricados respeitando o critério ativo da Lista de Caça.
 */
export function sortCraftedMaterials(
  crafted: readonly CraftedMaterialSummary[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  sortBy: HuntingListSortOption,
  locale: Locale
): CraftedMaterialSummary[] {
  const sorted = [...crafted];

  sorted.sort((a, b) => {
    let diff = 0;

    if (sortBy === "total-desc" || sortBy === "delivered-desc") {
      diff = b.totalUnitsUsed - a.totalUnitsUsed;
    } else if (sortBy === "total-asc") {
      diff = a.totalUnitsUsed - b.totalUnitsUsed;
    }

    if (diff !== 0) return diff;
    return compareMaterialNames(
      a.materialId,
      b.materialId,
      materialsById,
      locale
    );
  });

  return sorted;
}

function compareRecipeNames(a: Recipe, b: Recipe, locale: Locale): number {
  const nameDiff = a.name[locale].localeCompare(b.name[locale], locale, {
    sensitivity: "base",
  });
  return nameDiff !== 0 ? nameDiff : a.id.localeCompare(b.id);
}

/**
 * Ordena as receitas dentro de uma seção do Catálogo sem mutar o array original.
 */
export function sortCatalogRecipes(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">,
  sortBy: CatalogSortOption,
  locale: Locale,
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >
): Recipe[] {
  if (sortBy === "default") {
    return [...recipes];
  }

  const sorted = [...recipes];

  if (sortBy === "ready-first") {
    const infoById = new Map(
      recipes.map((recipe) => [
        recipe.id,
        getRecipeProgress(recipe, progress, impliedLegendaryDeliveries),
      ])
    );

    sorted.sort((a, b) => {
      const aInfo = infoById.get(a.id)!;
      const bInfo = infoById.get(b.id)!;

      const aRank = aInfo.isCompleted ? 2 : aInfo.readyToCraft ? 0 : 1;
      const bRank = bInfo.isCompleted ? 2 : bInfo.readyToCraft ? 0 : 1;
      if (aRank !== bRank) return aRank - bRank;

      if (aRank === 1) {
        const aRatio =
          aInfo.totalIngredientsCount > 0
            ? aInfo.satisfiedIngredientsCount / aInfo.totalIngredientsCount
            : 0;
        const bRatio =
          bInfo.totalIngredientsCount > 0
            ? bInfo.satisfiedIngredientsCount / bInfo.totalIngredientsCount
            : 0;
        if (bRatio !== aRatio) return bRatio - aRatio;

        if (bInfo.satisfiedIngredientsCount !== aInfo.satisfiedIngredientsCount) {
          return (
            bInfo.satisfiedIngredientsCount - aInfo.satisfiedIngredientsCount
          );
        }

        const aPrereq = aInfo.prerequisitesMet ? 0 : 1;
        const bPrereq = bInfo.prerequisitesMet ? 0 : 1;
        if (aPrereq !== bPrereq) return aPrereq - bPrereq;
      }

      return compareRecipeNames(a, b, locale);
    });

    return sorted;
  }

  sorted.sort((a, b) => {
    let diff = 0;
    if (sortBy === "price-asc") {
      diff = a.price - b.price;
    } else if (sortBy === "price-desc") {
      diff = b.price - a.price;
    } else if (sortBy === "name-asc") {
      return compareRecipeNames(a, b, locale);
    }

    if (diff !== 0) return diff;
    return compareRecipeNames(a, b, locale);
  });

  return sorted;
}
