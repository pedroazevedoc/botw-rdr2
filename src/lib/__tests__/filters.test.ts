import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  DEFAULT_CATALOG_FILTERS,
  DEFAULT_HUNTING_FILTERS,
  filterCraftedMaterials,
  filterHuntingList,
  filterVendorRecipes,
} from "../filters.ts";
import {
  calculateCraftedMaterials,
  calculateHuntingList,
} from "../hunting-list.ts";
import type { Material, PersistedProgressState, Recipe } from "../../types/game.ts";

const materials = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/materials.json"), "utf8")
) as Material[];
const recipes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/recipes.json"), "utf8")
) as Recipe[];
const materialsById = new Map(materials.map((m) => [m.id, m]));

describe("filterHuntingList and filterVendorRecipes", () => {
  it("filters hunting list by deliveryType, quality, and status", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [],
      materials: {
        "perfect-ram-carcass": {
          inInventory: 1,
          deliveredByVendor: {},
        },
      },
    };

    const needs = calculateHuntingList(recipes, progress, materialsById);

    const carcasses = filterHuntingList(
      needs,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, deliveryType: "carcass" },
      null
    );
    assert.equal(carcasses.length, 3);

    const inInventoryCarcass = filterHuntingList(
      needs,
      materialsById,
      {
        ...DEFAULT_HUNTING_FILTERS,
        deliveryType: "carcass",
        status: "in-inventory",
      },
      null
    );
    assert.equal(inInventoryCarcass.length, 1);
    assert.equal(inInventoryCarcass[0].materialId, "perfect-ram-carcass");

    const anyQualityParts = filterHuntingList(
      needs,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, quality: "any", deliveryType: "part" },
      null
    );
    assert.ok(anyQualityParts.length >= 5);
    assert.ok(
      anyQualityParts.every((item) => {
        const mat = materialsById.get(item.materialId);
        return mat?.quality === "any" && mat?.deliveryType === "part";
      })
    );

    const fenceUniqueItems = filterHuntingList(
      needs,
      materialsById,
      {
        ...DEFAULT_HUNTING_FILTERS,
        vendor: "fence",
        deliveryType: "unique",
      },
      null
    );
    assert.ok(fenceUniqueItems.length >= 9);
  });

  it("includes materials with partial horse inventory (inInventory > 0 and remainingToHunt > 0) when filtering by in-inventory", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [],
      materials: {
        // Exige várias peles de cervo no total; 1 no cavalo deixa remainingToHunt > 0
        "perfect-deer-pelt": {
          inInventory: 1,
          deliveredByVendor: {},
        },
        // Exige apenas 1 carcaça de carneiro; 1 no cavalo deixa remainingToHunt === 0
        "perfect-ram-carcass": {
          inInventory: 1,
          deliveredByVendor: {},
        },
      },
    };

    const needs = calculateHuntingList(recipes, progress, materialsById);
    const inInventoryItems = filterHuntingList(
      needs,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, status: "in-inventory" },
      null
    );

    const ids = inInventoryItems.map((item) => item.materialId);
    assert.ok(ids.includes("perfect-deer-pelt"));
    assert.ok(ids.includes("perfect-ram-carcass"));
    assert.equal(inInventoryItems.length, 2);

    const deer = inInventoryItems.find(
      (item) => item.materialId === "perfect-deer-pelt"
    );
    assert.ok(deer);
    assert.ok(deer.remainingToHunt > 0);
    assert.equal(deer.status, "missing");
  });

  it("filters catalog recipes by category and completion status", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["tonics-satchel"],
      materials: {
        "perfect-alligator-skin": {
          inInventory: 0,
          deliveredByVendor: { pearson: 1 },
        },
      },
    };

    const completedSatchels = filterVendorRecipes(
      recipes,
      progress,
      { ...DEFAULT_CATALOG_FILTERS, category: "satchel", status: "completed" },
      null
    );
    assert.equal(completedSatchels.length, 1);
    assert.equal(completedSatchels[0].id, "tonics-satchel");

    const readyUpgrades = filterVendorRecipes(
      recipes,
      progress,
      { ...DEFAULT_CATALOG_FILTERS, category: "arthurs-lodging", status: "ready" },
      null
    );
    assert.equal(readyUpgrades.length, 1);
    assert.equal(readyUpgrades[0].id, "arthur-alligator-skull");
  });

  it("shows crafted materials only when status is crafted or when searching in status all", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["pigskin-rifleman-gloves", "rugged-wrangler-vest"],
      materials: {},
    };

    const needs = calculateHuntingList(recipes, progress, materialsById);
    const crafted = calculateCraftedMaterials(recipes, progress, materialsById);

    assert.equal(crafted.length, 1);
    assert.equal(crafted[0].materialId, "perfect-pig-hide");

    // Em "all" sem busca: crafted fica oculto
    const hiddenInAll = filterCraftedMaterials(
      crafted,
      materialsById,
      DEFAULT_HUNTING_FILTERS,
      null
    );
    assert.equal(hiddenInAll.length, 0);

    // Em "all" COM busca: crafted aparece se casar com matchingMaterialIds
    const shownOnSearch = filterCraftedMaterials(
      crafted,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, query: "porco" },
      new Set(["perfect-pig-hide"])
    );
    assert.equal(shownOnSearch.length, 1);
    assert.equal(shownOnSearch[0].materialId, "perfect-pig-hide");

    // Em status "crafted": filterHuntingList retorna [] e filterCraftedMaterials retorna os fabricados
    const pendingWhenCrafted = filterHuntingList(
      needs,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, status: "crafted" },
      null
    );
    assert.equal(pendingWhenCrafted.length, 0);

    const shownWhenCrafted = filterCraftedMaterials(
      crafted,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, status: "crafted", vendor: "trapper" },
      null
    );
    assert.equal(shownWhenCrafted.length, 1);

    // Filtro de outro vendedor exclui o material fabricado
    const wrongVendor = filterCraftedMaterials(
      crafted,
      materialsById,
      { ...DEFAULT_HUNTING_FILTERS, status: "crafted", vendor: "pearson" },
      null
    );
    assert.equal(wrongVendor.length, 0);
  });
});
