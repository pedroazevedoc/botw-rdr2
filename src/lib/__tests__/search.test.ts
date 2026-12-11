import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  createMaterialSearchIndex,
  createRecipeSearchIndex,
  searchMaterialIds,
  searchRecipeIds,
} from "../search.ts";
import type { Material, Recipe } from "../../types/game.ts";

const materials = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/materials.json"), "utf8")
) as Material[];
const recipes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/recipes.json"), "utf8")
) as Recipe[];
const materialsById = new Map(materials.map((m) => [m.id, m]));

describe("bilingual cross-language search (Fuse.js)", () => {
  const materialIndex = createMaterialSearchIndex(materials);
  const recipeIndex = createRecipeSearchIndex(recipes, materialsById);

  it("returns null for empty or whitespace queries", () => {
    assert.equal(searchMaterialIds(materialIndex, ""), null);
    assert.equal(searchMaterialIds(materialIndex, "   "), null);
    assert.equal(searchRecipeIds(recipeIndex, ""), null);
  });

  it("finds Suçuarana when searching in English (Cougar) and vice-versa", () => {
    const enMatch = searchMaterialIds(materialIndex, "Cougar");
    assert.ok(enMatch?.has("perfect-cougar-pelt"));

    const ptMatch = searchMaterialIds(materialIndex, "Suçuarana");
    assert.ok(ptMatch?.has("perfect-cougar-pelt"));
  });

  it("ignores accents/diacritics and tolerates minor typos", () => {
    const noCedilla = searchMaterialIds(materialIndex, "sucuarana");
    assert.ok(noCedilla?.has("perfect-cougar-pelt"));

    const noAccent = searchMaterialIds(materialIndex, "bisao");
    assert.ok(noAccent?.has("perfect-bison-pelt"));

    const typo = searchMaterialIds(materialIndex, "Couger");
    assert.ok(typo?.has("perfect-cougar-pelt"));
  });

  it("matches recipes by bilingual name and by ingredient names in either language", () => {
    const byEnName = searchRecipeIds(recipeIndex, "Legend of the East");
    assert.ok(byEnName?.has("legend-of-the-east-satchel"));

    const byIngredientEn = searchRecipeIds(recipeIndex, "Panther");
    assert.ok(byIngredientEn?.has("kit-satchel"));

    const byIngredientPt = searchRecipeIds(recipeIndex, "Iguana");
    assert.ok(byIngredientPt?.has("materials-satchel"));
  });
});
