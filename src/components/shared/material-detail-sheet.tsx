"use client";

import { useMemo } from "react";
import {
  Compass,
  Crosshair,
  ExternalLink,
  Flag,
  MapPin,
  Minus,
  PawPrint,
  Plus,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { buildMaterialIssueUrl } from "@/config/site";
import { MATERIALS_BY_ID, RECIPES } from "@/lib/game-data";
import {
  getImpliedLegendaryDeliveries,
  getMaterialMaxUnits,
} from "@/lib/hunting-list";
import { useProgressStore } from "@/store/use-progress-store";
import type { Locale, MaterialId, Recipe, VendorId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { VendorDeliveryControls } from "@/components/shared/vendor-delivery-controls";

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

  const impliedLegendaryDeliveries = useMemo(() => {
    if (material?.quality !== "legendary") return undefined;
    return getImpliedLegendaryDeliveries(
      RECIPES,
      new Set(completedRecipeIds),
      MATERIALS_BY_ID
    );
  }, [completedRecipeIds, material?.quality]);

  const inInventory = materialProgress?.inInventory ?? 0;
  const maxUnits = getMaterialMaxUnits(material);
  const totalDelivered = useMemo(() => {
    if (!material) return 0;
    let sum = 0;
    for (const vendorId of pendingByVendor.keys()) {
      const explicit = materialProgress?.deliveredByVendor?.[vendorId] ?? 0;
      const implied =
        impliedLegendaryDeliveries?.get(material.id)?.[vendorId] ?? 0;
      sum += Math.max(explicit, implied);
    }
    return sum;
  }, [material, pendingByVendor, materialProgress, impliedLegendaryDeliveries]);
  const isInventoryAtMax =
    maxUnits !== undefined && inInventory + totalDelivered >= maxUnits;

  return (
    <Sheet open={Boolean(material)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-md"
      >
        {material && (
          <>
            <SheetHeader className="gap-2 border-b border-border pb-4">
              <SheetTitle className="pr-8 text-xl leading-snug">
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
                <h3 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-primary">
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
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
                  {tSheet("progressTitle")}
                </h3>

                <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2.5 text-sm">
                  <span className="font-medium text-status-inventory">
                    {tHunting("inInventoryLabel")}
                  </span>
                  <ButtonGroup>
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
                    <ButtonGroupText className="min-w-8 justify-center px-2 text-xs tabular-nums">
                      {inInventory}
                    </ButtonGroupText>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={isInventoryAtMax}
                      onClick={() =>
                        incrementInInventory(material.id, 1, maxUnits)
                      }
                      aria-label={tHunting("increaseInventoryAria")}
                    >
                      <Plus aria-hidden="true" />
                    </Button>
                  </ButtonGroup>
                </div>

                {Array.from(pendingByVendor.entries()).map(
                  ([vendorId, entries]) => {
                    const requiredTotal =
                      material.quality === "legendary"
                        ? Math.max(...entries.map((item) => item.quantity))
                        : entries.reduce((sum, item) => sum + item.quantity, 0);
                    const explicitDelivered =
                      materialProgress?.deliveredByVendor?.[vendorId] ?? 0;
                    const impliedDelivered =
                      impliedLegendaryDeliveries?.get(material.id)?.[
                        vendorId
                      ] ?? 0;
                    const delivered = Math.max(
                      explicitDelivered,
                      impliedDelivered
                    );

                    return (
                      <VendorDeliveryControls
                        key={vendorId}
                        materialId={material.id}
                        vendorId={vendorId}
                        delivered={delivered}
                        required={requiredTotal}
                        inInventory={inInventory}
                        maxDelivered={maxUnits}
                        onDeliverFromInventory={(id, v) =>
                          deliverFromInventory(id, v, 1, maxUnits)
                        }
                        onDecrementDelivered={decrementDelivered}
                        onIncrementDelivered={(id, v) =>
                          incrementDelivered(id, v, 1, maxUnits)
                        }
                      />
                    );
                  }
                )}
              </section>

              <Separator />

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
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

              <Separator />

              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={
                    <a
                      href={buildMaterialIssueUrl(
                        material.id,
                        material.name[locale],
                        locale
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  <Flag data-icon="inline-start" aria-hidden="true" />
                  <span>{tSheet("reportError")}</span>
                  <ExternalLink data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
