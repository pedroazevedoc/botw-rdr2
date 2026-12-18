import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  sortCatalogRecipes,
  sortCraftedMaterials,
  sortHuntingList,
} from "../sorting.ts";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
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
    id: "perfect-beaver-pelt",
    name: { pt: "Pele Perfeita de Castor", en: "Perfect Beaver Pelt" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "Owanjila", en: "Owanjila" },
  },
  {
    id: "perfect-eagle-feather",
    name: { pt: "Pena de Águia", en: "Eagle Feather" },
    quality: "any",
    deliveryType: "part",
    region: { pt: "Grizzlies", en: "Grizzlies" },
  },
  {
    id: "perfect-pig-hide",
    name: { pt: "Pele Perfeita de Porco", en: "Perfect Pig Hide" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "Flatneck Station", en: "Flatneck Station" },
  },
];

const MATERIALS_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

const SAMPLE_NEEDS: ConsolidatedMaterialNeed[] = [
  {
    materialId: "perfect-deer-pelt",
    totalRequired: 5,
    inInventory: 1,
    totalDelivered: 2,
    remainingToDeliver: 3,
    remainingToHunt: 2,
    status: "missing",
    pendingRecipeIds: ["r1", "r2"],
    byVendor: { pearson: { required: 5, delivered: 2, remaining: 3 } },
  },
  {
    materialId: "perfect-beaver-pelt",
    totalRequired: 2,
    inInventory: 0,
    totalDelivered: 2,
    remainingToDeliver: 0,
    remainingToHunt: 0,
    status: "delivered",
    pendingRecipeIds: ["r3"],
    byVendor: { trapper: { required: 2, delivered: 2, remaining: 0 } },
  },
  {
    materialId: "perfect-eagle-feather",
    totalRequired: 4,
    inInventory: 3,
    totalDelivered: 0,
    remainingToDeliver: 4,
    remainingToHunt: 1,
    status: "missing",
    pendingRecipeIds: ["r4"],
    byVendor: { trapper: { required: 4, delivered: 0, remaining: 4 } },
  },
  {
    materialId: "perfect-pig-hide",
    totalRequired: 3,
    inInventory: 0,
    totalDelivered: 0,
    remainingToDeliver: 3,
    remainingToHunt: 3,
    status: "missing",
    pendingRecipeIds: ["r5"],
    byVendor: { trapper: { required: 3, delivered: 0, remaining: 3 } },
  },
];

describe("sortHuntingList", () => {
  it("sorts by total required descending and ascending", () => {
    const desc = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "total-desc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(desc, [
      "perfect-deer-pelt",
      "perfect-eagle-feather",
      "perfect-pig-hide",
      "perfect-beaver-pelt",
    ]);

    const asc = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "total-asc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(asc, [
      "perfect-beaver-pelt",
      "perfect-pig-hide",
      "perfect-eagle-feather",
      "perfect-deer-pelt",
    ]);
  });

  it("sorts by missing units descending and ascending (placing 0-missing items last in asc)", () => {
    const desc = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "missing-desc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(desc, [
      "perfect-pig-hide",
      "perfect-deer-pelt",
      "perfect-eagle-feather",
      "perfect-beaver-pelt",
    ]);

    const asc = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "missing-asc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(asc, [
      "perfect-eagle-feather", // 1
      "perfect-deer-pelt", // 2
      "perfect-pig-hide", // 3
      "perfect-beaver-pelt", // 0 (already satisfied -> last)
    ]);
  });

  it("sorts by horse inventory descending and delivered descending", () => {
    const byHorse = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "in-inventory-desc",
      "pt"
    ).map((n) => n.materialId);
    assert.equal(byHorse[0], "perfect-eagle-feather");
    assert.equal(byHorse[1], "perfect-deer-pelt");

    const byDelivered = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "delivered-desc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(byDelivered.slice(0, 2), [
      "perfect-beaver-pelt",
      "perfect-deer-pelt",
    ]);
  });

  it("sorts alphabetically respecting the active locale (pt vs en)", () => {
    const ptOrder = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "name-asc",
      "pt"
    ).map((n) => n.materialId);
    assert.deepEqual(ptOrder, [
      "perfect-beaver-pelt", // Pele Perfeita de Castor
      "perfect-deer-pelt", // Pele Perfeita de Cervo
      "perfect-pig-hide", // Pele Perfeita de Porco
      "perfect-eagle-feather", // Pena de Águia
    ]);

    const enOrder = sortHuntingList(
      SAMPLE_NEEDS,
      MATERIALS_BY_ID,
      "name-asc",
      "en"
    ).map((n) => n.materialId);
    assert.deepEqual(enOrder, [
      "perfect-eagle-feather", // Eagle Feather
      "perfect-beaver-pelt", // Perfect Beaver Pelt
      "perfect-deer-pelt", // Perfect Deer Pelt
      "perfect-pig-hide", // Perfect Pig Hide
    ]);
  });
});

