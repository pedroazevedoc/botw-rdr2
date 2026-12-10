import type { LocalizedText, Material, MaterialId, Recipe, RecipeId } from "../types/game.ts";

const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidLocalizedText(text: LocalizedText | undefined): boolean {
  return Boolean(text && text.pt.trim().length > 0 && text.en.trim().length > 0);
}

export interface DataValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Valida integridade referencial, unicidade de IDs em kebab-case e traduções bilíngues.
 * Função pura sem acoplamento a imports estáticos ou aliases de bundler.
 */
export function validateGameData(
  materials: readonly Material[],
  recipes: readonly Recipe[]
): DataValidationResult {
  const errors: string[] = [];
  const materialIds = new Set<MaterialId>();
  const recipeIds = new Set<RecipeId>();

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
    }
    if (recipe.ingredients.length === 0) {
      errors.push(`Recipe "${recipe.id}" has no ingredients.`);
    }

    for (const ingredient of recipe.ingredients) {
      if (!materialIds.has(ingredient.materialId)) {
        errors.push(
          `Recipe "${recipe.id}" references unknown materialId "${ingredient.materialId}".`
        );
      }
      if (!Number.isInteger(ingredient.quantity) || ingredient.quantity <= 0) {
        errors.push(
          `Recipe "${recipe.id}" has invalid quantity for "${ingredient.materialId}".`
        );
      }
    }
  }

  for (const recipe of recipes) {
    for (const prereqId of recipe.prerequisiteRecipeIds ?? []) {
      if (!recipeIds.has(prereqId)) {
        errors.push(
          `Recipe "${recipe.id}" references unknown prerequisiteRecipeId "${prereqId}".`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
