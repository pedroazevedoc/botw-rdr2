import type {
  ConsolidatedMaterialNeed,
  Material,
  MaterialHuntingStatus,
  MaterialId,
  PersistedProgressState,
  Recipe,
  RecipeId,
  VendorId,
  VendorMaterialNeed,
} from "../types/game.ts";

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
 * Calcula entregas implícitas de materiais lendários a partir de receitas já fabricadas.
 * No RDR2, animais lendários são únicos: se o jogador já fabricou ao menos uma receita
 * que exige uma pele/parte lendária em um vendedor, esse material lendário já foi caçado
 * e entregue àquele vendedor, cobrindo todas as demais receitas pendentes que o utilizam.
 */
export function getImpliedLegendaryDeliveries(
  recipes: readonly Recipe[],
  completedSet: ReadonlySet<RecipeId>,
  materialsById?: ReadonlyMap<MaterialId, Material>
): Map<MaterialId, Partial<Record<VendorId, number>>> {
  const implied = new Map<MaterialId, Partial<Record<VendorId, number>>>();
  if (!materialsById || completedSet.size === 0) return implied;

  for (const recipe of recipes) {
    if (!completedSet.has(recipe.id)) continue;

    for (const ingredient of recipe.ingredients) {
      if (materialsById.get(ingredient.materialId)?.quality !== "legendary") {
        continue;
      }

      const byVendor = implied.get(ingredient.materialId) ?? {};
      const previous = byVendor[recipe.vendor] ?? 0;
      byVendor[recipe.vendor] = Math.max(previous, ingredient.quantity);
      implied.set(ingredient.materialId, byVendor);
    }
  }

  return implied;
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
 * - Materiais lendários (`quality === "legendary"`) vêm de animais únicos que só podem
 *   ser caçados uma vez; vender a única pele lendária ao vendedor (ou já ter fabricado
 *   qualquer receita que a utilize naquele vendedor) cobre todas as receitas pendentes
 *   que a utilizam (demanda não acumulativa por vendedor).
 */
export function calculateHuntingList(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">,
  materialsById?: ReadonlyMap<MaterialId, Material>
): ConsolidatedMaterialNeed[] {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  const impliedLegendary = getImpliedLegendaryDeliveries(
    recipes,
    completedSet,
    materialsById
  );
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
      const isLegendary =
        materialsById?.get(ingredient.materialId)?.quality === "legendary";

      entry.requiredByVendor[recipe.vendor] = isLegendary
        ? Math.max(previous, ingredient.quantity)
        : previous + ingredient.quantity;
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
      const explicitDelivered = clampNonNegative(
        materialProgress?.deliveredByVendor?.[vendorKey]
      );
      const impliedDelivered = clampNonNegative(
        impliedLegendary.get(materialId)?.[vendorKey]
      );
      const delivered = Math.max(explicitDelivered, impliedDelivered);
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

  // Ordenação estável por demanda total (não muda ao clicar em +/-/entregar),
  // evitando que cards saltem de posição sob o cursor durante cliques rápidos.
  return results.sort((a, b) => {
    const requiredDiff = b.totalRequired - a.totalRequired;
    if (requiredDiff !== 0) return requiredDiff;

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
  progress: Pick<PersistedProgressState, "completedRecipeIds" | "materials">,
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >
): RecipeProgressInfo {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  const isCompleted = completedSet.has(recipe.id);
  const prerequisites = recipe.prerequisiteRecipeIds ?? [];
  const prerequisitesMet = prerequisites.every((id) => completedSet.has(id));

  let satisfiedIngredientsCount = 0;

  for (const ingredient of recipe.ingredients) {
    const explicitDelivered = clampNonNegative(
      progress.materials[ingredient.materialId]?.deliveredByVendor?.[
        recipe.vendor
      ]
    );
    const impliedDelivered = clampNonNegative(
      impliedLegendaryDeliveries?.get(ingredient.materialId)?.[recipe.vendor]
    );
    const delivered = Math.max(explicitDelivered, impliedDelivered);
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
