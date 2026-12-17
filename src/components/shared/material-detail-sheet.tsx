"use client";

import { useMemo } from "react";
import {
  CheckCircle2,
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
  getMaterialRecipesByStatus,
  type MaterialRecipeEntry,
} from "@/lib/hunting-list";
import { useProgressStore } from "@/store/use-progress-store";
import { cn } from "@/lib/utils";
import type { Locale, MaterialId, VendorId } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QualityBadge } from "@/components/shared/quality-badge";
import { VendorDeliveryControls } from "@/components/shared/vendor-delivery-controls";

interface MaterialDetailSheetProps {
  materialId: MaterialId | null;
  onOpenChange: (open: boolean) => void;
}

interface VendorRecipesListProps {
  byVendor: ReadonlyMap<VendorId, MaterialRecipeEntry[]>;
  crafted?: boolean;
  emptyMessage: string;
  locale: Locale;
  getVendorLabel: (vendorId: VendorId) => string;
  formatQuantity: (quantity: number) => string;
}

function VendorRecipesList({
  byVendor,
  crafted = false,
  emptyMessage,
  locale,
  getVendorLabel,
  formatQuantity,
}: VendorRecipesListProps) {
  if (byVendor.size === 0) {
    return (
      <p className="rounded-md bg-muted/40 px-3 py-3 text-center text-xs text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {Array.from(byVendor.entries()).map(([vendorId, entries]) => (
        <div key={vendorId} className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {getVendorLabel(vendorId)}
          </span>
          <ItemGroup className="gap-1">
            {entries.map(({ recipe, quantity }) => (
              <Item
                key={recipe.id}
                variant="muted"
                size="xs"
                className={cn("flex-nowrap", crafted && "opacity-80")}
              >
                {crafted && (
                  <ItemMedia variant="icon">
                    <CheckCircle2
                      className="size-3.5 text-status-crafted"
                      aria-hidden="true"
                    />
                  </ItemMedia>
                )}
                <ItemContent className="min-w-0">
                  <ItemTitle
                    className={cn(
                      "w-full truncate text-xs font-normal",
                      crafted
                        ? "text-muted-foreground"
                        : "text-foreground"
                    )}
                  >
                    {recipe.name[locale]}
                  </ItemTitle>
                </ItemContent>
                <ItemActions className="shrink-0">
                  <Badge variant={crafted ? "secondary" : "outline"}>
                    {formatQuantity(quantity)}
                  </Badge>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </div>
      ))}
    </div>
  );
}

export function MaterialDetailSheet({
  materialId,
  onOpenChange,
}: MaterialDetailSheetProps) {
  const locale = useLocale() as Locale;
  const altLocale: Locale = locale === "pt" ? "en" : "pt";

  const tSheet = useTranslations("materialSheet");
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

  const {
    pendingByVendor,
    craftedByVendor,
    pendingCount,
    craftedCount,
    totalCount,
  } = useMemo(
    () => getMaterialRecipesByStatus(RECIPES, materialId, completedRecipeIds),
    [completedRecipeIds, materialId]
  );

  const isAllCrafted = pendingCount === 0 && craftedCount > 0;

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
                <QualityBadge quality={material.quality} />
                <Badge variant="secondary">
                  {tDelivery(material.deliveryType)}
                </Badge>
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-5 p-4">
              {/* Guide */}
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

              {/* Progress */}
              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
                  {tSheet("progressTitle")}
                </h3>

                {isAllCrafted ? (
                  <div className="flex items-center gap-2 rounded-md border border-status-crafted/30 bg-status-crafted/10 px-3 py-2.5 text-sm text-status-crafted">
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-medium">
                      {tSheet("allRecipesCrafted")}
                    </span>
                  </div>
                ) : (
                  <>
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
                            : entries.reduce(
                                (sum, item) => sum + item.quantity,
                                0
                              );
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
                  </>
                )}
              </section>

              <Separator />

              {/* Recipes */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
                    {tSheet("recipesTitle")}
                  </h3>
                  <Badge variant="outline" className="tabular-nums">
                    {craftedCount}/{totalCount}
                  </Badge>
                </div>

                <Tabs
                  key={`${material.id}-${isAllCrafted ? "crafted" : "pending"}`}
                  defaultValue={isAllCrafted ? "crafted" : "pending"}
                  className="flex flex-col gap-3"
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="pending" className="flex-1 tabular-nums">
                      {tSheet("pendingTab", { count: pendingCount })}
                    </TabsTrigger>
                    <TabsTrigger value="crafted" className="flex-1 tabular-nums">
                      {tSheet("craftedTab", { count: craftedCount })}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="pending">
                    <VendorRecipesList
                      byVendor={pendingByVendor}
                      emptyMessage={tSheet("noPendingRecipes")}
                      locale={locale}
                      getVendorLabel={(vendorId) =>
                        tVendors(`${vendorId}.name`)
                      }
                      formatQuantity={(quantity) =>
                        tSheet("quantityNeeded", { quantity })
                      }
                    />
                  </TabsContent>

                  <TabsContent value="crafted">
                    <VendorRecipesList
                      byVendor={craftedByVendor}
                      crafted
                      emptyMessage={tSheet("noCraftedRecipes")}
                      locale={locale}
                      getVendorLabel={(vendorId) =>
                        tVendors(`${vendorId}.name`)
                      }
                      formatQuantity={(quantity) =>
                        tSheet("quantityNeeded", { quantity })
                      }
                    />
                  </TabsContent>
                </Tabs>
              </section>

              <Separator />

              {/* Report Error */}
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
