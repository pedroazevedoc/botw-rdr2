import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BACKUP_SCHEMA_VERSION,
  buildBackupFilename,
  parseProgressBackup,
  serializeProgressBackup,
} from "../backup.ts";
import type { PersistedProgressState } from "../../types/game.ts";

const SAMPLE_STATE: PersistedProgressState = {
  version: 1,
  completedRecipeIds: ["tonics-satchel", "buck-antler-trinket"],
  materials: {
    "perfect-deer-pelt": {
      inInventory: 2,
      deliveredByVendor: { pearson: 3 },
    },
    "perfect-boar-pelt": {
      inInventory: 0,
      deliveredByVendor: { pearson: 1, trapper: 2 },
    },
  },
};

describe("progress backup serialization and validation", () => {
  it("serializes and parses a valid backup file cleanly", () => {
    const fixedDate = new Date("2026-12-11T12:00:00.000Z");
    assert.equal(
      buildBackupFilename(fixedDate),
      "the-best-of-the-west-backup-2026-12-11.json"
    );

    const payload = serializeProgressBackup(SAMPLE_STATE, fixedDate);
    assert.equal(payload.schemaVersion, BACKUP_SCHEMA_VERSION);
    assert.equal(payload.exportedAt, "2026-12-11T12:00:00.000Z");

    const parsed = parseProgressBackup(JSON.stringify(payload));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;

    assert.deepEqual(parsed.backup.data, SAMPLE_STATE);
    assert.equal(parsed.stats.completedRecipesCount, 2);
    assert.equal(parsed.stats.trackedMaterialsCount, 2);
    assert.equal(parsed.stats.ignoredIdsCount, 0);
  });

  it("rejects malformed JSON and unsupported schema versions", () => {
    const malformed = parseProgressBackup("{not-valid-json");
    assert.equal(malformed.ok, false);
    if (!malformed.ok) assert.equal(malformed.errorCode, "invalid-json");

    const wrongVersion = parseProgressBackup(
      JSON.stringify({
        schemaVersion: 99,
        exportedAt: "2026-12-11T12:00:00.000Z",
        data: SAMPLE_STATE,
      })
    );
    assert.equal(wrongVersion.ok, false);
    if (!wrongVersion.ok) {
      assert.equal(wrongVersion.errorCode, "unsupported-version");
    }
  });

  it("rejects negative counts or invalid vendors in materials", () => {
    const negativeCount = parseProgressBackup(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: "2026-12-11T12:00:00.000Z",
        data: {
          version: 1,
          completedRecipeIds: [],
          materials: {
            "perfect-deer-pelt": {
              inInventory: -1,
              deliveredByVendor: {},
            },
          },
        },
      })
    );
    assert.equal(negativeCount.ok, false);
    if (!negativeCount.ok) {
      assert.equal(negativeCount.errorCode, "invalid-materials");
    }

    const unknownVendor = parseProgressBackup(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: "2026-12-11T12:00:00.000Z",
        data: {
          version: 1,
          completedRecipeIds: [],
          materials: {
            "perfect-deer-pelt": {
              inInventory: 0,
              deliveredByVendor: { dutch: 2 },
            },
          },
        },
      })
    );
    assert.equal(unknownVendor.ok, false);
    if (!unknownVendor.ok) {
      assert.equal(unknownVendor.errorCode, "invalid-materials");
    }
  });

  it("ignores unknown IDs gracefully when valid ID sets are provided", () => {
    const payload = serializeProgressBackup({
      version: 1,
      completedRecipeIds: ["tonics-satchel", "unknown-recipe-id"],
      materials: {
        "perfect-deer-pelt": { inInventory: 1, deliveredByVendor: {} },
        "unknown-material-id": { inInventory: 3, deliveredByVendor: {} },
      },
    });

    const parsed = parseProgressBackup(
      JSON.stringify(payload),
      new Set(["perfect-deer-pelt"]),
      new Set(["tonics-satchel"])
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;

    assert.deepEqual(parsed.backup.data.completedRecipeIds, ["tonics-satchel"]);
    assert.deepEqual(Object.keys(parsed.backup.data.materials), [
      "perfect-deer-pelt",
    ]);
    assert.equal(parsed.stats.ignoredIdsCount, 2);
  });
});
