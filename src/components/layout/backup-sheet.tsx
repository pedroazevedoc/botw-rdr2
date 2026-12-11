"use client";

import * as React from "react";
import {
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  buildBackupFilename,
  parseProgressBackup,
  serializeProgressBackup,
  type BackupErrorCode,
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

const VALID_MATERIAL_IDS = new Set(MATERIALS.map((m) => m.id));
const VALID_RECIPE_IDS = new Set(RECIPES.map((r) => r.id));

interface PendingImport {
  data: PersistedProgressState;
  stats: BackupParseStats;
}

export function BackupSheet() {
  const t = useTranslations("backup");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [open, setOpen] = React.useState(false);
  const [pendingImport, setPendingImport] =
    React.useState<PendingImport | null>(null);
  const [errorCode, setErrorCode] = React.useState<BackupErrorCode | null>(
    null
  );
  const [feedbackKey, setFeedbackKey] = React.useState<
    "exportSuccess" | "importSuccess" | "resetSuccess" | null
  >(null);
  const [confirmingReset, setConfirmingReset] = React.useState(false);

  const version = useProgressStore((state) => state.version);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materials = useProgressStore((state) => state.materials);
  const importProgress = useProgressStore((state) => state.importProgress);
  const resetProgress = useProgressStore((state) => state.resetProgress);

  const trackedMaterialsCount = Object.keys(materials).length;

  const clearTransientFeedback = () => {
    setErrorCode(null);
    setFeedbackKey(null);
    setPendingImport(null);
    setConfirmingReset(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      clearTransientFeedback();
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

    setErrorCode(null);
    setPendingImport(null);
    setFeedbackKey("exportSuccess");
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
      setFeedbackKey(null);
      setErrorCode(parsed.errorCode);
      return;
    }

    setErrorCode(null);
    setFeedbackKey(null);
    setPendingImport({
      data: parsed.backup.data,
      stats: parsed.stats,
    });
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    importProgress(pendingImport.data);
    setPendingImport(null);
    setErrorCode(null);
    setFeedbackKey("importSuccess");
  };

  const handleConfirmReset = () => {
    resetProgress();
    setConfirmingReset(false);
    setPendingImport(null);
    setErrorCode(null);
    setFeedbackKey("resetSuccess");
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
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

      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-sm"
      >
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="font-serif text-lg">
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

          {feedbackKey && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-md border border-status-delivered/40 bg-status-delivered/10 px-3 py-2 text-xs text-status-delivered"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{t(feedbackKey)}</span>
            </div>
          )}

          {errorCode && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              <span>{t(`errors.${errorCode}`)}</span>
            </div>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="font-serif text-sm font-semibold text-foreground">
              {t("exportTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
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

          <section className="flex flex-col gap-2">
            <h3 className="font-serif text-sm font-semibold text-foreground">
              {t("importTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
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

            {pendingImport && (
              <div className="mt-1 flex flex-col gap-2.5 rounded-md border border-border bg-card p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {t("previewTitle")}
                </p>
                <p className="text-xs text-foreground tabular-nums">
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

          <section className="flex flex-col gap-2">
            <h3 className="font-serif text-sm font-semibold text-foreground">
              {t("resetTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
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
