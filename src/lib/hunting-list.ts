import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
  DeliveredStockAdjustment,
  Material,
  MaterialHuntingStatus,
  MaterialId,
  MaterialProgress,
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

export const LEGENDARY_MAX_UNITS = 1;

/**
 * Retorna o limite máximo de unidades que um jogador pode possuir/entregar de um material.
 * No RDR2, animais lendários são únicos e só podem ser caçados uma única vez (máximo 1).
 */
export function getMaterialMaxUnits(
  material?: Pick<Material, "quality">
): number | undefined {
  return material?.quality === "legendary" ? LEGENDARY_MAX_UNITS : undefined;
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

/**
 * Retorna os materiais cujas receitas já foram 100% fabricadas (possuem ao menos
 * uma receita concluída e nenhuma receita pendente).
 */
export function calculateCraftedMaterials(
  recipes: readonly Recipe[],
  progress: Pick<PersistedProgressState, "completedRecipeIds">,
  materialsById?: ReadonlyMap<MaterialId, Material>
): CraftedMaterialSummary[] {
  const completedSet = new Set<RecipeId>(progress.completedRecipeIds);
  if (completedSet.size === 0) return [];

  const pendingMaterialIds = new Set<MaterialId>();
  const completedAccumulators = new Map<
    MaterialId,
    {
      completedRecipeIds: RecipeId[];
      usedByVendor: Partial<Record<VendorId, number>>;
    }
  >();

  for (const recipe of recipes) {
    const isCompleted = completedSet.has(recipe.id);

    for (const ingredient of recipe.ingredients) {
      if (!isCompleted) {
        pendingMaterialIds.add(ingredient.materialId);
        continue;
      }

      let entry = completedAccumulators.get(ingredient.materialId);
      if (!entry) {
        entry = { completedRecipeIds: [], usedByVendor: {} };
        completedAccumulators.set(ingredient.materialId, entry);
      }

      if (!entry.completedRecipeIds.includes(recipe.id)) {
        entry.completedRecipeIds.push(recipe.id);
      }

      const previous = entry.usedByVendor[recipe.vendor] ?? 0;
      const isLegendary =
        materialsById?.get(ingredient.materialId)?.quality === "legendary";

      entry.usedByVendor[recipe.vendor] = isLegendary
        ? Math.max(previous, ingredient.quantity)
        : previous + ingredient.quantity;
    }
  }

  const results: CraftedMaterialSummary[] = [];

  for (const [materialId, entry] of completedAccumulators.entries()) {
    if (pendingMaterialIds.has(materialId)) continue;

    const vendors = Object.keys(entry.usedByVendor) as VendorId[];
    const totalUnitsUsed = vendors.reduce(
      (sum, vendor) => sum + (entry.usedByVendor[vendor] ?? 0),
      0
    );

    results.push({
      materialId,
      totalUnitsUsed,
      completedRecipeIds: entry.completedRecipeIds,
      vendors,
    });
  }

  return results.sort((a, b) => a.materialId.localeCompare(b.materialId));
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

/**
 * Calcula exatamente quanto de cada material não-lendário atualmente entregue
 * (`deliveredByVendor`) deve ser consumido ao marcar um conjunto de receitas
 * como fabricadas.
 *
 * Regras de domínio (RDR2):
 * - Materiais lendários (`quality === "legendary"`) nunca são abatidos do estoque,
 *   pois uma única pele lendária entregue cobre todas as receitas daquele animal.
 * - Cada material não-lendário só consome até o estoque disponível no vendedor
 *   (nunca gera saldo negativo nem cria estoque fantasma ao desfazer).
 */
export function calculateCraftMaterialConsumption(
  recipeIds: readonly RecipeId[],
  recipesById: ReadonlyMap<RecipeId, Recipe>,
  materialsById: ReadonlyMap<MaterialId, Material>,
  currentMaterials: Readonly<Record<MaterialId, MaterialProgress>>
): DeliveredStockAdjustment[] {
  if (recipeIds.length === 0) return [];

  const availableByKey = new Map<string, number>();
  const consumedByKey = new Map<
    string,
    { materialId: MaterialId; vendor: VendorId; amount: number }
  >();

  for (const recipeId of recipeIds) {
    const recipe = recipesById.get(recipeId);
    if (!recipe) continue;

    for (const ingredient of recipe.ingredients) {
      if (materialsById.get(ingredient.materialId)?.quality === "legendary") {
        continue;
      }

      const key = `${ingredient.materialId}::${recipe.vendor}`;
      if (!availableByKey.has(key)) {
        availableByKey.set(
          key,
          clampNonNegative(
            currentMaterials[ingredient.materialId]?.deliveredByVendor?.[
              recipe.vendor
            ]
          )
        );
      }

      const available = availableByKey.get(key) ?? 0;
      const needed = clampNonNegative(ingredient.quantity);
      const consumed = Math.min(available, needed);

      if (consumed === 0) continue;

      availableByKey.set(key, available - consumed);
      const existing = consumedByKey.get(key);
      if (existing) {
        existing.amount += consumed;
      } else {
        consumedByKey.set(key, {
          materialId: ingredient.materialId,
          vendor: recipe.vendor,
          amount: consumed,
        });
      }
    }
  }

  return Array.from(consumedByKey.values()).map(
    ({ materialId, vendor, amount }) => ({
      materialId,
      vendor,
      delta: -amount,
    })
  );
}

/**
 * Inverte os deltas de ajuste de estoque entregue (usado para restaurar exatamente
 * o estado anterior em ações de Desfazer / Undo).
 */
export function invertDeliveredAdjustments(
  adjustments: readonly DeliveredStockAdjustment[]
): DeliveredStockAdjustment[] {
  return adjustments.map((adjustment) => ({
    ...adjustment,
    delta: -adjustment.delta,
  }));
}

export interface MaterialRecipeEntry {
  recipe: Recipe;
  quantity: number;
}

export interface MaterialRecipesByStatus {
  pendingByVendor: Map<VendorId, MaterialRecipeEntry[]>;
  craftedByVendor: Map<VendorId, MaterialRecipeEntry[]>;
  pendingCount: number;
  craftedCount: number;
  totalCount: number;
}

/**
 * Agrupa todas as receitas que utilizam um material específico, separando-as
 * entre pendentes e já fabricadas (ambas agrupadas por vendedor).
 */
export function getMaterialRecipesByStatus(
  recipes: readonly Recipe[],
  materialId: MaterialId | null,
  completedRecipeIds: readonly RecipeId[]
): MaterialRecipesByStatus {
  const pendingByVendor = new Map<VendorId, MaterialRecipeEntry[]>();
  const craftedByVendor = new Map<VendorId, MaterialRecipeEntry[]>();

  if (!materialId) {
    return {
      pendingByVendor,
      craftedByVendor,
      pendingCount: 0,
      craftedCount: 0,
      totalCount: 0,
    };
  }

  const completedSet = new Set<RecipeId>(completedRecipeIds);
  let pendingCount = 0;
  let craftedCount = 0;

  for (const recipe of recipes) {
    const ingredient = recipe.ingredients.find(
      (item) => item.materialId === materialId
    );
    if (!ingredient) continue;

    const targetMap = completedSet.has(recipe.id)
      ? craftedByVendor
      : pendingByVendor;
    const list = targetMap.get(recipe.vendor) ?? [];
    list.push({ recipe, quantity: ingredient.quantity });
    targetMap.set(recipe.vendor, list);

    if (completedSet.has(recipe.id)) {
      craftedCount += 1;
    } else {
      pendingCount += 1;
    }
  }

  return {
    pendingByVendor,
    craftedByVendor,
    pendingCount,
    craftedCount,
    totalCount: pendingCount + craftedCount,
  };
}
