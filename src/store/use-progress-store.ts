"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  BulkSyncPayload,
  MaterialId,
  MaterialProgress,
  PersistedProgressState,
  ProgressStore,
  RecipeId,
  VendorId,
} from "@/types/game";

export const PROGRESS_SCHEMA_VERSION = 1;
export const PROGRESS_STORAGE_KEY = "botw-rdr2-progress";

// No Node.js 25/26, acessar o global `localStorage` no SSR emite ExperimentalWarning
// sem lançar exceção. Retornar `undefined` no servidor segue o contrato interno do
// Zustand `createJSONStorage`, mantendo `hasHydrated = false` durante o SSR.
const clientStorage =
  typeof window === "undefined"
    ? undefined
    : createJSONStorage<PersistedProgressState>(() => window.localStorage);

const EMPTY_MATERIAL_PROGRESS: MaterialProgress = {
  inInventory: 0,
  deliveredByVendor: {},
};

const INITIAL_PERSISTED_STATE: PersistedProgressState = {
  version: PROGRESS_SCHEMA_VERSION,
  completedRecipeIds: [],
  materials: {},
};

function sanitizeCount(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function normalizeMaterialProgress(
  progress: MaterialProgress
): MaterialProgress | null {
  const inInventory = sanitizeCount(progress.inInventory);
  const deliveredByVendor: Partial<Record<VendorId, number>> = {};

  for (const [vendor, count] of Object.entries(
    progress.deliveredByVendor
  ) as Array<[VendorId, number | undefined]>) {
    const clean = sanitizeCount(count ?? 0);
    if (clean > 0) {
      deliveredByVendor[vendor] = clean;
    }
  }

  const hasDelivered = Object.keys(deliveredByVendor).length > 0;
  if (inInventory === 0 && !hasDelivered) {
    return null;
  }

  return { inInventory, deliveredByVendor };
}

function updateMaterialRecord(
  materials: Record<MaterialId, MaterialProgress>,
  materialId: MaterialId,
  updater: (current: MaterialProgress) => MaterialProgress
): Record<MaterialId, MaterialProgress> {
  const current = materials[materialId] ?? EMPTY_MATERIAL_PROGRESS;
  const next = normalizeMaterialProgress(updater(current));

  if (!next) {
    if (!(materialId in materials)) return materials;
    const rest = { ...materials };
    delete rest[materialId];
    return rest;
  }

  return {
    ...materials,
    [materialId]: next,
  };
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set) => ({
      ...INITIAL_PERSISTED_STATE,
      hasHydrated: false,

      setHasHydrated: (hydrated: boolean) => set({ hasHydrated: hydrated }),

      toggleRecipeCompleted: (recipeId: RecipeId) =>
        set((state) => {
          const exists = state.completedRecipeIds.includes(recipeId);
          return {
            completedRecipeIds: exists
              ? state.completedRecipeIds.filter((id) => id !== recipeId)
              : [...state.completedRecipeIds, recipeId],
          };
        }),

      setRecipeCompleted: (recipeId: RecipeId, completed: boolean) =>
        set((state) => {
          const exists = state.completedRecipeIds.includes(recipeId);
          if (completed && !exists) {
            return {
              completedRecipeIds: [...state.completedRecipeIds, recipeId],
            };
          }
          if (!completed && exists) {
            return {
              completedRecipeIds: state.completedRecipeIds.filter(
                (id) => id !== recipeId
              ),
            };
          }
          return state;
        }),

      setRecipesCompletedBatch: (recipeIds: RecipeId[], completed: boolean) => {
        if (recipeIds.length === 0) return;

        set((state) => {
          const nextSet = new Set(state.completedRecipeIds);
          let changed = false;

          for (const id of recipeIds) {
            if (completed && !nextSet.has(id)) {
              nextSet.add(id);
              changed = true;
            } else if (!completed && nextSet.has(id)) {
              nextSet.delete(id);
              changed = true;
            }
          }

          if (!changed) return state;
          return { completedRecipeIds: Array.from(nextSet) };
        });
      },

      applyBulkSync: (payload: BulkSyncPayload) => {
        if (
          payload.completedRecipeIdsToAdd.length === 0 &&
          payload.deliveredUpdates.length === 0
        ) {
          return;
        }

        set((state) => {
          const nextCompleted = new Set(state.completedRecipeIds);
          for (const recipeId of payload.completedRecipeIdsToAdd) {
            nextCompleted.add(recipeId);
          }

          let nextMaterials = state.materials;
          for (const update of payload.deliveredUpdates) {
            const minCount = sanitizeCount(update.minDelivered);
            if (minCount === 0) continue;

            nextMaterials = updateMaterialRecord(
              nextMaterials,
              update.materialId,
              (current) => ({
                ...current,
                deliveredByVendor: {
                  ...current.deliveredByVendor,
                  [update.vendor]: Math.max(
                    current.deliveredByVendor[update.vendor] ?? 0,
                    minCount
                  ),
                },
              })
            );
          }

          return {
            completedRecipeIds: Array.from(nextCompleted),
            materials: nextMaterials,
          };
        });
      },

      incrementInInventory: (materialId: MaterialId, amount = 1) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => ({
              ...current,
              inInventory: current.inInventory + delta,
            })
          ),
        }));
      },

      decrementInInventory: (materialId: MaterialId, amount = 1) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => ({
              ...current,
              inInventory: Math.max(0, current.inInventory - delta),
            })
          ),
        }));
      },

      incrementDelivered: (
        materialId: MaterialId,
        vendor: VendorId,
        amount = 1
      ) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => ({
              ...current,
              deliveredByVendor: {
                ...current.deliveredByVendor,
                [vendor]: (current.deliveredByVendor[vendor] ?? 0) + delta,
              },
            })
          ),
        }));
      },

      decrementDelivered: (
        materialId: MaterialId,
        vendor: VendorId,
        amount = 1
      ) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => ({
              ...current,
              deliveredByVendor: {
                ...current.deliveredByVendor,
                [vendor]: Math.max(
                  0,
                  (current.deliveredByVendor[vendor] ?? 0) - delta
                ),
              },
            })
          ),
        }));
      },

      deliverFromInventory: (
        materialId: MaterialId,
        vendor: VendorId,
        amount = 1
      ) => {
        const requested = sanitizeCount(amount);
        if (requested === 0) return;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => {
              const transferable = Math.min(requested, current.inInventory);
              if (transferable === 0) return current;

              return {
                inInventory: current.inInventory - transferable,
                deliveredByVendor: {
                  ...current.deliveredByVendor,
                  [vendor]:
                    (current.deliveredByVendor[vendor] ?? 0) + transferable,
                },
              };
            }
          ),
        }));
      },

      setMaterialProgress: (
        materialId: MaterialId,
        progress: MaterialProgress
      ) =>
        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            () => progress
          ),
        })),

      importProgress: (data: PersistedProgressState) =>
        set(() => {
          const normalizedMaterials: Record<MaterialId, MaterialProgress> = {};
          for (const [id, entry] of Object.entries(data.materials)) {
            const clean = normalizeMaterialProgress(entry);
            if (clean) {
              normalizedMaterials[id] = clean;
            }
          }

          return {
            version: data.version,
            completedRecipeIds: Array.from(new Set(data.completedRecipeIds)),
            materials: normalizedMaterials,
          };
        }),

      resetProgress: () =>
        set({
          ...INITIAL_PERSISTED_STATE,
        }),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      storage: clientStorage,
      partialize: (state): PersistedProgressState => ({
        version: state.version,
        completedRecipeIds: state.completedRecipeIds,
        materials: state.materials,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
