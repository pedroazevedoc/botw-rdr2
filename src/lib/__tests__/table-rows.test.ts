import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCatalogTableRows, buildHuntingTableRows } from "../table-rows.ts";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
  Material,
  PersistedProgressState,
  Recipe,
} from "../../types/game.ts";

const MATERIALS: readonly Material[] = [
  {
    id: "perfect-buck-pelt",
    name: { pt: "Pele Perfeita de Gamo", en: "Perfect Buck Pelt" },
    quality: "perfect",
    deliveryType: "pelt",
    region: { pt: "Big Valley", en: "Big Valley" },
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

describe("buildHuntingTableRows", () => {
  it("combines pending needs and crafted summaries with accurate status ranks and vendor lists", () => {
    const needs: ConsolidatedMaterialNeed[] = [
      {
        materialId: "perfect-buck-pelt",
        totalRequired: 4,
        inInventory: 1,
        totalDelivered: 1,
        remainingToDeliver: 3,
        remainingToHunt: 2,
        status: "missing",
        pendingRecipeIds: ["r1", "r2"],
        byVendor: {
          pearson: { required: 1, delivered: 1, remaining: 0 },
          trapper: { required: 3, delivered: 0, remaining: 3 },
        },
      },
    ];

    const crafted: CraftedMaterialSummary[] = [
      {
        materialId: "perfect-pig-hide",
        totalUnitsUsed: 2,
        completedRecipeIds: ["pigskin-rifleman-gloves", "rugged-wrangler-vest"],
        vendors: ["trapper"],
      },
    ];

    const rows = buildHuntingTableRows(needs, crafted, MATERIALS_BY_ID, "pt");
    assert.equal(rows.length, 2);

    assert.equal(rows[0].name, "Pele Perfeita de Gamo");
    assert.equal(rows[0].status, "missing");
    assert.equal(rows[0].statusRank, 0);
    assert.deepEqual(rows[0].vendors, ["pearson", "trapper"]);
    assert.equal(rows[0].isCrafted, false);

    assert.equal(rows[1].name, "Pele Perfeita de Porco");
    assert.equal(rows[1].status, "crafted");
    assert.equal(rows[1].statusRank, 3);
    assert.equal(rows[1].remainingToHunt, 0);
    assert.equal(rows[1].totalDelivered, 2);
    assert.equal(rows[1].totalRequired, 2);
    assert.equal(rows[1].isCrafted, true);
  });
});

describe("buildCatalogTableRows", () => {
  const recipes: Recipe[] = [
    {
      id: "gloves",
      name: { pt: "Luvas", en: "Gloves" },
      vendor: "trapper",
      category: "gloves",
      outfitSet: { pt: "O Domador", en: "The Bronco Buster" },
      price: 8,
      ingredients: [{ materialId: "perfect-pig-hide", quantity: 1 }],
    },
    {
      id: "vest",
      name: { pt: "Colete", en: "Vest" },
      vendor: "trapper",
      category: "vest",
      price: 23,
      ingredients: [
        { materialId: "perfect-pig-hide", quantity: 1 },
        { materialId: "perfect-buck-pelt", quantity: 1 },
      ],
    },
  ];

  it("computes ready, pending, and completed status ranks and progress ratios", () => {
    const progress: PersistedProgressState = {
      version: 1,
      completedRecipeIds: [],
      materials: {
        "perfect-pig-hide": {
          inInventory: 0,
          deliveredByVendor: { trapper: 1 },
        },
      },
    };

    const rows = buildCatalogTableRows(
      recipes,
      progress,
      "pt",
      (cat) => `cat:${cat}`
    );

    assert.equal(rows[0].status, "ready");
    assert.equal(rows[0].statusRank, 0);
    assert.equal(rows[0].progressRatio, 1);
    assert.equal(rows[0].outfitSetLabel, "O Domador");
    assert.equal(rows[0].categoryLabel, "cat:gloves");

    assert.equal(rows[1].status, "pending");
    assert.equal(rows[1].statusRank, 1);
    assert.equal(rows[1].progressRatio, 0.5);
    assert.equal(rows[1].outfitSetLabel, "");
  });
});
