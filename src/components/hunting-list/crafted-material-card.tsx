"use client";

import { CheckCircle2, Info } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type {
  CraftedMaterialSummary,
  Locale,
  Material,
  MaterialId,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CraftedMaterialCardProps {
  item: CraftedMaterialSummary;
  material: Material;
  onInspectMaterial: (materialId: MaterialId) => void;
}

export function CraftedMaterialCard({
  item,
  material,
  onInspectMaterial,
}: CraftedMaterialCardProps) {
  const locale = useLocale() as Locale;
  const tPage = useTranslations("huntingListPage");
  const tStatus = useTranslations("status");
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");
  const tVendors = useTranslations("vendors");
  const tSheet = useTranslations("materialSheet");

  const materialName = material.name[locale];

  return (
    <Card className="opacity-80 transition-opacity hover:opacity-100">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onInspectMaterial(item.materialId)}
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
                onClick={() => onInspectMaterial(item.materialId)}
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
            </div>
          </div>

          <Badge
            variant="outline"
            className="border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
          >
            {tStatus("completed")}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-status-delivered">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">
              {tPage("craftedRecipesSummary", {
                recipes: item.completedRecipeIds.length,
                units: item.totalUnitsUsed,
              })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {item.vendors.map((vendorId) => (
              <Badge key={vendorId} variant="outline">
                {tVendors(`${vendorId}.name`)}
              </Badge>
            ))}
          </div>
        </div>

        {material.notes?.[locale] && (
          <p className="flex items-start gap-1.5 rounded-md bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{material.notes[locale]}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
