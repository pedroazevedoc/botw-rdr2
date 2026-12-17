"use client";

import { Info, Minus, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getMaterialMaxUnits } from "@/lib/hunting-list";
import { cn } from "@/lib/utils";
import type {
  ConsolidatedMaterialNeed,
  Locale,
  Material,
  MaterialHuntingStatus,
  MaterialId,
  VendorId,
  VendorMaterialNeed,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QualityBadge } from "@/components/shared/quality-badge";
import { VendorDeliveryControls } from "@/components/shared/vendor-delivery-controls";

interface HuntingMaterialCardProps {
  need: ConsolidatedMaterialNeed;
  material: Material;
  onInspectMaterial: (materialId: MaterialId) => void;
  onIncrementInventory: (materialId: MaterialId) => void;
  onDecrementInventory: (materialId: MaterialId) => void;
  onIncrementDelivered: (materialId: MaterialId, vendor: VendorId) => void;
  onDecrementDelivered: (materialId: MaterialId, vendor: VendorId) => void;
  onDeliverFromInventory: (materialId: MaterialId, vendor: VendorId) => void;
}

const STATUS_BADGE_STYLES: Record<MaterialHuntingStatus, string> = {
  missing: "border-status-missing/40 bg-status-missing/10 text-status-missing",
  "in-inventory":
    "border-status-inventory/40 bg-status-inventory/10 text-status-inventory",
  delivered:
    "border-status-delivered/40 bg-status-delivered/10 text-status-delivered",
};

const STATUS_LABEL_KEY: Record<
  MaterialHuntingStatus,
  "missing" | "inInventory" | "delivered"
> = {
  missing: "missing",
  "in-inventory": "inInventory",
  delivered: "delivered",
};

export function HuntingMaterialCard({
  need,
  material,
  onInspectMaterial,
  onIncrementInventory,
  onDecrementInventory,
  onIncrementDelivered,
  onDecrementDelivered,
  onDeliverFromInventory,
}: HuntingMaterialCardProps) {
  const locale = useLocale() as Locale;
  const tPage = useTranslations("huntingListPage");
  const tStatus = useTranslations("status");
  const tDelivery = useTranslations("delivery");
  const tSheet = useTranslations("materialSheet");

  const vendorEntries = Object.entries(need.byVendor) as Array<
    [VendorId, VendorMaterialNeed]
  >;

  const materialName = material.name[locale];
  const maxUnits = getMaterialMaxUnits(material);
  const isInventoryAtMax =
    maxUnits !== undefined && need.inInventory + need.totalDelivered >= maxUnits;

  return (
    <Card
      className={cn(
        "transition-opacity",
        need.status === "delivered" && "opacity-75"
      )}
    >
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onInspectMaterial(need.materialId)}
                className="rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CardTitle className="text-lg leading-snug underline-offset-4 hover:text-primary hover:underline">
                  {materialName}
                </CardTitle>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onInspectMaterial(need.materialId)}
                aria-label={tSheet("openDetailsAria", { name: materialName })}
              >
                <Info aria-hidden="true" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <QualityBadge quality={material.quality} />
              <Badge variant="secondary">
                {tDelivery(material.deliveryType)}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {tPage("usedInRecipes", { count: need.pendingRecipeIds.length })}
              </span>
            </div>
          </div>

          <Badge variant="outline" className={STATUS_BADGE_STYLES[need.status]}>
            {tStatus(STATUS_LABEL_KEY[need.status])}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/60 p-3 sm:flex sm:items-center sm:justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">
              {tPage("remainingToHuntLabel")}
            </span>
            <span
              className={cn(
                "text-2xl font-bold tabular-nums",
                need.remainingToHunt > 0
                  ? "text-status-missing"
                  : "text-status-delivered"
              )}
            >
              {need.remainingToHunt}
            </span>
          </div>

          <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
            <span className="text-xs font-medium text-status-inventory">
              {tPage("inInventoryLabel")}
            </span>
            <ButtonGroup>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={need.inInventory === 0}
                onClick={() => onDecrementInventory(need.materialId)}
                aria-label={tPage("decreaseInventoryAria")}
              >
                <Minus aria-hidden="true" />
              </Button>
              <ButtonGroupText className="min-w-9 justify-center px-2 tabular-nums">
                {need.inInventory}
              </ButtonGroupText>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={isInventoryAtMax}
                onClick={() => onIncrementInventory(need.materialId)}
                aria-label={tPage("increaseInventoryAria")}
              >
                <Plus aria-hidden="true" />
              </Button>
            </ButtonGroup>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {vendorEntries.map(([vendorId, vendorNeed]) => (
            <VendorDeliveryControls
              key={vendorId}
              materialId={need.materialId}
              vendorId={vendorId}
              delivered={vendorNeed.delivered}
              required={vendorNeed.required}
              inInventory={need.inInventory}
              maxDelivered={maxUnits}
              onDeliverFromInventory={onDeliverFromInventory}
              onDecrementDelivered={onDecrementDelivered}
              onIncrementDelivered={onIncrementDelivered}
            />
          ))}
        </div>

        {material.notes?.[locale] && (
          <p className="flex items-start gap-1.5 rounded-md bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{material.notes[locale]}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
