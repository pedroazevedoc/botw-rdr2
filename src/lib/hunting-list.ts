import type {
  ConsolidatedMaterialNeed,
  MaterialHuntingStatus,
  MaterialId,
  PersistedProgressState,
  Recipe,
  RecipeId,
  VendorId,
  VendorMaterialNeed,
} from "../types/game.ts";

const STATUS_PRIORITY: Record<MaterialHuntingStatus, number> = {
  missing: 0,
  "in-inventory": 1,
  delivered: 2,
};

interface MaterialAccumulator {
  pendingRecipeIds: RecipeId[];
  requiredByVendor: Partial<Record<VendorId, number>>;
}

/**
 * Resolve o status de caça de um material com base na quantidade restante a entregar
 * e na quantidade restante a caçar.
 */
function resolveHuntingStatus(
  remainingToDeliver: number,
  remainingToHunt: number
): MaterialHuntingStatus {
  if (remainingToDeliver === 0) return "delivered";
  if (remainingToHunt === 0) return "in-inventory";
  return "missing";
}

/**
 * Garante que o valor seja um número não negativo, arredondado para baixo.
 * Retorna 0 se o valor for indefinido ou não for um número finito.
 */
function clampNonNegative(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

/**
 * Calcula a Lista de Caça Consolidada (Visão Reversa) a partir de receitas
 * pendentes e do progresso salvo do usuário.
 *
 * Regras de domínio (RDR2):
 * - Receitas concluídas são ignoradas no cálculo de demanda.
 * - Estoques entregues (`deliveredByVendor`) são independentes por vendedor:
 *   excesso doado ao Pearson não abate peles exigidas pelo Armadilheiro.
 * - `inInventory` (no inventário/cavalo) abate do total ainda não entregue
 *   (`remainingToDeliver`) para indicar quanto ainda falta caçar (`remainingToHunt`).
 */
export function calculateHuntingList(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">
): ConsolidatedMaterialNeed[] {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  const accumulators = new Map<MaterialId, MaterialAccumulator>();

  for (const recipe of recipes) {
    if (completedSet.has(recipe.id)) continue;

    for (const ingredient of recipe.ingredients) {
      let entry = accumulators.get(ingredient.materialId);
      if (!entry) {
        entry = { pendingRecipeIds: [], requiredByVendor: {} };
        accumulators.set(ingredient.materialId, entry);
      }

      if (!entry.pendingRecipeIds.includes(recipe.id)) {
        entry.pendingRecipeIds.push(recipe.id);
      }

      const previous = entry.requiredByVendor[recipe.vendor] ?? 0;
      entry.requiredByVendor[recipe.vendor] = previous + ingredient.quantity;
    }
  }

  const results: ConsolidatedMaterialNeed[] = [];

  for (const [materialId, entry] of accumulators.entries()) {
    const materialProgress = progress.materials[materialId];
    const inInventory = clampNonNegative(materialProgress?.inInventory);
    const byVendor: Partial<Record<VendorId, VendorMaterialNeed>> = {};

    let totalRequired = 0;
    let totalDelivered = 0;
    let remainingToDeliver = 0;

    for (const [vendorKey, required] of Object.entries(
      entry.requiredByVendor
    ) as Array<[VendorId, number]>) {
      const delivered = clampNonNegative(
        materialProgress?.deliveredByVendor?.[vendorKey]
      );
      const remaining = Math.max(0, required - delivered);

      byVendor[vendorKey] = { required, delivered, remaining };
      totalRequired += required;
      totalDelivered += delivered;
      remainingToDeliver += remaining;
    }

    const remainingToHunt = Math.max(0, remainingToDeliver - inInventory);
    const status = resolveHuntingStatus(remainingToDeliver, remainingToHunt);

    results.push({
      materialId,
      totalRequired,
      inInventory,
      totalDelivered,
      remainingToDeliver,
      remainingToHunt,
      status,
      pendingRecipeIds: entry.pendingRecipeIds,
      byVendor,
    });
  }

  return results.sort((a, b) => {
    const statusDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (statusDiff !== 0) return statusDiff;

    const huntDiff = b.remainingToHunt - a.remainingToHunt;
    if (huntDiff !== 0) return huntDiff;

    return a.materialId.localeCompare(b.materialId);
  });
}

export interface HuntingListSummary {
  totalMaterials: number;
  missingCount: number;
  inInventoryCount: number;
  deliveredCount: number;
  totalUnitsToHunt: number;
  totalUnitsInInventory: number;
}

/**
 * Calcula um resumo da Lista de Caça Consolidada, agregando contagens e totais.
 */
export function getHuntingListSummary(
  needs: readonly ConsolidatedMaterialNeed[]
): HuntingListSummary {
  let missingCount = 0;
  let inInventoryCount = 0;
  let deliveredCount = 0;
  let totalUnitsToHunt = 0;
  let totalUnitsInInventory = 0;

  for (const need of needs) {
    if (need.status === "missing") missingCount += 1;
    else if (need.status === "in-inventory") inInventoryCount += 1;
    else deliveredCount += 1;

    totalUnitsToHunt += need.remainingToHunt;
    totalUnitsInInventory += need.inInventory;
  }

  return {
    totalMaterials: needs.length,
    missingCount,
    inInventoryCount,
    deliveredCount,
    totalUnitsToHunt,
    totalUnitsInInventory,
  };
}

export interface RecipeProgressInfo {
  isCompleted: boolean;
  prerequisitesMet: boolean;
  readyToCraft: boolean;
  satisfiedIngredientsCount: number;
  totalIngredientsCount: number;
}

/**
 * Avalia o progresso individual de uma receita em relação ao estoque entregue
 * no vendedor correspondente e aos pré-requisitos concluídos.
 */
export function getRecipeProgress(
  recipe: Recipe,
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">
): RecipeProgressInfo {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  const isCompleted = completedSet.has(recipe.id);
  const prerequisites = recipe.prerequisiteRecipeIds ?? [];
  const prerequisitesMet = prerequisites.every((id) => completedSet.has(id));

  let satisfiedIngredientsCount = 0;

  for (const ingredient of recipe.ingredients) {
    const delivered = clampNonNegative(
      progress.materials[ingredient.materialId]?.deliveredByVendor?.[
        recipe.vendor
      ]
    );
    if (delivered >= ingredient.quantity) {
      satisfiedIngredientsCount += 1;
    }
  }

  const totalIngredientsCount = recipe.ingredients.length;
  const readyToCraft =
    !isCompleted &&
    prerequisitesMet &&
    satisfiedIngredientsCount === totalIngredientsCount;

  return {
    isCompleted,
    prerequisitesMet,
    readyToCraft,
    satisfiedIngredientsCount,
    totalIngredientsCount,
  };
}
