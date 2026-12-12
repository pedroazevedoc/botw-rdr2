import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateGameData } from "../src/lib/validate-game-data.ts";
import type { Material, Recipe, VendorId } from "../src/types/game.ts";

const materialsPath = resolve(process.cwd(), "src/data/materials.json");
const recipesPath = resolve(process.cwd(), "src/data/recipes.json");

const materials = JSON.parse(readFileSync(materialsPath, "utf8")) as Material[];
const recipes = JSON.parse(readFileSync(recipesPath, "utf8")) as Recipe[];

const result = validateGameData(materials, recipes);

if (!result.valid) {
  console.error(
    `Game data validation failed with ${result.errors.length} error(s):\n`
  );
  for (const error of result.errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const countsByVendor: Record<VendorId, number> = {
  pearson: 0,
  trapper: 0,
  fence: 0,
};

for (const recipe of recipes) {
  countsByVendor[recipe.vendor] += 1;
}

console.log(
  `Game data is valid! ${materials.length} materials, ${recipes.length} recipes ` +
    `(Pearson: ${countsByVendor.pearson}, Trapper: ${countsByVendor.trapper}, Fence: ${countsByVendor.fence}).`
);
