"use client";

import { LayoutGrid, Table2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ViewMode } from "@/hooks/use-view-mode";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

export function ViewModeToggle({ value, onChange }: ViewModeToggleProps) {
  const t = useTranslations("tableView");

  return (
    <ToggleGroup
      variant="outline"
      size="sm"
      spacing={0}
      value={[value]}
      onValueChange={(values) => {
        const next = values[0] as ViewMode | undefined;
        if (next) onChange(next);
      }}
      aria-label={t("viewModeAria")}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <ToggleGroupItem value="grid" aria-label={t("gridLabel")} />
          }
        >
          <LayoutGrid aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>{t("gridLabel")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          render={
            <ToggleGroupItem value="table" aria-label={t("tableLabel")} />
          }
        >
          <Table2 aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>{t("tableLabel")}</TooltipContent>
      </Tooltip>
    </ToggleGroup>
  );
}
