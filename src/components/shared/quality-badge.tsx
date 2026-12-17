"use client";

import { Crown, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MaterialQuality } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface QualityBadgeProps {
  quality: MaterialQuality;
}

export function QualityBadge({ quality }: QualityBadgeProps) {
  const tQuality = useTranslations("quality");
  const label = tQuality(quality);

  if (quality === "perfect") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Badge
              variant="outline"
              tabIndex={0}
              className="gap-0.5 text-status-inventory"
              aria-label={label}
            />
          }
        >
          <Star className="size-3 fill-current" aria-hidden="true" />
          <Star className="size-3 fill-current" aria-hidden="true" />
          <Star className="size-3 fill-current" aria-hidden="true" />
          <span className="sr-only">{label}</span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    );
  }

  if (quality === "legendary") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-status-inventory/40 bg-status-inventory/10 text-status-inventory"
      >
        <Crown className="size-3" aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }

  return <Badge variant="outline">{label}</Badge>;
}
