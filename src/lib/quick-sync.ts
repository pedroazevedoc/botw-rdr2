import type { Recipe, RecipeId } from "../types/game.ts";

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
