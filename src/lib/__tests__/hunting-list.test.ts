import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateCraftedMaterials,
  calculateCraftMaterialConsumption,
  calculateHuntingList,
  getHuntingListSummary,
  getImpliedLegendaryDeliveries,
  getMaterialMaxUnits,
  getMaterialRecipesByStatus,
  getRecipeProgress,
  invertDeliveredAdjustments,
} from "../hunting-list.ts";
import type {
  Material,
  PersistedProgressState,
  Recipe,
} from "../../types/game.ts";

const SAMPLE_RECIPES: Recipe[] = [
  {
    id: "tonics-satchel",
    name: { pt: "Bolsa de Tônicos", en: "Tonics Satchel" },
    vendor: "pearson",
    category: "satchel",
    price: 0,
    ingredients: [
      { materialId: "perfect-deer-pelt", quantity: 1 },
      { materialId: "perfect-buck-pelt", quantity: 1 },
    ],
  },
  {
    id: "kit-satchel",
    name: { pt: "Bolsa de Kit", en: "Kit Satchel" },
    vendor: "pearson",
    category: "satchel",
    price: 0,
    ingredients: [{ materialId: "perfect-deer-pelt", quantity: 2 }],
  },
  {
    id: "trapper-buck-vest",
    name: { pt: "Colete de Gamo", en: "Buck Vest" },
    vendor: "trapper",
    category: "vest",
    price: 25,
    ingredients: [{ materialId: "perfect-buck-pelt", quantity: 3 }],
  },
];

const EMPTY_PROGRESS: PersistedProgressState = {
  version: 1,
  completedRecipeIds: [],
  materials: {},
};

/**
 * Testes unitários para a biblioteca de Lista de Caça.
 */
