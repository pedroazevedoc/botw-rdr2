"use client";

import { useCallback, useSyncExternalStore } from "react";

export type ViewMode = "grid" | "table";

const VIEW_MODE_EVENT = "botw-view-mode-change";

function parseViewMode(raw: string | null): ViewMode {
  return raw === "table" ? "table" : "grid";
}

function getServerSnapshot(): ViewMode {
  return "grid";
}

/**
 * Gerencia a preferência de visualização (`grid` | `table`) persistida em chave
 * isolada no `localStorage`, com hidratação SSR segura via `useSyncExternalStore`.
 */
export function useViewMode(
  storageKey: string
): readonly [ViewMode, (next: ViewMode) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === storageKey) {
          onStoreChange();
        }
      };

      const handleCustom = (event: Event) => {
        const detail = (event as CustomEvent<{ key?: string }>).detail;
        if (!detail?.key || detail.key === storageKey) {
          onStoreChange();
        }
      };

      window.addEventListener("storage", handleStorage);
      window.addEventListener(VIEW_MODE_EVENT, handleCustom);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(VIEW_MODE_EVENT, handleCustom);
      };
    },
    [storageKey]
  );

  const getSnapshot = useCallback((): ViewMode => {
    try {
      return parseViewMode(window.localStorage.getItem(storageKey));
    } catch {
      return "grid";
    }
  }, [storageKey]);

  const viewMode = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const setViewMode = useCallback(
    (next: ViewMode) => {
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Ignora falhas de quota/modo privado
      }
      window.dispatchEvent(
        new CustomEvent(VIEW_MODE_EVENT, { detail: { key: storageKey } })
      );
    },
    [storageKey]
  );

  return [viewMode, setViewMode] as const;
}
