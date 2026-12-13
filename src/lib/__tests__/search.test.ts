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
  const pearsonRecipeIndex = createRecipeSearchIndex(
    recipes.filter((recipe) => recipe.vendor === "pearson"),
    materialsById
  );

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
    assert.equal(noAccent?.has("pheasant-feather"), false);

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

  it("returns only alligator materials and Pearson recipes when searching 'jacare'", () => {
    const materialMatches = searchMaterialIds(materialIndex, "jacare");
    assert.deepEqual(
      materialMatches,
      new Set([
        "perfect-alligator-skin",
        "legendary-alligator-skin",
        "legendary-alligator-tooth",
      ])
    );

    const pearsonMatches = searchRecipeIds(pearsonRecipeIndex, "jacare");
    assert.deepEqual(pearsonMatches, new Set(["arthur-alligator-skull"]));
  });

  it("avoids false positives for short animal names like veado, coelho, urso, alce, and aguia", () => {
    const deerMatches = searchMaterialIds(materialIndex, "veado");
    assert.deepEqual(
      deerMatches,
      new Set([
        "perfect-deer-pelt",
        "perfect-buck-pelt",
        "buck-antler",
        "legendary-buck-antler",
        "legendary-buck-pelt",
      ])
    );

    const buckMatches = searchMaterialIds(materialIndex, "cariacu");
    assert.deepEqual(
      buckMatches,
      new Set([
        "perfect-buck-pelt",
        "buck-antler",
        "legendary-buck-antler",
        "legendary-buck-pelt",
      ])
    );

    const rabbitMatches = searchMaterialIds(materialIndex, "coelho");
    assert.deepEqual(rabbitMatches, new Set(["perfect-rabbit-pelt"]));

    const bearMatches = searchMaterialIds(materialIndex, "urso");
    assert.deepEqual(
      bearMatches,
      new Set([
        "perfect-bear-pelt",
        "perfect-black-bear-pelt",
        "legendary-bear-pelt",
        "legendary-bear-claw",
      ])
    );

    const mooseMatches = searchMaterialIds(materialIndex, "alce");
    assert.deepEqual(
      mooseMatches,
      new Set([
        "perfect-moose-pelt",
        "moose-antler",
        "legendary-moose-antler",
        "legendary-moose-pelt",
        "perfect-elk-pelt",
      ])
    );

    const eagleMatches = searchMaterialIds(materialIndex, "aguia");
    assert.deepEqual(eagleMatches, new Set(["eagle-feather"]));
  });

  it("matches only recipes related to 'coelho' and 'veado' without unrelated items", () => {
    const rabbitRecipes = searchRecipeIds(pearsonRecipeIndex, "coelho");
    assert.deepEqual(rabbitRecipes, new Set(["valuables-satchel"]));

    const deerRecipes = searchRecipeIds(pearsonRecipeIndex, "veado");
    assert.ok(deerRecipes?.has("tonics-satchel"));
    assert.ok(deerRecipes?.has("valuables-satchel"));
    assert.equal(deerRecipes?.has("arthur-alligator-skull"), false);
  });
});
