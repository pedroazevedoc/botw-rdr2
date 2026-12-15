import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { calculateHuntingList } from "../hunting-list.ts";
import {
  collectRecipesWithPrerequisites,
  collectRecipeWithPrerequisites,
  getSectionBatchState,
} from "../quick-sync.ts";
import type { Recipe } from "../../types/game.ts";

const recipes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/recipes.json"), "utf8")
) as Recipe[];
const recipesById = new Map(recipes.map((r) => [r.id, r]));

describe("quick-sync helpers (prerequisites and section batching)", () => {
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
});