describe("sortCatalogRecipes", () => {
  const recipes: Recipe[] = [
    {
      id: "zeta-vest",
      name: { pt: "Colete Zeta", en: "Zeta Vest" },
      vendor: "trapper",
      category: "vest",
      price: 35,
      ingredients: [
        { materialId: "perfect-deer-pelt", quantity: 1 },
        { materialId: "perfect-pig-hide", quantity: 1 },
      ],
    },
    {
      id: "alpha-gloves",
      name: { pt: "Luvas Alfa", en: "Alpha Gloves" },
      vendor: "trapper",
      category: "gloves",
      price: 12,
      ingredients: [{ materialId: "perfect-pig-hide", quantity: 1 }],
    },
    {
      id: "beta-hat",
      name: { pt: "Chapéu Beta", en: "Beta Hat" },
      vendor: "trapper",
      category: "hat",
      price: 22,
      ingredients: [{ materialId: "perfect-beaver-pelt", quantity: 1 }],
    },
  ];

  const progress: PersistedProgressState = {
    version: 1,
    completedRecipeIds: ["beta-hat"],
    materials: {
      "perfect-pig-hide": { inInventory: 0, deliveredByVendor: { trapper: 1 } },
    },
  };

  it("keeps original order for default and sorts ready -> partial -> completed for ready-first", () => {
    const defaultIds = sortCatalogRecipes(recipes, progress, "default", "pt").map(
      (r) => r.id
    );
    assert.deepEqual(defaultIds, ["zeta-vest", "alpha-gloves", "beta-hat"]);

    const readyIds = sortCatalogRecipes(
      recipes,
      progress,
      "ready-first",
      "pt"
    ).map((r) => r.id);
    assert.deepEqual(readyIds, ["alpha-gloves", "zeta-vest", "beta-hat"]);
  });

  it("sorts by name and price ascending/descending", () => {
    const byNameEn = sortCatalogRecipes(
      recipes,
      progress,
      "name-asc",
      "en"
    ).map((r) => r.id);
    assert.deepEqual(byNameEn, ["alpha-gloves", "beta-hat", "zeta-vest"]);

    const byPriceAsc = sortCatalogRecipes(
      recipes,
      progress,
      "price-asc",
      "pt"
    ).map((r) => r.id);
    assert.deepEqual(byPriceAsc, ["alpha-gloves", "beta-hat", "zeta-vest"]);

    const byPriceDesc = sortCatalogRecipes(
      recipes,
      progress,
      "price-desc",
      "pt"
    ).map((r) => r.id);
    assert.deepEqual(byPriceDesc, ["zeta-vest", "beta-hat", "alpha-gloves"]);
  });
});

describe("sortCraftedMaterials", () => {
  const crafted: CraftedMaterialSummary[] = [
    {
      materialId: "perfect-pig-hide",
      totalUnitsUsed: 2,
      completedRecipeIds: ["r1", "r2"],
      vendors: ["trapper"],
    },
    {
      materialId: "perfect-deer-pelt",
      totalUnitsUsed: 5,
      completedRecipeIds: ["r3", "r4"],
      vendors: ["pearson"],
    },
    {
      materialId: "perfect-beaver-pelt",
      totalUnitsUsed: 1,
      completedRecipeIds: ["r5"],
      vendors: ["trapper"],
    },
  ];

  it("sorts crafted materials by total units or alphabetically", () => {
    assert.deepEqual(
      sortCraftedMaterials(crafted, MATERIALS_BY_ID, "total-desc", "pt").map(
        (c) => c.materialId
      ),
      ["perfect-deer-pelt", "perfect-pig-hide", "perfect-beaver-pelt"]
    );

    assert.deepEqual(
      sortCraftedMaterials(crafted, MATERIALS_BY_ID, "total-asc", "pt").map(
        (c) => c.materialId
      ),
      ["perfect-beaver-pelt", "perfect-pig-hide", "perfect-deer-pelt"]
    );

    assert.deepEqual(
      sortCraftedMaterials(crafted, MATERIALS_BY_ID, "name-asc", "pt").map(
        (c) => c.materialId
      ),
      ["perfect-beaver-pelt", "perfect-deer-pelt", "perfect-pig-hide"]
    );
  });
});