describe("calculateHuntingList", () => {
  it("consolidates pending materials across multiple recipes and vendors", () => {
    const needs = calculateHuntingList(SAMPLE_RECIPES, EMPTY_PROGRESS);

    const buck = needs.find((item) => item.materialId === "perfect-buck-pelt");
    assert.ok(buck);
    assert.equal(buck.totalRequired, 4);
    assert.equal(buck.remainingToDeliver, 4);
    assert.equal(buck.remainingToHunt, 4);
    assert.equal(buck.status, "missing");
    assert.deepEqual(buck.byVendor, {
      pearson: { required: 1, delivered: 0, remaining: 1 },
      trapper: { required: 3, delivered: 0, remaining: 3 },
    });

    const deer = needs.find((item) => item.materialId === "perfect-deer-pelt");
    assert.ok(deer);
    assert.equal(deer.totalRequired, 3);
    assert.equal(deer.remainingToHunt, 3);
  });

  it("keeps delivered stock independent per vendor (excess at Pearson does not reduce Trapper need)", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [],
      materials: {
        "perfect-buck-pelt": {
          inInventory: 1,
          deliveredByVendor: { pearson: 5, trapper: 1 },
        },
      },
    };

    const needs = calculateHuntingList(SAMPLE_RECIPES, progress);
    const buck = needs.find((item) => item.materialId === "perfect-buck-pelt");

    assert.ok(buck);
    assert.deepEqual(buck.byVendor.pearson, {
      required: 1,
      delivered: 5,
      remaining: 0,
    });
    assert.deepEqual(buck.byVendor.trapper, {
      required: 3,
      delivered: 1,
      remaining: 2,
    });
    assert.equal(buck.remainingToDeliver, 2);
    assert.equal(buck.remainingToHunt, 1);
    assert.equal(buck.status, "missing");
  });

  it("marks material as in-inventory when horse inventory covers remaining deliveries", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["trapper-buck-vest"],
      materials: {
        "perfect-buck-pelt": {
          inInventory: 1,
          deliveredByVendor: {},
        },
      },
    };

    const needs = calculateHuntingList(SAMPLE_RECIPES, progress);
    const buck = needs.find((item) => item.materialId === "perfect-buck-pelt");

    assert.ok(buck);
    assert.equal(buck.remainingToDeliver, 1);
    assert.equal(buck.remainingToHunt, 0);
    assert.equal(buck.status, "in-inventory");
  });

  it("removes completed recipes from consolidated needs and marks fully delivered materials", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["tonics-satchel", "trapper-buck-vest"],
      materials: {
        "perfect-deer-pelt": {
          inInventory: 0,
          deliveredByVendor: { pearson: 2 },
        },
      },
    };

    const needs = calculateHuntingList(SAMPLE_RECIPES, progress);
    assert.equal(needs.length, 1);
    assert.equal(needs[0].materialId, "perfect-deer-pelt");
    assert.equal(needs[0].remainingToDeliver, 0);
    assert.equal(needs[0].remainingToHunt, 0);
    assert.equal(needs[0].status, "delivered");

    const summary = getHuntingListSummary(needs);
    assert.deepEqual(summary, {
      totalMaterials: 1,
      missingCount: 0,
      inInventoryCount: 0,
      deliveredCount: 1,
      totalUnitsToHunt: 0,
      totalUnitsInInventory: 0,
    });
  });

  it("evaluates recipe craftability based on vendor deliveries and prerequisites", () => {
    const lesteRecipe: Recipe = {
      id: "legend-of-the-east-satchel",
      name: { pt: "Bolsa Lenda do Leste", en: "Legend of the East Satchel" },
      vendor: "pearson",
      category: "satchel",
      price: 0,
      ingredients: [{ materialId: "perfect-deer-pelt", quantity: 1 }],
      prerequisiteRecipeIds: ["tonics-satchel"],
    };

    const blocked = getRecipeProgress(lesteRecipe, {
      completedRecipeIds: [],
      materials: {
        "perfect-deer-pelt": {
          inInventory: 0,
          deliveredByVendor: { pearson: 1 },
        },
      },
    });
    assert.equal(blocked.prerequisitesMet, false);
    assert.equal(blocked.readyToCraft, false);

    const ready = getRecipeProgress(lesteRecipe, {
      completedRecipeIds: ["tonics-satchel"],
      materials: {
        "perfect-deer-pelt": {
          inInventory: 0,
          deliveredByVendor: { pearson: 1 },
        },
      },
    });
    assert.equal(ready.prerequisitesMet, true);
    assert.equal(ready.readyToCraft, true);
  });

  it("keeps card order stable when incrementing horse inventory or vendor deliveries", () => {
    const initialOrder = calculateHuntingList(SAMPLE_RECIPES, EMPTY_PROGRESS).map(
      (item) => item.materialId
    );

    const updatedOrder = calculateHuntingList(SAMPLE_RECIPES, {
      completedRecipeIds: [],
      materials: {
        "perfect-buck-pelt": {
          inInventory: 4,
          deliveredByVendor: { pearson: 1 },
        },
      },
    }).map((item) => item.materialId);

    assert.deepEqual(updatedOrder, initialOrder);
  });

  it("requires hunting legendary materials only once even when used in multiple recipes", () => {
    const legendaryMaterials = new Map<string, Material>([
      [
        "legendary-alligator-skin",
        {
          id: "legendary-alligator-skin",
          name: {
            pt: "Couro de Jacaré Lendário",
            en: "Legendary Alligator Skin",
          },
          quality: "legendary",
          deliveryType: "pelt",
          region: { pt: "Bayou Nwa", en: "Bayou Nwa" },
        },
      ],
    ]);

    const legendaryRecipes: Recipe[] = [
      {
        id: "legendary-alligator-gamblers-hat",
        name: { pt: "Chapéu", en: "Hat" },
        vendor: "trapper",
        category: "hat",
        price: 22,
        ingredients: [{ materialId: "legendary-alligator-skin", quantity: 1 }],
      },
      {
        id: "legendary-alligator-vest",
        name: { pt: "Colete", en: "Vest" },
        vendor: "trapper",
        category: "vest",
        price: 35,
        ingredients: [{ materialId: "legendary-alligator-skin", quantity: 1 }],
      },
      {
        id: "legendary-alligator-fowlers",
        name: { pt: "Botas", en: "Fowlers" },
        vendor: "trapper",
        category: "boots",
        price: 35,
        ingredients: [{ materialId: "legendary-alligator-skin", quantity: 1 }],
      },
    ];

    const missingNeeds = calculateHuntingList(
      legendaryRecipes,
      EMPTY_PROGRESS,
      legendaryMaterials
    );
    assert.equal(missingNeeds.length, 1);
    assert.equal(missingNeeds[0].totalRequired, 1);
    assert.equal(missingNeeds[0].remainingToHunt, 1);
    assert.equal(missingNeeds[0].pendingRecipeIds.length, 3);
    assert.deepEqual(missingNeeds[0].byVendor.trapper, {
      required: 1,
      delivered: 0,
      remaining: 1,
    });

    const deliveredNeeds = calculateHuntingList(
      legendaryRecipes,
      {
        completedRecipeIds: [],
        materials: {
          "legendary-alligator-skin": {
            inInventory: 0,
            deliveredByVendor: { trapper: 1 },
          },
        },
      },
      legendaryMaterials
    );
    assert.equal(deliveredNeeds[0].remainingToHunt, 0);
    assert.equal(deliveredNeeds[0].remainingToDeliver, 0);
    assert.equal(deliveredNeeds[0].status, "delivered");

    // Marcar 1 receita lendária como fabricada (sem entrega manual) implica
    // que a pele lendária única já foi caçada e entregue ao vendedor.
    const craftedOneProgress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: ["legendary-alligator-gamblers-hat"],
      materials: {},
    };

    const impliedNeeds = calculateHuntingList(
      legendaryRecipes,
      craftedOneProgress,
      legendaryMaterials
    );
    assert.equal(impliedNeeds.length, 1);
    assert.equal(impliedNeeds[0].pendingRecipeIds.length, 2);
    assert.equal(impliedNeeds[0].remainingToHunt, 0);
    assert.equal(impliedNeeds[0].remainingToDeliver, 0);
    assert.equal(impliedNeeds[0].status, "delivered");
    assert.deepEqual(impliedNeeds[0].byVendor.trapper, {
      required: 1,
      delivered: 1,
      remaining: 0,
    });

    const impliedMap = getImpliedLegendaryDeliveries(
      legendaryRecipes,
      new Set(craftedOneProgress.completedRecipeIds),
      legendaryMaterials
    );
    const vestProgress = getRecipeProgress(
      legendaryRecipes[1],
      craftedOneProgress,
      impliedMap
    );
    assert.equal(vestProgress.satisfiedIngredientsCount, 1);
    assert.equal(vestProgress.readyToCraft, true);
  });
});

