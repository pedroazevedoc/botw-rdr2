"use client";

import { ArrowRight, Info, Minus, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");
  const tVendors = useTranslations("vendors");
  const tSheet = useTranslations("materialSheet");

  const vendorEntries = Object.entries(need.byVendor) as Array<
    [VendorId, VendorMaterialNeed]
  >;

  const materialName = material.name[locale];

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
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                <CardTitle className="font-serif text-lg leading-snug underline-offset-4 hover:text-primary hover:underline hover:cursor-pointer">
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
              <Badge variant="outline">{tQuality(material.quality)}</Badge>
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
                "font-serif text-2xl font-bold tabular-nums",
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
            <div className="flex items-center gap-1.5">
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
              <span className="min-w-7 text-center text-sm font-semibold tabular-nums">
                {need.inInventory}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => onIncrementInventory(need.materialId)}
                aria-label={tPage("increaseInventoryAria")}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {vendorEntries.map(([vendorId, vendorNeed]) => {
            const vendorName = tVendors(`${vendorId}.name`);

            return (
              <div
                key={vendorId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">
                    {vendorName}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {tPage("deliveredLabel")}: {vendorNeed.delivered}/
                    {vendorNeed.required}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    disabled={need.inInventory === 0}
                    onClick={() =>
                      onDeliverFromInventory(need.materialId, vendorId)
                    }
                    aria-label={tPage("deliverFromHorseAria", {
                      vendor: vendorName,
                    })}
                  >
                    <span>{tPage("deliverOne")}</span>
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    disabled={vendorNeed.delivered === 0}
                    onClick={() =>
                      onDecrementDelivered(need.materialId, vendorId)
                    }
                    aria-label={tPage("decreaseDeliveredAria", {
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
                      onIncrementDelivered(need.materialId, vendorId)
                    }
                    aria-label={tPage("increaseDeliveredAria", {
                      vendor: vendorName,
                    })}
                  >
                    <Plus aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
