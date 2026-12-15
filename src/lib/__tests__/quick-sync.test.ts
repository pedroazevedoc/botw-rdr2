import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { calculateHuntingList } from "../hunting-list.ts";
import {
  buildBulkSyncPayload,
  collectRecipesWithPrerequisites,
  collectRecipeWithPrerequisites,
  getLegendaryAnimalGroups,
  getPearsonQuickSyncGroups,
  getSectionBatchState,
  getTrapperQuickSyncGroups,
} from "../quick-sync.ts";
import type { Material, Recipe } from "../../types/game.ts";

const materials = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/materials.json"), "utf8")
) as Material[];
const recipes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/recipes.json"), "utf8")
) as Recipe[];
const recipesById = new Map(recipes.map((r) => [r.id, r]));

describe("quick-sync helpers (prerequisites, section batching, and wizard sync)", () => {
  it("collects Legend of the East Satchel together with all 6 prerequisite satchels", () => {
    const ids = collectRecipeWithPrerequisites(
      "legend-of-the-east-satchel",
      recipesById
    );

    assert.equal(ids.length, 7);
    assert.equal(ids[ids.length - 1], "legend-of-the-east-satchel");
    assert.ok(ids.includes("tonics-satchel"));
    assert.ok(ids.includes("ingredients-satchel"));
    assert.ok(ids.includes("kit-satchel"));
    assert.ok(ids.includes("provisions-satchel"));
    assert.ok(ids.includes("materials-satchel"));
    assert.ok(ids.includes("valuables-satchel"));
  });

  it("deducts all satchel materials from Hunting List when marked crafted in batch without prior deliveries", () => {
    const pearsonSatchels = recipes.filter(
      (r) => r.vendor === "pearson" && r.category === "satchel"
    );

    const before = calculateHuntingList(pearsonSatchels, {
      completedRecipeIds: [],
      materials: {},
    });
    assert.ok(before.length > 0);

    const completedIds = collectRecipesWithPrerequisites(
      ["legend-of-the-east-satchel"],
      recipesById
    );

    const after = calculateHuntingList(pearsonSatchels, {
      completedRecipeIds: completedIds,
      materials: {},
    });
    assert.equal(after.length, 0);
  });

  it("computes section batch state accurately", () => {
    const satchels = recipes.filter((r) => r.category === "satchel");

    const partial = getSectionBatchState(satchels, new Set(["tonics-satchel"]));
    assert.equal(partial.completedCount, 1);
    assert.equal(partial.totalCount, satchels.length);
    assert.equal(partial.allCompleted, false);

    const full = getSectionBatchState(
      satchels,
      new Set(satchels.map((r) => r.id))
    );
    assert.equal(full.completedCount, satchels.length);
    assert.equal(full.allCompleted, true);
  });

  it("derives all legendary animal groups, Pearson groups, and Trapper groups from JSON data", () => {
    const legendaries = getLegendaryAnimalGroups(materials, recipes);
    assert.equal(legendaries.length, 17);

    const bear = legendaries.find(
      (g) => g.trapperPeltId === "legendary-bear-pelt"
    );
    assert.ok(bear);
    assert.equal(bear.fencePartId, "legendary-bear-claw");
    assert.equal(bear.fenceRecipeId, "bear-claw-talisman");

    const pearson = getPearsonQuickSyncGroups(recipes);
    assert.equal(pearson.satchelIds.length, 7);
    assert.equal(pearson.campAreaGroups.length, 6);

    const trapper = getTrapperQuickSyncGroups(recipes);
    assert.equal(trapper.outfitGroups.length, 16);
    assert.equal(trapper.saddleRecipes.length, 7);
  });

  it("builds atomic bulk sync payload for legendary animals with and without Fence trinkets", () => {
    const legendaries = getLegendaryAnimalGroups(materials, recipes);
    const bear = legendaries.find(
      (g) => g.trapperPeltId === "legendary-bear-pelt"
    );
    assert.ok(bear);

    const withFence = buildBulkSyncPayload(
      {
        completedRecipeIds: ["legend-of-the-east-satchel"],
        legendaryAnimalIds: [bear.id],
        markLegendaryFenceRecipes: true,
      },
      legendaries,
      recipesById
    );
    assert.ok(withFence.completedRecipeIdsToAdd.includes("bear-claw-talisman"));
    assert.ok(withFence.completedRecipeIdsToAdd.includes("tonics-satchel"));
    assert.deepEqual(withFence.deliveredUpdates, [
      { materialId: "legendary-bear-pelt", vendor: "trapper", minDelivered: 1 },
    ]);

    const withoutFence = buildBulkSyncPayload(
      {
        completedRecipeIds: [],
        legendaryAnimalIds: [bear.id],
        markLegendaryFenceRecipes: false,
      },
      legendaries,
      recipesById
    );
    assert.equal(withoutFence.completedRecipeIdsToAdd.length, 0);
    assert.deepEqual(withoutFence.deliveredUpdates, [
      { materialId: "legendary-bear-pelt", vendor: "trapper", minDelivered: 1 },
      { materialId: "legendary-bear-claw", vendor: "fence", minDelivered: 1 },
    ]);
  });
});
