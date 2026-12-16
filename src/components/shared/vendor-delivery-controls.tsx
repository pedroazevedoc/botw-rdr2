"use client";

import { ArrowRight, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MaterialId, VendorId } from "@/types/game";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

interface VendorDeliveryControlsProps {
  materialId: MaterialId;
  vendorId: VendorId;
  delivered: number;
  required: number;
  inInventory: number;
  maxDelivered?: number;
  onDeliverFromInventory: (materialId: MaterialId, vendor: VendorId) => void;
  onDecrementDelivered: (materialId: MaterialId, vendor: VendorId) => void;
  onIncrementDelivered: (materialId: MaterialId, vendor: VendorId) => void;
}

export function VendorDeliveryControls({
  materialId,
  vendorId,
  delivered,
  required,
  inInventory,
  maxDelivered,
  onDeliverFromInventory,
  onDecrementDelivered,
  onIncrementDelivered,
}: VendorDeliveryControlsProps) {
  const tPage = useTranslations("huntingListPage");
  const tVendors = useTranslations("vendors");

  const vendorName = tVendors(`${vendorId}.name`);
  const isAtMaxDelivered =
    maxDelivered !== undefined && delivered >= maxDelivered;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 px-3 py-2 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-medium text-foreground">{vendorName}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {tPage("deliveredLabel")}: {delivered}/{required}
        </span>
      </div>

      <ButtonGroup>
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={inInventory === 0 || isAtMaxDelivered}
          onClick={() => onDeliverFromInventory(materialId, vendorId)}
          aria-label={tPage("deliverFromHorseAria", { vendor: vendorName })}
        >
          <span>{tPage("deliverOne")}</span>
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          disabled={delivered === 0}
          onClick={() => onDecrementDelivered(materialId, vendorId)}
          aria-label={tPage("decreaseDeliveredAria", { vendor: vendorName })}
        >
          <Minus aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          disabled={isAtMaxDelivered}
          onClick={() => onIncrementDelivered(materialId, vendorId)}
          aria-label={tPage("increaseDeliveredAria", { vendor: vendorName })}
        >
          <Plus aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </div>
  );
}
