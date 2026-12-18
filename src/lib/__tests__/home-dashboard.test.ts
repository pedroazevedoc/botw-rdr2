import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateHomeDashboard } from "../home-dashboard.ts";
import type {
  Material,
  PersistedProgressState,
  Recipe,
} from "../../types/game.ts";

const MATERIALS: readonly Material[] = [
  {
    id: "perfect-deer-pelt",
    name: { pt: "Pele Perfeita de Cervo", en: "Perfect Deer Pelt" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "New Hanover", en: "New Hanover" },
  },
  {
    id: "perfect-pig-hide",
    name: { pt: "Pele Perfeita de Porco", en: "Perfect Pig Hide" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "Flatneck Station", en: "Flatneck Station" },
  },
  {
    id: "legendary-buck-antler",
    name: { pt: "Chifre de Gamo Lendário", en: "Legendary Buck Antler" },
    quality: "legendary",
    deliveryType: "part",
    region: { pt: "Big Valley", en: "Big Valley" },
  },
];

const MATERIALS_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

const RECIPES: readonly Recipe[] = [
  {
    id: "satchel-1",
    name: { pt: "Bolsa 1", en: "Satchel 1" },
    vendor: "pearson",
    category: "satchel",
    price: 0,
    ingredients: [{ materialId: "perfect-deer-pelt", quantity: 1 }],
  },
  {
    id: "pig-gloves",
    name: { pt: "Luvas", en: "Gloves" },
    vendor: "trapper",
    category: "gloves",
    price: 8,
    ingredients: [{ materialId: "perfect-pig-hide", quantity: 1 }],
  },
  {
    id: "buck-trinket",
    name: { pt: "Amuleto de Gamo", en: "Buck Antler Trinket" },
    vendor: "fence",
    category: "trinket",
    price: 21,
    ingredients: [{ materialId: "legendary-buck-antler", quantity: 1 }],
  },
];

describe("calculateHomeDashboard", () => {
  it("computes empty progress accurately", () => {
    const empty: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [],
      materials: {},
    };

    const result = calculateHomeDashboard(RECIPES, MATERIALS_BY_ID, empty);
    assert.equal(result.totalRecipes, 3);
    assert.equal(result.completedRecipes, 0);
    assert.equal(result.overallPercent, 0);
    assert.equal(result.readyToCraftCount, 0);
    assert.equal(result.unitsLeftToHunt, 3);
    assert.equal(result.unitsInInventory, 0);
    assert.equal(result.craftedMaterialsCount, 0);
    assert.equal(result.totalMaterialsCount, 3);
  });

  it("aggregates completed recipes, ready-to-craft counts, horse units, and per-vendor percentages", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["buck-trinket"],
      materials: {
        "perfect-deer-pelt": {
          inInventory: 0,
          deliveredByVendor: { pearson: 1 },
        },
        "perfect-pig-hide": {
          inInventory: 1,
          deliveredByVendor: {},
        },
      },
    };

    const result = calculateHomeDashboard(RECIPES, MATERIALS_BY_ID, progress);
    assert.equal(result.completedRecipes, 1);
    assert.equal(result.overallPercent, 33);
    assert.equal(result.readyToCraftCount, 1);
    assert.equal(result.unitsLeftToHunt, 0);
    assert.equal(result.unitsInInventory, 1);
    assert.equal(result.craftedMaterialsCount, 1);
    assert.equal(result.totalMaterialsCount, 3);

    assert.deepEqual(result.byVendor.pearson, {
      completed: 0,
      total: 1,
      percent: 0,
      readyCount: 1,
    });
    assert.deepEqual(result.byVendor.trapper, {
      completed: 0,
      total: 1,
      percent: 0,
      readyCount: 0,
    });
    assert.deepEqual(result.byVendor.fence, {
      completed: 1,
      total: 1,
      percent: 100,
      readyCount: 0,
    });
  });
});