describe("calculateCraftMaterialConsumption", () => {
  const pigHide: Material = {
    id: "perfect-pig-hide",
    name: { pt: "Pele Perfeita de Porco", en: "Perfect Pig Hide" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "Flatneck Station", en: "Flatneck Station" },
  };

  const legendaryGator: Material = {
    id: "legendary-alligator-skin",
    name: { pt: "Couro de Jacaré Lendário", en: "Legendary Alligator Skin" },
    quality: "legendary",
    deliveryType: "pelt",
    region: { pt: "Bayou Nwa", en: "Bayou Nwa" },
  };

  const pigGloves: Recipe = {
    id: "pigskin-rifleman-gloves",
    name: { pt: "Luvas Fuzileiro Pele de Porco", en: "Pigskin Rifleman Gloves" },
    vendor: "trapper",
    category: "gloves",
    price: 8,
    ingredients: [{ materialId: "perfect-pig-hide", quantity: 1 }],
  };

  const wranglerVest: Recipe = {
    id: "rugged-wrangler-vest",
    name: { pt: "Colete do Vaqueiro Rústico", en: "Rugged Wrangler Vest" },
    vendor: "trapper",
    category: "vest",
    price: 23,
    ingredients: [{ materialId: "perfect-pig-hide", quantity: 1 }],
  };

  const gatorHat: Recipe = {
    id: "legendary-alligator-gamblers-hat",
    name: { pt: "Chapéu", en: "Hat" },
    vendor: "trapper",
    category: "hat",
    price: 22,
    ingredients: [{ materialId: "legendary-alligator-skin", quantity: 1 }],
  };

  const materialsById = new Map<string, Material>([
    [pigHide.id, pigHide],
    [legendaryGator.id, legendaryGator],
  ]);

  const recipesById = new Map<string, Recipe>([
    [pigGloves.id, pigGloves],
    [wranglerVest.id, wranglerVest],
    [gatorHat.id, gatorHat],
  ]);

  it("consumes delivered non-legendary hide when crafting one of two recipes, leaving the second missing", () => {
    const adjustments = calculateCraftMaterialConsumption(
      [pigGloves.id],
      recipesById,
      materialsById,
      {
        "perfect-pig-hide": {
          inInventory: 0,
          deliveredByVendor: { trapper: 1 },
        },
      }
    );

    assert.deepEqual(adjustments, [
      { materialId: "perfect-pig-hide", vendor: "trapper", delta: -1 },
    ]);

    const progressAfterCraft: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [pigGloves.id],
      materials: {},
    };

    const needs = calculateHuntingList(
      [pigGloves, wranglerVest],
      progressAfterCraft,
      materialsById
    );
    assert.equal(needs.length, 1);
    assert.equal(needs[0].materialId, "perfect-pig-hide");
    assert.equal(needs[0].totalRequired, 1);
    assert.equal(needs[0].totalDelivered, 0);
    assert.equal(needs[0].remainingToDeliver, 1);
    assert.equal(needs[0].remainingToHunt, 1);
    assert.equal(needs[0].status, "missing");

    const vestProgress = getRecipeProgress(wranglerVest, progressAfterCraft);
    assert.equal(vestProgress.satisfiedIngredientsCount, 0);
    assert.equal(vestProgress.readyToCraft, false);
  });

  it("clamps batch consumption to available stock and inverts cleanly for undo", () => {
    const adjustments = calculateCraftMaterialConsumption(
      [pigGloves.id, wranglerVest.id],
      recipesById,
      materialsById,
      {
        "perfect-pig-hide": {
          inInventory: 0,
          deliveredByVendor: { trapper: 1 },
        },
      }
    );

    assert.deepEqual(adjustments, [
      { materialId: "perfect-pig-hide", vendor: "trapper", delta: -1 },
    ]);

    assert.deepEqual(invertDeliveredAdjustments(adjustments), [
      { materialId: "perfect-pig-hide", vendor: "trapper", delta: 1 },
    ]);
  });

  it("returns no adjustments when crafting without prior deliveries (avoids phantom stock on undo)", () => {
    const adjustments = calculateCraftMaterialConsumption(
      [pigGloves.id],
      recipesById,
      materialsById,
      {}
    );

    assert.deepEqual(adjustments, []);
    assert.deepEqual(invertDeliveredAdjustments(adjustments), []);
  });

  it("never consumes legendary materials when crafting legendary recipes", () => {
    const adjustments = calculateCraftMaterialConsumption(
      [gatorHat.id],
      recipesById,
      materialsById,
      {
        "legendary-alligator-skin": {
          inInventory: 0,
          deliveredByVendor: { trapper: 1 },
        },
      }
    );

    assert.deepEqual(adjustments, []);
  });

  it("caps maximum units to 1 only for legendary materials", () => {
    assert.equal(getMaterialMaxUnits({ quality: "legendary" }), 1);
    assert.equal(getMaterialMaxUnits({ quality: "perfect" }), undefined);
    assert.equal(getMaterialMaxUnits({ quality: "any" }), undefined);
    assert.equal(getMaterialMaxUnits(undefined), undefined);
  });

  it("returns only materials with 100% of their recipes crafted in calculateCraftedMaterials", () => {
    // Apenas 1 das 2 receitas de porco fabricada -> não entra em craftedMaterials
    const partial = calculateCraftedMaterials(
      [pigGloves, wranglerVest, gatorHat],
      { completedRecipeIds: [pigGloves.id] },
      materialsById
    );
    assert.deepEqual(partial, []);

    // Ambas receitas de porco + receita lendária fabricadas -> entram com totais corretos
    const fullyCrafted = calculateCraftedMaterials(
      [pigGloves, wranglerVest, gatorHat],
      { completedRecipeIds: [pigGloves.id, wranglerVest.id, gatorHat.id] },
      materialsById
    );
    assert.equal(fullyCrafted.length, 2);

    const craftedPig = fullyCrafted.find(
      (item) => item.materialId === "perfect-pig-hide"
    );
    assert.deepEqual(craftedPig, {
      materialId: "perfect-pig-hide",
      totalUnitsUsed: 2,
      completedRecipeIds: [pigGloves.id, wranglerVest.id],
      vendors: ["trapper"],
    });

    const craftedGator = fullyCrafted.find(
      (item) => item.materialId === "legendary-alligator-skin"
    );
    assert.deepEqual(craftedGator, {
      materialId: "legendary-alligator-skin",
      totalUnitsUsed: 1,
      completedRecipeIds: [gatorHat.id],
      vendors: ["trapper"],
    });
  });

  it("groups recipes by pending and crafted status per vendor in getMaterialRecipesByStatus", () => {
    const partial = getMaterialRecipesByStatus(
      SAMPLE_RECIPES,
      "perfect-buck-pelt",
      ["tonics-satchel"]
    );
    assert.equal(partial.pendingCount, 1);
    assert.equal(partial.craftedCount, 1);
    assert.equal(partial.totalCount, 2);
    assert.equal(partial.craftedByVendor.get("pearson")?.length, 1);
    assert.equal(partial.pendingByVendor.get("trapper")?.length, 1);

    const allCrafted = getMaterialRecipesByStatus(
      SAMPLE_RECIPES,
      "perfect-buck-pelt",
      ["tonics-satchel", "trapper-buck-vest"]
    );
    assert.equal(allCrafted.pendingCount, 0);
    assert.equal(allCrafted.craftedCount, 2);
    assert.equal(allCrafted.totalCount, 2);
    assert.equal(allCrafted.pendingByVendor.size, 0);
    assert.equal(allCrafted.craftedByVendor.size, 2);
  });
});
