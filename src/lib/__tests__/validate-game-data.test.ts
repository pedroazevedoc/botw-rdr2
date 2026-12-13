import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { validateGameData } from "../validate-game-data.ts";
import type { Material, Recipe } from "../../types/game.ts";

const materialsPath = resolve(process.cwd(), "src/data/materials.json");
const recipesPath = resolve(process.cwd(), "src/data/recipes.json");

const materials = JSON.parse(readFileSync(materialsPath, "utf8")) as Material[];
const recipes = JSON.parse(readFileSync(recipesPath, "utf8")) as Recipe[];

/**
 * Testes unitários para a validação de dados do jogo.
 */
describe("validateGameData (Full dataset integrity: Pearson, Fence, Trapper)", () => {
  it("validates all materials.json and recipes.json entries without errors", () => {
    const result = validateGameData(materials, recipes);
    assert.equal(
      result.valid,
      true,
      `Data validation failed:\n${result.errors.join("\n")}`
    );
    assert.ok(materials.length >= 109);
    assert.ok(recipes.length >= 165);
    assert.ok(recipes.some((r) => r.vendor === "pearson"));
    assert.ok(recipes.some((r) => r.vendor === "fence"));
    assert.ok(recipes.some((r) => r.vendor === "trapper"));
  });

  it("detects dangling materialId references and invalid IDs", () => {
    const brokenRecipe: Recipe = {
      id: "Invalid_ID",
      name: { pt: "Teste", en: "" },
      vendor: "pearson",
      category: "satchel",
      price: 0,
      ingredients: [{ materialId: "non-existent-pelt", quantity: 1 }],
    };

    const result = validateGameData(materials, [brokenRecipe]);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("kebab-case")));
    assert.ok(result.errors.some((e) => e.includes("incomplete bilingual name")));
    assert.ok(result.errors.some((e) => e.includes("unknown materialId")));
  });

  it("detects orphan materials and duplicate names per language", () => {
    const sampleMaterials: Material[] = [
      {
        id: "used-pelt",
        name: { pt: "Pele Repetida", en: "Repeated Pelt" },
        quality: "perfect",
        deliveryType: "pelt",
        region: { pt: "Heartlands", en: "The Heartlands" },
      },
      {
        id: "orphan-pelt",
        name: { pt: "pele repetida", en: "Unique Pelt" },
        quality: "perfect",
        deliveryType: "pelt",
        region: { pt: "Heartlands", en: "The Heartlands" },
      },
    ];

    const sampleRecipes: Recipe[] = [
      {
        id: "sample-recipe-a",
        name: { pt: "Receita A", en: "Same Recipe" },
        vendor: "pearson",
        category: "satchel",
        price: 0,
        ingredients: [
          { materialId: "used-pelt", quantity: 1 },
          { materialId: "used-pelt", quantity: 2 },
        ],
        prerequisiteRecipeIds: ["sample-recipe-a"],
      },
      {
        id: "sample-recipe-b",
        name: { pt: "Receita B", en: "same recipe" },
        vendor: "pearson",
        category: "satchel",
        price: 0,
        ingredients: [{ materialId: "used-pelt", quantity: 1 }],
      },
    ];

    const result = validateGameData(sampleMaterials, sampleRecipes);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("Orphan material")));
    assert.ok(result.errors.some((e) => e.includes("Duplicate material name.pt")));
    assert.ok(result.errors.some((e) => e.includes("Duplicate recipe name.en")));
    assert.ok(result.errors.some((e) => e.includes("duplicate ingredient")));
    assert.ok(result.errors.some((e) => e.includes("itself as a prerequisite")));
  });
});
