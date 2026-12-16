"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  BulkSyncPayload,
  DeliveredStockAdjustment,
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

function applyDeliveredAdjustments(
  materials: Record<MaterialId, MaterialProgress>,
  adjustments?: readonly DeliveredStockAdjustment[]
): Record<MaterialId, MaterialProgress> {
  if (!adjustments || adjustments.length === 0) return materials;

  let nextMaterials = materials;
  for (const adjustment of adjustments) {
    if (!Number.isFinite(adjustment.delta)) continue;
    const delta = Math.trunc(adjustment.delta);
    if (delta === 0) continue;

    nextMaterials = updateMaterialRecord(
      nextMaterials,
      adjustment.materialId,
      (current) => ({
        ...current,
        deliveredByVendor: {
          ...current.deliveredByVendor,
          [adjustment.vendor]: Math.max(
            0,
            (current.deliveredByVendor[adjustment.vendor] ?? 0) + delta
          ),
        },
      })
    );
  }

  return nextMaterials;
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

      setRecipesCompletedBatch: (
        recipeIds: RecipeId[],
        completed: boolean,
        deliveredAdjustments?: DeliveredStockAdjustment[]
      ) => {
        const hasAdjustments = Boolean(
          deliveredAdjustments && deliveredAdjustments.length > 0
        );
        if (recipeIds.length === 0 && !hasAdjustments) return;

        set((state) => {
          const nextSet = new Set(state.completedRecipeIds);
          let recipesChanged = false;

          for (const id of recipeIds) {
            if (completed && !nextSet.has(id)) {
              nextSet.add(id);
              recipesChanged = true;
            } else if (!completed && nextSet.has(id)) {
              nextSet.delete(id);
              recipesChanged = true;
            }
          }

          const nextMaterials = applyDeliveredAdjustments(
            state.materials,
            deliveredAdjustments
          );
          const materialsChanged = nextMaterials !== state.materials;

          if (!recipesChanged && !materialsChanged) return state;

          return {
            completedRecipeIds: recipesChanged
              ? Array.from(nextSet)
              : state.completedRecipeIds,
            materials: nextMaterials,
          };
        });
      },

      applyBulkSync: (payload: BulkSyncPayload) => {
        const hasAdjustments = Boolean(
          payload.deliveredAdjustments &&
            payload.deliveredAdjustments.length > 0
        );
        if (
          payload.completedRecipeIdsToAdd.length === 0 &&
          payload.deliveredUpdates.length === 0 &&
          !hasAdjustments
        ) {
          return;
        }

        set((state) => {
          const nextCompleted = new Set(state.completedRecipeIds);
          for (const recipeId of payload.completedRecipeIdsToAdd) {
            nextCompleted.add(recipeId);
          }

          let nextMaterials = applyDeliveredAdjustments(
            state.materials,
            payload.deliveredAdjustments
          );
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

      incrementInInventory: (
        materialId: MaterialId,
        amount = 1,
        max?: number
      ) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;
        const cap = max !== undefined ? sanitizeCount(max) : undefined;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => {
              const nextValue = current.inInventory + delta;
              return {
                ...current,
                inInventory:
                  cap !== undefined ? Math.min(cap, nextValue) : nextValue,
              };
            }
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
        amount = 1,
        max?: number
      ) => {
        const delta = sanitizeCount(amount);
        if (delta === 0) return;
        const cap = max !== undefined ? sanitizeCount(max) : undefined;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => {
              const nextValue = (current.deliveredByVendor[vendor] ?? 0) + delta;
              return {
                ...current,
                deliveredByVendor: {
                  ...current.deliveredByVendor,
                  [vendor]:
                    cap !== undefined ? Math.min(cap, nextValue) : nextValue,
                },
              };
            }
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
        amount = 1,
        maxDelivered?: number
      ) => {
        const requested = sanitizeCount(amount);
        if (requested === 0) return;
        const cap =
          maxDelivered !== undefined ? sanitizeCount(maxDelivered) : undefined;

        set((state) => ({
          materials: updateMaterialRecord(
            state.materials,
            materialId,
            (current) => {
              const currentDelivered = current.deliveredByVendor[vendor] ?? 0;
              const maxTransferable =
                cap !== undefined
                  ? Math.max(0, cap - currentDelivered)
                  : requested;
              const transferable = Math.min(
                requested,
                current.inInventory,
                maxTransferable
              );
              if (transferable === 0) return current;

              return {
                inInventory: current.inInventory - transferable,
                deliveredByVendor: {
                  ...current.deliveredByVendor,
                  [vendor]: currentDelivered + transferable,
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
