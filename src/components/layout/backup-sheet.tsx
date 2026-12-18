"use client";

import * as React from "react";
import { Database, Download, RotateCcw, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  buildBackupFilename,
  parseProgressBackup,
  serializeProgressBackup,
  type BackupParseStats,
} from "@/lib/backup";
import { MATERIALS, RECIPES } from "@/lib/game-data";
import { useProgressStore } from "@/store/use-progress-store";
import type { PersistedProgressState } from "@/types/game";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";

const VALID_MATERIAL_IDS = new Set(MATERIALS.map((m) => m.id));
const VALID_RECIPE_IDS = new Set(RECIPES.map((r) => r.id));

interface PendingImport {
  data: PersistedProgressState;
  stats: BackupParseStats;
}

interface BackupSheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}

export function BackupSheet({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: BackupSheetProps = {}) {
  const t = useTranslations("backup");
  const tToast = useTranslations("toast");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = controlledOnOpenChange ?? setUncontrolledOpen;
  const [pendingImport, setPendingImport] =
    React.useState<PendingImport | null>(null);
  const [confirmingReset, setConfirmingReset] = React.useState(false);

  const version = useProgressStore((state) => state.version);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materials = useProgressStore((state) => state.materials);
  const importProgress = useProgressStore((state) => state.importProgress);
  const resetProgress = useProgressStore((state) => state.resetProgress);

  const trackedMaterialsCount = Object.keys(materials).length;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setPendingImport(null);
      setConfirmingReset(false);
    }
  };

  const handleExport = () => {
    const payload = serializeProgressBackup({
      version,
      completedRecipeIds,
      materials,
    });

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = buildBackupFilename();
    anchor.click();
    URL.revokeObjectURL(url);

    setPendingImport(null);
    toast.add({
      type: "success",
      title: t("exportSuccess"),
      description: t("currentStats", {
        recipes: completedRecipeIds.length,
        materials: trackedMaterialsCount,
      }),
    });
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const text = await file.text();
    const parsed = parseProgressBackup(
      text,
      VALID_MATERIAL_IDS,
      VALID_RECIPE_IDS
    );

    if (!parsed.ok) {
      setPendingImport(null);
      toast.add({
        type: "error",
        title: t(`errors.${parsed.errorCode}`),
      });
      return;
    }

    setPendingImport({
      data: parsed.backup.data,
      stats: parsed.stats,
    });
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const { data, stats } = pendingImport;
    importProgress(data);
    setPendingImport(null);
    setOpen(false);

    toast.add({
      type: "success",
      title: t("importSuccess"),
      description: t("previewStats", {
        recipes: stats.completedRecipesCount,
        materials: stats.trackedMaterialsCount,
      }),
    });
  };

  const handleConfirmReset = () => {
    const snapshot: PersistedProgressState = {
      version,
      completedRecipeIds: [...completedRecipeIds],
      materials: structuredClone(materials),
    };

    resetProgress();
    setConfirmingReset(false);
    setPendingImport(null);
    setOpen(false);

    const id = toast.add({
      type: "info",
      title: t("resetSuccess"),
      actionProps: {
        children: tToast("undo"),
        onClick: () => {
          importProgress(snapshot);
          toast.close(id);
        },
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      {!hideTrigger && (
        <SheetTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("openButtonAria")}
              title={t("sheetTitle")}
            />
          }
        >
          <Database aria-hidden="true" />
        </SheetTrigger>
      )}

      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-sm"
      >
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="text-lg">
            {t("sheetTitle")}
          </SheetTitle>
          <SheetDescription>{t("sheetDescription")}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 p-4">
          <div className="rounded-md border border-border bg-muted/50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("currentSummaryTitle")}
            </p>
            <p className="mt-1 text-sm font-medium text-foreground tabular-nums">
              {t("currentStats", {
                recipes: completedRecipeIds.length,
                materials: trackedMaterialsCount,
              })}
            </p>
          </div>

          {/* Export Section */}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t("exportTitle")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("exportDescription")}
            </p>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleExport}
            >
              <Download data-icon="inline-start" aria-hidden="true" />
              <span>{t("exportButton")}</span>
            </Button>
          </section>

          <Separator />

          {/* Import Section */}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t("importTitle")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("importDescription")}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload data-icon="inline-start" aria-hidden="true" />
              <span>{t("selectFileButton")}</span>
            </Button>

            {/* Preview Section */}
            {pendingImport && (
              <div className="mt-1 flex flex-col gap-2.5 rounded-md border border-border bg-card p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {t("previewTitle")}
                </p>
                <p className="text-sm text-foreground tabular-nums">
                  {t("previewStats", {
                    recipes: pendingImport.stats.completedRecipesCount,
                    materials: pendingImport.stats.trackedMaterialsCount,
                  })}
                </p>
                {pendingImport.stats.ignoredIdsCount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {t("previewIgnored", {
                      count: pendingImport.stats.ignoredIdsCount,
                    })}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    className="flex-1"
                    onClick={handleConfirmImport}
                  >
                    {t("confirmImport")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setPendingImport(null)}
                  >
                    {t("cancel")}
                  </Button>
                </div>
              </div>
            )}
          </section>

          <Separator />

          {/* Reset Section */}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t("resetTitle")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("resetDescription")}
            </p>

            {confirmingReset ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="flex-1"
                  onClick={handleConfirmReset}
                >
                  {t("resetConfirm")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmingReset(false)}
                >
                  {t("cancel")}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  completedRecipeIds.length === 0 && trackedMaterialsCount === 0
                }
                onClick={() => setConfirmingReset(true)}
              >
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                <span>{t("resetButton")}</span>
              </Button>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
