import type {
  MaterialId,
  MaterialProgress,
  PersistedProgressState,
  ProgressBackupFile,
  RecipeId,
  VendorId,
} from "../types/game.ts";

export const BACKUP_SCHEMA_VERSION = 1;

const VALID_VENDORS: ReadonlySet<string> = new Set<VendorId>([
  "pearson",
  "trapper",
  "fence",
]);

export type BackupErrorCode =
  | "invalid-json"
  | "invalid-structure"
  | "unsupported-version"
  | "invalid-recipes"
  | "invalid-materials";

export interface BackupParseStats {
  completedRecipesCount: number;
  trackedMaterialsCount: number;
  ignoredIdsCount: number;
}

export type BackupParseResult =
  | {
      ok: true;
      backup: ProgressBackupFile;
      stats: BackupParseStats;
    }
  | {
      ok: false;
      errorCode: BackupErrorCode;
    };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

export function serializeProgressBackup(
  state: PersistedProgressState,
  now: Date = new Date()
): ProgressBackupFile {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data: {
      version: state.version,
      completedRecipeIds: Array.from(new Set(state.completedRecipeIds)),
      materials: state.materials,
    },
  };
}

export function buildBackupFilename(now: Date = new Date()): string {
  const datePart = now.toISOString().slice(0, 10);
  return `the-best-of-the-west-backup-${datePart}.json`;
}

/**
 * Valida rigorosamente um arquivo JSON de backup de progresso.
 * Rejeita arquivos corrompidos ou incompatíveis sem afetar o estado atual.
 */
export function parseProgressBackup(
  rawText: string,
  validMaterialIds?: ReadonlySet<MaterialId>,
  validRecipeIds?: ReadonlySet<RecipeId>
): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, errorCode: "invalid-json" };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, errorCode: "invalid-structure" };
  }

  const { schemaVersion, exportedAt, data } = parsed;

  if (typeof schemaVersion !== "number" || !Number.isInteger(schemaVersion)) {
    return { ok: false, errorCode: "invalid-structure" };
  }

  if (schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, errorCode: "unsupported-version" };
  }

  if (typeof exportedAt !== "string" || exportedAt.trim().length === 0) {
    return { ok: false, errorCode: "invalid-structure" };
  }

  if (!isPlainRecord(data)) {
    return { ok: false, errorCode: "invalid-structure" };
  }

  if (!isNonNegativeInteger(data.version)) {
    return { ok: false, errorCode: "invalid-structure" };
  }

  if (!Array.isArray(data.completedRecipeIds)) {
    return { ok: false, errorCode: "invalid-recipes" };
  }

  let ignoredIdsCount = 0;
  const completedSet = new Set<RecipeId>();

  for (const item of data.completedRecipeIds) {
    if (typeof item !== "string" || item.trim().length === 0) {
      return { ok: false, errorCode: "invalid-recipes" };
    }
    if (validRecipeIds && !validRecipeIds.has(item)) {
      ignoredIdsCount += 1;
      continue;
    }
    completedSet.add(item);
  }

  if (!isPlainRecord(data.materials)) {
    return { ok: false, errorCode: "invalid-materials" };
  }

  const normalizedMaterials: Record<MaterialId, MaterialProgress> = {};

  for (const [materialId, rawEntry] of Object.entries(data.materials)) {
    if (!isPlainRecord(rawEntry)) {
      return { ok: false, errorCode: "invalid-materials" };
    }

    if (!isNonNegativeInteger(rawEntry.inInventory)) {
      return { ok: false, errorCode: "invalid-materials" };
    }

    if (!isPlainRecord(rawEntry.deliveredByVendor)) {
      return { ok: false, errorCode: "invalid-materials" };
    }

    const deliveredByVendor: Partial<Record<VendorId, number>> = {};

    for (const [vendorKey, rawCount] of Object.entries(
      rawEntry.deliveredByVendor
    )) {
      if (!VALID_VENDORS.has(vendorKey)) {
        return { ok: false, errorCode: "invalid-materials" };
      }
      if (!isNonNegativeInteger(rawCount)) {
        return { ok: false, errorCode: "invalid-materials" };
      }
      if (rawCount > 0) {
        deliveredByVendor[vendorKey as VendorId] = rawCount;
      }
    }

    if (validMaterialIds && !validMaterialIds.has(materialId)) {
      ignoredIdsCount += 1;
      continue;
    }

    if (
      rawEntry.inInventory > 0 ||
      Object.keys(deliveredByVendor).length > 0
    ) {
      normalizedMaterials[materialId] = {
        inInventory: rawEntry.inInventory,
        deliveredByVendor,
      };
    }
  }

  const normalizedState: PersistedProgressState = {
    version: data.version,
    completedRecipeIds: Array.from(completedSet),
    materials: normalizedMaterials,
  };

  return {
    ok: true,
    backup: {
      schemaVersion,
      exportedAt,
      data: normalizedState,
    },
    stats: {
      completedRecipesCount: normalizedState.completedRecipeIds.length,
      trackedMaterialsCount: Object.keys(normalizedState.materials).length,
      ignoredIdsCount,
    },
  };
}
