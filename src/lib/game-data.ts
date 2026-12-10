import materialsJson from "@/data/materials.json";
import recipesJson from "@/data/recipes.json";
import vendorsJson from "@/data/vendors.json";
import type {
  Material,
  MaterialId,
  Recipe,
  RecipeId,
  Vendor,
  VendorId,
} from "@/types/game";

export { validateGameData, type DataValidationResult } from "@/lib/validate-game-data";

export const VENDORS: readonly Vendor[] = vendorsJson as Vendor[];
export const MATERIALS: readonly Material[] = materialsJson as Material[];
export const RECIPES: readonly Recipe[] = recipesJson as Recipe[];

export const MATERIALS_BY_ID: ReadonlyMap<MaterialId, Material> = new Map(
  MATERIALS.map((material) => [material.id, material])
);

export const RECIPES_BY_ID: ReadonlyMap<RecipeId, Recipe> = new Map(
  RECIPES.map((recipe) => [recipe.id, recipe])
);

export const VENDORS_BY_ID: ReadonlyMap<VendorId, Vendor> = new Map(
  VENDORS.map((vendor) => [vendor.id, vendor])
);

export function getRecipesByVendor(vendor: VendorId): Recipe[] {
  return RECIPES.filter((recipe) => recipe.vendor === vendor);
}
