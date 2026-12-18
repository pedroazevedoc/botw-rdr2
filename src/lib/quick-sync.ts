import type {
  BulkSyncPayload,
  LocalizedText,
  Material,
  MaterialId,
  Recipe,
  RecipeCategory,
  RecipeId,
  VendorId,
} from "../types/game.ts";

/**
 * Coleta uma receita e todos os seus pré-requisitos recursivamente
 * (protegido contra ciclos), retornando os pré-requisitos antes da receita alvo.
 */
export function collectRecipeWithPrerequisites(
  recipeId: RecipeId,
  recipesById: ReadonlyMap<RecipeId, Recipe>
): RecipeId[] {
  const visited = new Set<RecipeId>();
  const ordered: RecipeId[] = [];

  function visit(currentId: RecipeId): void {
    if (visited.has(currentId)) return;
    visited.add(currentId);

    const recipe = recipesById.get(currentId);
    if (recipe?.prerequisiteRecipeIds) {
      for (const prereqId of recipe.prerequisiteRecipeIds) {
        visit(prereqId);
      }
    }

    ordered.push(currentId);
  }

  visit(recipeId);
  return ordered;
}

/**
 * Coleta um conjunto de receitas junto com todos os seus pré-requisitos sem duplicatas.
 */
export function collectRecipesWithPrerequisites(
  recipeIds: readonly RecipeId[],
  recipesById: ReadonlyMap<RecipeId, Recipe>
): RecipeId[] {
  const combined = new Set<RecipeId>();

  for (const id of recipeIds) {
    for (const resolvedId of collectRecipeWithPrerequisites(id, recipesById)) {
      combined.add(resolvedId);
    }
  }

  return Array.from(combined);
}

export interface SectionBatchState {
  completedCount: number;
  totalCount: number;
  allCompleted: boolean;
}

export function getSectionBatchState(
  recipes: readonly Recipe[],
  completedSet: ReadonlySet<RecipeId>
): SectionBatchState {
  const totalCount = recipes.length;
  let completedCount = 0;

  for (const recipe of recipes) {
    if (completedSet.has(recipe.id)) {
      completedCount += 1;
    }
  }

  return {
    completedCount,
    totalCount,
    allCompleted: totalCount > 0 && completedCount === totalCount,
  };
}

export interface LegendaryAnimalGroup {
  id: string;
  animal: LocalizedText;
  trapperPeltId?: MaterialId;
  fencePartId?: MaterialId;
  fenceRecipeId?: RecipeId;
}

/**
 * Agrupa automaticamente todos os animais lendários a partir de `materials.json`
 * e `recipes.json`, ligando pele (Armadilheiro), parte (Receptador) e receita
 * de Amuleto/Talismã correspondente.
 */
export function getLegendaryAnimalGroups(
  materials: readonly Material[],
  recipes: readonly Recipe[]
): LegendaryAnimalGroup[] {
  const groups = new Map<string, LegendaryAnimalGroup>();

  for (const material of materials) {
    if (material.quality !== "legendary" || !material.animal) continue;

    const key = material.animal.en;
    let group = groups.get(key);
    if (!group) {
      group = {
        id: key.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        animal: material.animal,
      };
      groups.set(key, group);
    }

    if (material.deliveryType === "pelt") {
      group.trapperPeltId = material.id;
    } else if (material.deliveryType === "part") {
      group.fencePartId = material.id;
      const fenceRecipe = recipes.find(
        (recipe) =>
          recipe.vendor === "fence" &&
          recipe.ingredients.some((i) => i.materialId === material.id)
      );
      if (fenceRecipe) {
        group.fenceRecipeId = fenceRecipe.id;
      }
    }
  }

  return Array.from(groups.values()).sort((a, b) =>
    a.animal.en.localeCompare(b.animal.en)
  );
}

export interface QuickSyncRecipeGroup {
  id: string;
  category?: RecipeCategory;
  name?: LocalizedText;
  recipeIds: RecipeId[];
}

const PEARSON_CAMP_CATEGORIES: readonly RecipeCategory[] = [
  "arthurs-lodging",
  "johns-lodging",
  "camp-tables",
  "chuckwagon",
  "main-campfire",
  "scout-campfire",
];

export function getPearsonQuickSyncGroups(recipes: readonly Recipe[]): {
  satchelIds: RecipeId[];
  campAreaGroups: QuickSyncRecipeGroup[];
} {
  const pearson = recipes.filter((r) => r.vendor === "pearson");
  const satchelIds = pearson
    .filter((r) => r.category === "satchel")
    .map((r) => r.id);

  const campAreaGroups: QuickSyncRecipeGroup[] = PEARSON_CAMP_CATEGORIES.map(
    (category) => ({
      id: category,
      category,
      recipeIds: pearson
        .filter((r) => r.category === category)
        .map((r) => r.id),
    })
  ).filter((group) => group.recipeIds.length > 0);

  return { satchelIds, campAreaGroups };
}

export function getTrapperQuickSyncGroups(recipes: readonly Recipe[]): {
  outfitGroups: QuickSyncRecipeGroup[];
  saddleRecipes: Recipe[];
} {
  const trapper = recipes.filter((r) => r.vendor === "trapper");
  const outfitMap = new Map<string, QuickSyncRecipeGroup>();

  for (const recipe of trapper) {
    if (!recipe.outfitSet) continue;
    const key = recipe.outfitSet.en;
    let group = outfitMap.get(key);
    if (!group) {
      group = {
        id: key.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: recipe.outfitSet,
        recipeIds: [],
      };
      outfitMap.set(key, group);
    }
    group.recipeIds.push(recipe.id);
  }

  const saddleRecipes = trapper.filter((r) => r.category === "saddle");

  return {
    outfitGroups: Array.from(outfitMap.values()),
    saddleRecipes,
  };
}

export interface QuickSyncSelections {
  completedRecipeIds: readonly RecipeId[];
  legendaryAnimalIds: readonly string[];
  markLegendaryFenceRecipes: boolean;
}

/**
 * Converte as seleções do assistente de progresso inicial em um payload atômico
 * para o Zustand (`applyBulkSync`).
 */
export function buildBulkSyncPayload(
  selections: QuickSyncSelections,
  legendaryGroups: readonly LegendaryAnimalGroup[],
  recipesById: ReadonlyMap<RecipeId, Recipe>
): BulkSyncPayload {
  const recipeSet = new Set<RecipeId>(
    collectRecipesWithPrerequisites(selections.completedRecipeIds, recipesById)
  );
  const deliveredUpdates: Array<{
    materialId: MaterialId;
    vendor: VendorId;
    minDelivered: number;
  }> = [];

  const selectedLegendaries = new Set(selections.legendaryAnimalIds);

  for (const group of legendaryGroups) {
    if (!selectedLegendaries.has(group.id)) continue;

    if (group.trapperPeltId) {
      deliveredUpdates.push({
        materialId: group.trapperPeltId,
        vendor: "trapper",
        minDelivered: 1,
      });
    }

    if (selections.markLegendaryFenceRecipes && group.fenceRecipeId) {
      recipeSet.add(group.fenceRecipeId);
    } else if (group.fencePartId) {
      deliveredUpdates.push({
        materialId: group.fencePartId,
        vendor: "fence",
        minDelivered: 1,
      });
    }
  }

  return {
    completedRecipeIdsToAdd: Array.from(recipeSet),
    deliveredUpdates,
  };
}
