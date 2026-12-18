import { getRecipeProgress, type RecipeProgressInfo } from "./hunting-list.ts";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
  DeliveryType,
  Locale,
  Material,
  MaterialHuntingStatus,
  MaterialId,
  MaterialQuality,
  PersistedProgressState,
  Recipe,
  RecipeCategory,
  VendorId,
  VendorMaterialNeed,
} from "../types/game.ts";

export type HuntingTableStatus = MaterialHuntingStatus | "crafted";

export interface HuntingTableRow {
  id: MaterialId;
  material: Material;
  name: string;
  status: HuntingTableStatus;
  /** Ordem semântica para ordenação: missing (0) -> in-inventory (1) -> delivered (2) -> crafted (3). */
  statusRank: number;
  remainingToHunt: number;
  inInventory: number;
  totalDelivered: number;
  totalRequired: number;
  quality: MaterialQuality;
  deliveryType: DeliveryType;
  vendors: VendorId[];
  byVendor: Partial<Record<VendorId, VendorMaterialNeed>>;
  isCrafted: boolean;
  need?: ConsolidatedMaterialNeed;
  craftedSummary?: CraftedMaterialSummary;
}

const HUNTING_STATUS_RANK: Record<HuntingTableStatus, number> = {
  missing: 0,
  "in-inventory": 1,
  delivered: 2,
  crafted: 3,
};

/**
 * Unifica materiais pendentes e 100% fabricados em linhas tabulares prontas
 * para o DataTable da Lista de Caça.
 */
export function buildHuntingTableRows(
  needs: readonly ConsolidatedMaterialNeed[],
  crafted: readonly CraftedMaterialSummary[],
  materialsById: ReadonlyMap<MaterialId, Material>,
  locale: Locale
): HuntingTableRow[] {
  const rows: HuntingTableRow[] = [];

  for (const need of needs) {
    const material = materialsById.get(need.materialId);
    if (!material) continue;

    rows.push({
      id: need.materialId,
      material,
      name: material.name[locale],
      status: need.status,
      statusRank: HUNTING_STATUS_RANK[need.status],
      remainingToHunt: need.remainingToHunt,
      inInventory: need.inInventory,
      totalDelivered: need.totalDelivered,
      totalRequired: need.totalRequired,
      quality: material.quality,
      deliveryType: material.deliveryType,
      vendors: Object.keys(need.byVendor) as VendorId[],
      byVendor: need.byVendor,
      isCrafted: false,
      need,
    });
  }

  for (const item of crafted) {
    const material = materialsById.get(item.materialId);
    if (!material) continue;

    rows.push({
      id: item.materialId,
      material,
      name: material.name[locale],
      status: "crafted",
      statusRank: HUNTING_STATUS_RANK.crafted,
      remainingToHunt: 0,
      inInventory: 0,
      totalDelivered: item.totalUnitsUsed,
      totalRequired: item.totalUnitsUsed,
      quality: material.quality,
      deliveryType: material.deliveryType,
      vendors: item.vendors,
      byVendor: {},
      isCrafted: true,
      craftedSummary: item,
    });
  }

  return rows;
}

export type CatalogTableStatus = "ready" | "pending" | "completed";

export interface CatalogTableRow {
  id: string;
  recipe: Recipe;
  name: string;
  category: RecipeCategory;
  categoryLabel: string;
  outfitSetLabel: string;
  price: number;
  status: CatalogTableStatus;
  /** Ordem semântica para ordenação: ready (0) -> pending (1) -> completed (2). */
  statusRank: number;
  progressRatio: number;
  progressInfo: RecipeProgressInfo;
}

const CATALOG_STATUS_RANK: Record<CatalogTableStatus, number> = {
  ready: 0,
  pending: 1,
  completed: 2,
};

/**
 * Converte receitas filtradas de um vendedor em linhas tabulares prontas
 * para o DataTable do Catálogo.
 */
export function buildCatalogTableRows(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">,
  locale: Locale,
  getCategoryLabel: (category: RecipeCategory) => string,
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >
): CatalogTableRow[] {
  return recipes.map((recipe) => {
    const progressInfo = getRecipeProgress(
      recipe,
      progress,
      impliedLegendaryDeliveries
    );

    const status: CatalogTableStatus = progressInfo.isCompleted
      ? "completed"
      : progressInfo.readyToCraft
        ? "ready"
        : "pending";

    const progressRatio = progressInfo.isCompleted
      ? 1
      : progressInfo.totalIngredientsCount > 0
        ? progressInfo.satisfiedIngredientsCount /
          progressInfo.totalIngredientsCount
        : 0;

    return {
      id: recipe.id,
      recipe,
      name: recipe.name[locale],
      category: recipe.category,
      categoryLabel: getCategoryLabel(recipe.category),
      outfitSetLabel: recipe.outfitSet ? recipe.outfitSet[locale] : "",
      price: recipe.price,
      status,
      statusRank: CATALOG_STATUS_RANK[status],
      progressRatio,
      progressInfo,
    };
  });
}
