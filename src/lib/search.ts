import Fuse, { type IFuseOptions } from "fuse.js";
import type {
  Material,
  MaterialId,
  Recipe,
  RecipeId,
} from "../types/game.ts";

const SEARCH_THRESHOLD = 0.18;
const MIN_MATCH_CHAR_LENGTH = 2;

const MATERIAL_FUSE_OPTIONS: IFuseOptions<Material> = {
  includeScore: true,
  ignoreLocation: true,
  ignoreDiacritics: true,
  threshold: SEARCH_THRESHOLD,
  minMatchCharLength: MIN_MATCH_CHAR_LENGTH,
  keys: [
    { name: "name.pt", weight: 2.0 },
    { name: "name.en", weight: 2.0 },
    { name: "animal.pt", weight: 1.6 },
    { name: "animal.en", weight: 1.6 },
    { name: "aliases.pt", weight: 1.3 },
    { name: "aliases.en", weight: 1.3 },
    { name: "region.pt", weight: 0.6 },
    { name: "region.en", weight: 0.6 },
  ],
};

export interface SearchableRecipe {
  id: RecipeId;
  recipe: Recipe;
  ingredientTerms: string[];
}

const RECIPE_FUSE_OPTIONS: IFuseOptions<SearchableRecipe> = {
  includeScore: true,
  ignoreLocation: true,
  ignoreDiacritics: true,
  threshold: SEARCH_THRESHOLD,
  minMatchCharLength: MIN_MATCH_CHAR_LENGTH,
  keys: [
    { name: "recipe.name.pt", weight: 2.0 },
    { name: "recipe.name.en", weight: 2.0 },
    { name: "recipe.outfitSet.pt", weight: 1.2 },
    { name: "recipe.outfitSet.en", weight: 1.2 },
    { name: "ingredientTerms", weight: 1.5 },
  ],
};

function collectMaterialTerms(material: Material): string[] {
  const terms: string[] = [material.name.pt, material.name.en];

  if (material.animal) {
    terms.push(material.animal.pt, material.animal.en);
  }
  if (material.aliases) {
    terms.push(...material.aliases.pt, ...material.aliases.en);
  }

  return terms;
}

export function createMaterialSearchIndex(
  materials: readonly Material[]
): Fuse<Material> {
  return new Fuse([...materials], MATERIAL_FUSE_OPTIONS);
}

/**
 * Executa busca bilíngue cruzada nos materiais.
 * Retorna `null` quando a consulta está vazia (sem filtro de texto ativo).
 */
export function searchMaterialIds(
  index: Fuse<Material>,
  query: string
): Set<MaterialId> | null {
  const trimmed = query.trim();
  if (trimmed.length === 0) return null;

  return new Set(index.search(trimmed).map((result) => result.item.id));
}

export function createRecipeSearchIndex(
  recipes: readonly Recipe[],
  materialsById: ReadonlyMap<MaterialId, Material>
): Fuse<SearchableRecipe> {
  const searchable: SearchableRecipe[] = recipes.map((recipe) => {
    const ingredientTerms: string[] = [];

    for (const ingredient of recipe.ingredients) {
      const material = materialsById.get(ingredient.materialId);
      if (material) {
        ingredientTerms.push(...collectMaterialTerms(material));
      }
    }

    return {
      id: recipe.id,
      recipe,
      ingredientTerms,
    };
  });

  return new Fuse(searchable, RECIPE_FUSE_OPTIONS);
}

/**
 * Executa busca bilíngue cruzada em receitas (nome PT/EN + ingredientes PT/EN).
 * Retorna `null` quando a consulta está vazia (sem filtro de texto ativo).
 */
export function searchRecipeIds(
  index: Fuse<SearchableRecipe>,
  query: string
): Set<RecipeId> | null {
  const trimmed = query.trim();
  if (trimmed.length === 0) return null;

  return new Set(index.search(trimmed).map((result) => result.item.id));
}
