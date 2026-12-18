"use client";

import * as React from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SearchInput } from "@/components/shared/search-input";

export interface ActiveFilterBadge {
  id: string;
  label: string;
  onRemove: () => void;
}

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  searchPlaceholder: string;
  resultsLabel: string;
  sheetTitle: string;
  sheetDescription: string;
  activeFilters: readonly ActiveFilterBadge[];
  hasAnyFilter: boolean;
  onClearAll: () => void;
  sortControl?: React.ReactNode;
  viewModeControl?: React.ReactNode;
  children: React.ReactNode;
}

export function SearchFilterBar({
  query,
  onQueryChange,
  searchPlaceholder,
  resultsLabel,
  sheetTitle,
  sheetDescription,
  activeFilters,
  hasAnyFilter,
  onClearAll,
  sortControl,
  viewModeControl,
  children,
}: SearchFilterBarProps) {
  const tFilters = useTranslations("filters");
  const [sheetOpen, setSheetOpen] = React.useState(false);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchInput
            value={query}
            onChange={onQueryChange}
            placeholder={searchPlaceholder}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="flex flex-wrap items-center gap-2">
            {viewModeControl}
            {sortControl}

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger
                render={<Button type="button" variant="outline" size="default" />}
              >
                <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
                <span>{tFilters("openButton")}</span>
                {activeFilters.length > 0 && (
                  <Badge variant="secondary" className="ml-0.5 tabular-nums">
                    {activeFilters.length}
                  </Badge>
                )}
              </SheetTrigger>

              <SheetContent
                side="right"
                className="w-full overflow-y-auto sm:max-w-sm"
              >
                <SheetHeader className="border-b border-border pb-4">
                  <SheetTitle className="text-lg">
                    {sheetTitle}
                  </SheetTitle>
                  <SheetDescription>{sheetDescription}</SheetDescription>
                </SheetHeader>

                <div className="flex flex-col gap-5 p-4">{children}</div>

                <SheetFooter className="border-t border-border">
                  <div className="flex items-center gap-2">
                    {hasAnyFilter && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={onClearAll}
                      >
                        <RotateCcw data-icon="inline-start" aria-hidden="true" />
                        <span>{tFilters("clear")}</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      onClick={() => setSheetOpen(false)}
                    >
                      {tFilters("applyAndClose")}
                    </Button>
                  </div>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>

          <Badge variant="outline" className="tabular-nums">
            {resultsLabel}
          </Badge>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeFilters.map((filter) => (
            <Badge
              key={filter.id}
              variant="secondary"
              className="gap-1 pr-1"
            >
              <span>{filter.label}</span>
              <button
                type="button"
                onClick={filter.onRemove}
                aria-label={tFilters("removeBadgeAria", {
                  label: filter.label,
                })}
                className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </Badge>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onClearAll}
          >
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            <span>{tFilters("clear")}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
