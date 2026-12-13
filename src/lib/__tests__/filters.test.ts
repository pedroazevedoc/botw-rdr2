import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  DEFAULT_CATALOG_FILTERS,
  DEFAULT_HUNTING_FILTERS,
  filterHuntingList,
  filterVendorRecipes,
} from "../filters.ts";
import { calculateHuntingList } from "../hunting-list.ts";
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
});
