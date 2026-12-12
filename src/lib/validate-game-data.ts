import type { LocalizedText, Material, MaterialId, Recipe, RecipeId } from "../types/game.ts";

const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidLocalizedText(text: LocalizedText | undefined): boolean {
  return Boolean(text && text.pt.trim().length > 0 && text.en.trim().length > 0);
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

export interface DataValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Valida integridade referencial, unicidade de IDs em kebab-case,
 * traduções bilíngues obrigatórias e higiene de dados (órfãos e nomes duplicados).
 * Função pura sem acoplamento a imports estáticos ou aliases de bundler.
 */
export function validateGameData(
  materials: readonly Material[],
  recipes: readonly Recipe[]
): DataValidationResult {
  const errors: string[] = [];
  const materialIds = new Set<MaterialId>();
  const recipeIds = new Set<RecipeId>();
  const usedMaterialIds = new Set<MaterialId>();

  const materialNamesPt = new Map<string, MaterialId>();
  const materialNamesEn = new Map<string, MaterialId>();
  const recipeNamesPt = new Map<string, RecipeId>();
  const recipeNamesEn = new Map<string, RecipeId>();

  for (const material of materials) {
    if (!KEBAB_CASE_REGEX.test(material.id)) {
      errors.push(`Material ID "${material.id}" is not valid kebab-case.`);
    }
    if (materialIds.has(material.id)) {
      errors.push(`Duplicate material ID "${material.id}".`);
    }
    materialIds.add(material.id);

    if (!isValidLocalizedText(material.name)) {
      errors.push(`Material "${material.id}" has incomplete bilingual name.`);
    } else {
      const ptKey = normalizeName(material.name.pt);
      const enKey = normalizeName(material.name.en);

      const existingPt = materialNamesPt.get(ptKey);
      if (existingPt) {
        errors.push(
          `Duplicate material name.pt "${material.name.pt}" in "${material.id}" (already used by "${existingPt}").`
        );
      } else {
        materialNamesPt.set(ptKey, material.id);
      }

      const existingEn = materialNamesEn.get(enKey);
      if (existingEn) {
        errors.push(
          `Duplicate material name.en "${material.name.en}" in "${material.id}" (already used by "${existingEn}").`
        );
      } else {
        materialNamesEn.set(enKey, material.id);
      }
    }

    if (!isValidLocalizedText(material.region)) {
      errors.push(`Material "${material.id}" has incomplete bilingual region.`);
    }
    if (material.animal && !isValidLocalizedText(material.animal)) {
      errors.push(`Material "${material.id}" has incomplete bilingual animal.`);
    }
    if (
      material.recommendedWeapon &&
      !isValidLocalizedText(material.recommendedWeapon)
    ) {
      errors.push(
        `Material "${material.id}" has incomplete bilingual recommendedWeapon.`
      );
    }
    if (material.notes && !isValidLocalizedText(material.notes)) {
      errors.push(`Material "${material.id}" has incomplete bilingual notes.`);
    }
  }

  for (const recipe of recipes) {
    if (!KEBAB_CASE_REGEX.test(recipe.id)) {
      errors.push(`Recipe ID "${recipe.id}" is not valid kebab-case.`);
    }
    if (recipeIds.has(recipe.id)) {
      errors.push(`Duplicate recipe ID "${recipe.id}".`);
    }
    recipeIds.add(recipe.id);

    if (!isValidLocalizedText(recipe.name)) {
      errors.push(`Recipe "${recipe.id}" has incomplete bilingual name.`);
    } else {
      const ptKey = normalizeName(recipe.name.pt);
      const enKey = normalizeName(recipe.name.en);

      const existingPt = recipeNamesPt.get(ptKey);
      if (existingPt) {
        errors.push(
          `Duplicate recipe name.pt "${recipe.name.pt}" in "${recipe.id}" (already used by "${existingPt}").`
        );
      } else {
        recipeNamesPt.set(ptKey, recipe.id);
      }

      const existingEn = recipeNamesEn.get(enKey);
      if (existingEn) {
        errors.push(
          `Duplicate recipe name.en "${recipe.name.en}" in "${recipe.id}" (already used by "${existingEn}").`
        );
      } else {
        recipeNamesEn.set(enKey, recipe.id);
      }
    }

    if (!Number.isFinite(recipe.price) || recipe.price < 0) {
      errors.push(`Recipe "${recipe.id}" has invalid price "${recipe.price}".`);
    }

    if (recipe.outfitSet && !isValidLocalizedText(recipe.outfitSet)) {
      errors.push(`Recipe "${recipe.id}" has incomplete bilingual outfitSet.`);
    }

    if (recipe.ingredients.length === 0) {
      errors.push(`Recipe "${recipe.id}" has no ingredients.`);
    }

    const recipeIngredientIds = new Set<MaterialId>();
    for (const ingredient of recipe.ingredients) {
      if (!materialIds.has(ingredient.materialId)) {
        errors.push(
          `Recipe "${recipe.id}" references unknown materialId "${ingredient.materialId}".`
        );
      } else {
        usedMaterialIds.add(ingredient.materialId);
      }
      if (recipeIngredientIds.has(ingredient.materialId)) {
        errors.push(
          `Recipe "${recipe.id}" lists duplicate ingredient "${ingredient.materialId}".`
        );
      }
      recipeIngredientIds.add(ingredient.materialId);

      if (!Number.isInteger(ingredient.quantity) || ingredient.quantity <= 0) {
        errors.push(
          `Recipe "${recipe.id}" has invalid quantity for "${ingredient.materialId}".`
        );
      }
    }
  }

  for (const recipe of recipes) {
    for (const prereqId of recipe.prerequisiteRecipeIds ?? []) {
      if (prereqId === recipe.id) {
        errors.push(`Recipe "${recipe.id}" cannot list itself as a prerequisite.`);
      } else if (!recipeIds.has(prereqId)) {
        errors.push(
          `Recipe "${recipe.id}" references unknown prerequisiteRecipeId "${prereqId}".`
        );
      }
    }
  }

  for (const material of materials) {
    if (!usedMaterialIds.has(material.id)) {
      errors.push(
        `Orphan material "${material.id}" is not referenced by any recipe.`
      );
    }
  }

  return { valid: errors.length === 0, errors };
}
