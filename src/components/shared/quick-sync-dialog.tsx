"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, CheckCheck, ListChecks } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  MATERIALS,
  MATERIALS_BY_ID,
  RECIPES,
  RECIPES_BY_ID,
} from "@/lib/game-data";
import { calculateCraftMaterialConsumption } from "@/lib/hunting-list";
import {
  buildBulkSyncPayload,
  getLegendaryAnimalGroups,
  getPearsonQuickSyncGroups,
  getTrapperQuickSyncGroups,
} from "@/lib/quick-sync";
import { useProgressStore } from "@/store/use-progress-store";
import { cn } from "@/lib/utils";
import type { Locale, PersistedProgressState, RecipeId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";

const PEARSON_GROUPS = getPearsonQuickSyncGroups(RECIPES);
const LEGENDARY_GROUPS = getLegendaryAnimalGroups(MATERIALS, RECIPES);
const TRAPPER_GROUPS = getTrapperQuickSyncGroups(RECIPES);

type WizardStep = 0 | 1 | 2;
const TOTAL_STEPS = 3;

interface QuickSyncDialogProps {
  trigger?: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}

export function QuickSyncDialog({
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: QuickSyncDialogProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("quickSync");
  const tCategories = useTranslations("categories");
  const tToast = useTranslations("toast");

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = controlledOnOpenChange ?? setUncontrolledOpen;
  const [step, setStep] = React.useState<WizardStep>(0);
  const [selectedRecipeIds, setSelectedRecipeIds] = React.useState<
    Set<RecipeId>
  >(() => new Set());
  const [selectedLegendaryIds, setSelectedLegendaryIds] = React.useState<
    Set<string>
  >(() => new Set());
  const [markLegendaryFence, setMarkLegendaryFence] = React.useState(true);

  const version = useProgressStore((state) => state.version);
  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materials = useProgressStore((state) => state.materials);
  const applyBulkSync = useProgressStore((state) => state.applyBulkSync);
  const importProgress = useProgressStore((state) => state.importProgress);

  const resetWizard = () => {
    setStep(0);
    setSelectedRecipeIds(new Set());
    setSelectedLegendaryIds(new Set());
    setMarkLegendaryFence(true);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetWizard();
    }
  };

  const toggleRecipeGroup = (recipeIds: readonly RecipeId[]) => {
    setSelectedRecipeIds((prev) => {
      const next = new Set(prev);
      const allSelected = recipeIds.every((id) => next.has(id));
      for (const id of recipeIds) {
        if (allSelected) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  };

  const toggleLegendary = (legendaryId: string) => {
    setSelectedLegendaryIds((prev) => {
      const next = new Set(prev);
      if (next.has(legendaryId)) next.delete(legendaryId);
      else next.add(legendaryId);
      return next;
    });
  };

  const payload = React.useMemo(
    () =>
      buildBulkSyncPayload(
        {
          completedRecipeIds: Array.from(selectedRecipeIds),
          legendaryAnimalIds: Array.from(selectedLegendaryIds),
          markLegendaryFenceRecipes: markLegendaryFence,
        },
        LEGENDARY_GROUPS,
        RECIPES_BY_ID
      ),
    [selectedRecipeIds, selectedLegendaryIds, markLegendaryFence]
  );

  const hasSelections =
    payload.completedRecipeIdsToAdd.length > 0 ||
    payload.deliveredUpdates.length > 0;

  const handleApply = () => {
    if (!hasSelections) return;

    const snapshot: PersistedProgressState = {
      version,
      completedRecipeIds: [...completedRecipeIds],
      materials: structuredClone(materials),
    };

    const completedSet = new Set(completedRecipeIds);
    const newlyCompletedIds = payload.completedRecipeIdsToAdd.filter(
      (recipeId) => !completedSet.has(recipeId)
    );
    const deliveredAdjustments = calculateCraftMaterialConsumption(
      newlyCompletedIds,
      RECIPES_BY_ID,
      MATERIALS_BY_ID,
      materials
    );

    applyBulkSync({
      ...payload,
      deliveredAdjustments,
    });
    setOpen(false);
    resetWizard();

    const id = toast.add({
      type: "success",
      title: tToast("quickSyncApplied", {
        recipes: payload.completedRecipeIdsToAdd.length,
        materials: payload.deliveredUpdates.length,
      }),
      actionProps: {
        children: tToast("undo"),
        onClick: () => {
          importProgress(snapshot);
          toast.close(id);
        },
      },
    });
  };

  const allSatchelsSelected = PEARSON_GROUPS.satchelIds.every((id) =>
    selectedRecipeIds.has(id)
  );

  const stepLabels = [
    t("stepPearson"),
    t("stepLegendaries"),
    t("stepTrapper"),
  ] as const;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!hideTrigger && (
        <DialogTrigger
          render={
            trigger ?? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("openButtonAria")}
                title={t("openButtonTooltip")}
              >
                <ListChecks aria-hidden="true" />
              </Button>
            )
          }
        />
      )}

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-8">
            <DialogTitle className="text-xl">
              {t("dialogTitle")}
            </DialogTitle>
            <Badge variant="outline" className="tabular-nums">
              {t("stepCounter", { current: step + 1, total: TOTAL_STEPS })}
            </Badge>
          </div>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>

          <div
            role="tablist"
            className="grid grid-cols-3 gap-1.5 pt-2"
            aria-label={t("dialogTitle")}
          >
            {stepLabels.map((label, index) => {
              const isCurrent = step === index;
              const isCompleted = step > index;

              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => setStep(index as WizardStep)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCurrent
                      ? "border-primary bg-primary/10 text-primary"
                      : isCompleted
                        ? "border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isCompleted && <Check className="size-3.5" aria-hidden="true" />}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </DialogHeader>

        <div className="max-h-[52vh] overflow-y-auto pr-1">
          {/* Pearson */}
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3 transition-colors hover:bg-primary/10">
                <Checkbox
                  checked={allSatchelsSelected}
                  onCheckedChange={() =>
                    toggleRecipeGroup(PEARSON_GROUPS.satchelIds)
                  }
                  className="mt-0.5"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground">
                    {t("pearsonSatchelsTitle")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t("pearsonSatchelsDescription")}
                  </span>
                </div>
              </label>

              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("pearsonCampTitle")}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PEARSON_GROUPS.campAreaGroups.map((group) => {
                    const checked = group.recipeIds.every((id) =>
                      selectedRecipeIds.has(id)
                    );
                    return (
                      <label
                        key={group.id}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-sm transition-colors hover:bg-accent/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() =>
                              toggleRecipeGroup(group.recipeIds)
                            }
                          />
                          <span className="truncate font-medium">
                            {group.category
                              ? tCategories(group.category)
                              : group.id}
                          </span>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                          {t("itemsCount", { count: group.recipeIds.length })}
                        </Badge>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Legendaries */}
          {step === 1 && (
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/50 p-3">
                <Checkbox
                  checked={markLegendaryFence}
                  onCheckedChange={(checked) =>
                    setMarkLegendaryFence(Boolean(checked))
                  }
                  className="mt-0.5"
                />
                <span className="text-xs font-medium leading-relaxed text-foreground">
                  {t("legendariesOptionLabel")}
                </span>
              </label>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("legendariesTitle")}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("legendariesDescription")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        setSelectedLegendaryIds(
                          new Set(LEGENDARY_GROUPS.map((g) => g.id))
                        )
                      }
                    >
                      <CheckCheck className="size-3.5" aria-hidden="true" />
                      {t("selectAll")}
                    </Button>
                    {selectedLegendaryIds.size > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setSelectedLegendaryIds(new Set())}
                      >
                        {t("clearSelection")}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {LEGENDARY_GROUPS.map((group) => {
                    const checked = selectedLegendaryIds.has(group.id);
                    return (
                      <label
                        key={group.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent/50"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleLegendary(group.id)}
                        />
                        <span className="truncate font-medium">
                          {group.animal[locale]}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Trapper */}
          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("trapperOutfitsTitle")}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TRAPPER_GROUPS.outfitGroups.map((group) => {
                    const checked = group.recipeIds.every((id) =>
                      selectedRecipeIds.has(id)
                    );
                    return (
                      <label
                        key={group.id}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() =>
                              toggleRecipeGroup(group.recipeIds)
                            }
                          />
                          <span className="truncate font-medium">
                            {group.name ? group.name[locale] : group.id}
                          </span>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                          {group.recipeIds.length}
                        </Badge>
                      </label>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("trapperSaddlesTitle")}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TRAPPER_GROUPS.saddleRecipes.map((saddle) => {
                    const checked = selectedRecipeIds.has(saddle.id);
                    return (
                      <label
                        key={saddle.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent/50"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleRecipeGroup([saddle.id])}
                        />
                        <span className="truncate font-medium">
                          {saddle.name[locale]}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <Badge variant="outline" className="tabular-nums">
            {t("selectionSummary", {
              recipes: payload.completedRecipeIdsToAdd.length,
              legendaries: selectedLegendaryIds.size,
            })}
          </Badge>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep((prev) => (prev - 1) as WizardStep)}
              >
                <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                <span>{t("back")}</span>
              </Button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setStep((prev) => (prev + 1) as WizardStep)}
              >
                <span>{t("next")}</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={!hasSelections}
                onClick={handleApply}
              >
                <Check data-icon="inline-start" aria-hidden="true" />
                <span>{t("apply")}</span>
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
