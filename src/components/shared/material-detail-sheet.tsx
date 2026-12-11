"use client";

import { useMemo } from "react";
import {
  ArrowRight,
  Compass,
  Crosshair,
  MapPin,
  Minus,
  PawPrint,
  Plus,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS_BY_ID, RECIPES } from "@/lib/game-data";
import { useProgressStore } from "@/store/use-progress-store";
import type { Locale, MaterialId, Recipe, VendorId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface MaterialDetailSheetProps {
  materialId: MaterialId | null;
  onOpenChange: (open: boolean) => void;
}

interface PendingRecipeEntry {
  recipe: Recipe;
  quantity: number;
}

export function MaterialDetailSheet({
  materialId,
  onOpenChange,
}: MaterialDetailSheetProps) {
  const locale = useLocale() as Locale;
  const altLocale: Locale = locale === "pt" ? "en" : "pt";

  const tSheet = useTranslations("materialSheet");
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");
  const tVendors = useTranslations("vendors");
  const tHunting = useTranslations("huntingListPage");

  const completedRecipeIds = useProgressStore(
    (state) => state.completedRecipeIds
  );
  const materialProgress = useProgressStore((state) =>
    materialId ? state.materials[materialId] : undefined
  );
  const incrementInInventory = useProgressStore(
    (state) => state.incrementInInventory
  );
  const decrementInInventory = useProgressStore(
    (state) => state.decrementInInventory
  );
  const incrementDelivered = useProgressStore(
    (state) => state.incrementDelivered
  );
  const decrementDelivered = useProgressStore(
    (state) => state.decrementDelivered
  );
  const deliverFromInventory = useProgressStore(
    (state) => state.deliverFromInventory
  );

  const material = materialId ? MATERIALS_BY_ID.get(materialId) : undefined;

  const pendingByVendor = useMemo(() => {
    if (!materialId) return new Map<VendorId, PendingRecipeEntry[]>();

    const completedSet = new Set(completedRecipeIds);
    const grouped = new Map<VendorId, PendingRecipeEntry[]>();

    for (const recipe of RECIPES) {
      if (completedSet.has(recipe.id)) continue;

      const ingredient = recipe.ingredients.find(
        (item) => item.materialId === materialId
      );
      if (!ingredient) continue;

      const list = grouped.get(recipe.vendor) ?? [];
      list.push({ recipe, quantity: ingredient.quantity });
      grouped.set(recipe.vendor, list);
    }

    return grouped;
  }, [completedRecipeIds, materialId]);

  const inInventory = materialProgress?.inInventory ?? 0;

  return (
    <Sheet open={Boolean(material)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-md"
      >
        {material && (
          <>
            <SheetHeader className="gap-2 border-b border-border pb-4">
              <SheetTitle className="pr-8 font-serif text-xl leading-snug">
                {material.name[locale]}
              </SheetTitle>
              <SheetDescription>{material.name[altLocale]}</SheetDescription>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="outline">{tQuality(material.quality)}</Badge>
                <Badge variant="secondary">
                  {tDelivery(material.deliveryType)}
                </Badge>
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-5 p-4">
              <section className="flex flex-col gap-3">
                <h3 className="flex items-center gap-1.5 font-serif text-sm font-semibold uppercase tracking-wider text-primary">
                  <Compass className="size-4" aria-hidden="true" />
                  <span>{tSheet("guideTitle")}</span>
                </h3>

                <dl className="flex flex-col gap-2.5 rounded-md border border-border bg-card p-3 text-sm">
                  {material.animal && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <PawPrint className="size-3.5" aria-hidden="true" />
                        <span>{tSheet("animalLabel")}</span>
                      </dt>
                      <dd className="text-foreground">
                        {material.animal[locale]}
                      </dd>
                    </div>
                  )}

                  {material.recommendedWeapon && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Crosshair className="size-3.5" aria-hidden="true" />
                        <span>{tSheet("weaponLabel")}</span>
                      </dt>
                      <dd className="text-foreground">
                        {material.recommendedWeapon[locale]}
                      </dd>
                    </div>
                  )}

                  <div className="flex flex-col gap-0.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      <span>{tSheet("regionLabel")}</span>
                    </dt>
                    <dd className="text-foreground">
                      {material.region[locale]}
                    </dd>
                  </div>

                  {material.notes && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {tSheet("notesLabel")}
                      </dt>
                      <dd className="text-foreground">
                        {material.notes[locale]}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              <Separator />

              <section className="flex flex-col gap-3">
                <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-primary">
                  {tSheet("progressTitle")}
                </h3>

                <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2.5 text-sm">
                  <span className="font-medium text-status-inventory">
                    {tHunting("inInventoryLabel")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={inInventory === 0}
                      onClick={() => decrementInInventory(material.id)}
                      aria-label={tHunting("decreaseInventoryAria")}
                    >
                      <Minus aria-hidden="true" />
                    </Button>
                    <span className="min-w-6 text-center font-semibold tabular-nums">
                      {inInventory}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      onClick={() => incrementInInventory(material.id)}
                      aria-label={tHunting("increaseInventoryAria")}
                    >
                      <Plus aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {Array.from(pendingByVendor.entries()).map(
                  ([vendorId, entries]) => {
                    const vendorName = tVendors(`${vendorId}.name`);
                    const requiredTotal = entries.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );
                    const delivered =
                      materialProgress?.deliveredByVendor?.[vendorId] ?? 0;

                    return (
                      <div
                        key={vendorId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{vendorName}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {tHunting("deliveredLabel")}: {delivered}/
                            {requiredTotal}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="xs"
                            disabled={inInventory === 0}
                            onClick={() =>
                              deliverFromInventory(material.id, vendorId)
                            }
                            aria-label={tHunting("deliverFromHorseAria", {
                              vendor: vendorName,
                            })}
                          >
                            <span>{tHunting("deliverOne")}</span>
                            <ArrowRight
                              data-icon="inline-end"
                              aria-hidden="true"
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={delivered === 0}
                            onClick={() =>
                              decrementDelivered(material.id, vendorId)
                            }
                            aria-label={tHunting("decreaseDeliveredAria", {
                              vendor: vendorName,
                            })}
                          >
                            <Minus aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            onClick={() =>
                              incrementDelivered(material.id, vendorId)
                            }
                            aria-label={tHunting("increaseDeliveredAria", {
                              vendor: vendorName,
                            })}
                          >
                            <Plus aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    );
                  }
                )}
              </section>

              <Separator />

              <section className="flex flex-col gap-3">
                <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-primary">
                  {tSheet("pendingRecipesTitle")}
                </h3>

                {pendingByVendor.size === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {tSheet("noPendingRecipes")}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {Array.from(pendingByVendor.entries()).map(
                      ([vendorId, entries]) => (
                        <div key={vendorId} className="flex flex-col gap-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {tVendors(`${vendorId}.name`)}
                          </span>
                          <ul className="flex flex-col gap-1">
                            {entries.map(({ recipe, quantity }) => (
                              <li
                                key={recipe.id}
                                className="flex items-center justify-between gap-2 rounded-sm bg-muted/60 px-2.5 py-1.5 text-xs"
                              >
                                <span className="truncate text-foreground">
                                  {recipe.name[locale]}
                                </span>
                                <Badge variant="outline" className="shrink-0">
                                  {tSheet("quantityNeeded", { quantity })}
                                </Badge>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    )}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
