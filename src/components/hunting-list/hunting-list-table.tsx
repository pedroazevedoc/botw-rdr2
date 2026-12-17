"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowRight,
  Info,
  Minus,
  MoreHorizontal,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS_BY_ID } from "@/lib/game-data";
import { getMaterialMaxUnits } from "@/lib/hunting-list";
import {
  buildHuntingTableRows,
  type HuntingTableRow,
  type HuntingTableStatus,
} from "@/lib/table-rows";
import { cn } from "@/lib/utils";
import type {
  ConsolidatedMaterialNeed,
  CraftedMaterialSummary,
  Locale,
  MaterialId,
  VendorId,
} from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/shared/data-table/data-table";
import { DataTableColumnHeader } from "@/components/shared/data-table/data-table-column-header";
import type {
  DataTableColumnMeta,
  DataTableFeatures,
} from "@/components/shared/data-table/features";

interface HuntingListTableProps {
  needs: readonly ConsolidatedMaterialNeed[];
  crafted: readonly CraftedMaterialSummary[];
  onInspectMaterial: (materialId: MaterialId) => void;
  onIncrementInventory: (materialId: MaterialId, max?: number) => void;
  onDecrementInventory: (materialId: MaterialId) => void;
  onIncrementDelivered: (
    materialId: MaterialId,
    vendor: VendorId,
    max?: number
  ) => void;
  onDeliverFromInventory: (
    materialId: MaterialId,
    vendor: VendorId,
    max?: number
  ) => void;
}

const STATUS_BADGE_STYLES: Record<HuntingTableStatus, string> = {
  missing: "border-status-missing/40 bg-status-missing/10 text-status-missing",
  "in-inventory":
    "border-status-inventory/40 bg-status-inventory/10 text-status-inventory",
  delivered:
    "border-status-delivered/40 bg-status-delivered/10 text-status-delivered",
  crafted: "border-status-crafted/40 bg-status-crafted/10 text-status-crafted",
};

const STATUS_LABEL_KEY: Record<
  HuntingTableStatus,
  "missing" | "inInventory" | "delivered" | "completed"
> = {
  missing: "missing",
  "in-inventory": "inInventory",
  delivered: "delivered",
  crafted: "completed",
};

interface RowAction {
  id: string;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  onSelect: () => void;
}

export function HuntingListTable({
  needs,
  crafted,
  onInspectMaterial,
  onIncrementInventory,
  onDecrementInventory,
  onIncrementDelivered,
  onDeliverFromInventory,
}: HuntingListTableProps) {
  const locale = useLocale() as Locale;
  const tTable = useTranslations("tableView");
  const tStatus = useTranslations("status");
  const tQuality = useTranslations("quality");
  const tDelivery = useTranslations("delivery");
  const tVendors = useTranslations("vendors");

  const rows = useMemo(
    () => buildHuntingTableRows(needs, crafted, MATERIALS_BY_ID, locale),
    [needs, crafted, locale]
  );

  const getRowActions = (
    row: HuntingTableRow
  ): { progressActions: RowAction[]; detailAction: RowAction } => {
    const progressActions: RowAction[] = [];

    if (!row.isCrafted) {
      const maxUnits = getMaterialMaxUnits(row.material);
      const isInventoryAtMax =
        maxUnits !== undefined && row.inInventory + row.totalDelivered >= maxUnits;

      progressActions.push({
        id: "add-horse",
        label: tTable("addToHorse"),
        icon: Plus,
        disabled: isInventoryAtMax,
        onSelect: () => onIncrementInventory(row.id, maxUnits),
      });

      progressActions.push({
        id: "remove-horse",
        label: tTable("removeFromHorse"),
        icon: Minus,
        disabled: row.inInventory === 0,
        onSelect: () => onDecrementInventory(row.id),
      });

      for (const vendorId of row.vendors) {
        const vendorNeed = row.byVendor[vendorId];
        if (!vendorNeed) continue;
        const vendorName = tVendors(`${vendorId}.name`);
        const isAtMaxDelivered =
          maxUnits !== undefined && vendorNeed.delivered >= maxUnits;

        progressActions.push({
          id: `deliver-${vendorId}`,
          label: tTable("deliverToVendor", { vendor: vendorName }),
          icon: ArrowRight,
          disabled: row.inInventory === 0 || isAtMaxDelivered,
          onSelect: () => onDeliverFromInventory(row.id, vendorId, maxUnits),
        });

        progressActions.push({
          id: `add-delivered-${vendorId}`,
          label: tTable("addDeliveredToVendor", { vendor: vendorName }),
          icon: Plus,
          disabled: isAtMaxDelivered,
          onSelect: () => onIncrementDelivered(row.id, vendorId, maxUnits),
        });
      }
    }

    return {
      progressActions,
      detailAction: {
        id: "details",
        label: tTable("viewDetails"),
        icon: Info,
        onSelect: () => onInspectMaterial(row.id),
      },
    };
  };

  const columns = useMemo<
    ColumnDef<DataTableFeatures, HuntingTableRow, unknown>[]
  >(
    () => [
      {
        accessorKey: "name",
        enableHiding: false,
        meta: {
          label: tTable("columns.material"),
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.material")}
          />
        ),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onInspectMaterial(row.original.id)}
            className="max-w-48 truncate text-left font-medium text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-64"
          >
            {row.original.name}
          </button>
        ),
      },
      {
        accessorKey: "statusRank",
        id: "status",
        meta: {
          label: tTable("columns.status"),
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.status")}
          />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={STATUS_BADGE_STYLES[row.original.status]}
          >
            {tStatus(STATUS_LABEL_KEY[row.original.status])}
          </Badge>
        ),
      },
      {
        accessorKey: "remainingToHunt",
        meta: {
          label: tTable("columns.remaining"),
          headerClassName: "text-right",
          cellClassName: "text-right tabular-nums",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.remaining")}
            className="ml-auto"
          />
        ),
        cell: ({ row }) => (
          <span
            className={cn(
              "font-semibold",
              row.original.remainingToHunt > 0
                ? "text-status-missing"
                : "text-status-crafted"
            )}
          >
            {row.original.remainingToHunt}
          </span>
        ),
      },
      {
        accessorKey: "inInventory",
        meta: {
          label: tTable("columns.inHorse"),
          headerClassName: "hidden sm:table-cell text-right",
          cellClassName: "hidden sm:table-cell text-right tabular-nums",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.inHorse")}
            className="ml-auto"
          />
        ),
        cell: ({ row }) => (
          <span
            className={cn(
              row.original.inInventory > 0
                ? "font-medium text-status-inventory"
                : "text-muted-foreground"
            )}
          >
            {row.original.inInventory}
          </span>
        ),
      },
      {
        accessorKey: "totalDelivered",
        meta: {
          label: tTable("columns.delivered"),
          headerClassName: "hidden sm:table-cell text-right",
          cellClassName: "hidden sm:table-cell text-right tabular-nums",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.delivered")}
            className="ml-auto"
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.totalDelivered}/{row.original.totalRequired}
          </span>
        ),
      },
      {
        id: "vendors",
        accessorFn: (item) =>
          item.vendors.map((v) => tVendors(`${v}.name`)).join(", "),
        meta: {
          label: tTable("columns.vendors"),
          headerClassName: "hidden md:table-cell",
          cellClassName: "hidden md:table-cell",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.vendors")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1">
            {row.original.vendors.map((vendorId) => {
              const vendorNeed = row.original.byVendor[vendorId];
              return (
                <Badge
                  key={vendorId}
                  variant="secondary"
                  className="text-[11px] tabular-nums"
                >
                  {tVendors(`${vendorId}.name`)}
                  {vendorNeed
                    ? ` ${vendorNeed.delivered}/${vendorNeed.required}`
                    : ""}
                </Badge>
              );
            })}
          </div>
        ),
      },
      {
        accessorKey: "quality",
        meta: {
          label: tTable("columns.quality"),
          headerClassName: "hidden lg:table-cell",
          cellClassName: "hidden lg:table-cell",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.quality")}
          />
        ),
        cell: ({ row }) => (
          <Badge variant="outline">{tQuality(row.original.quality)}</Badge>
        ),
      },
      {
        accessorKey: "deliveryType",
        meta: {
          label: tTable("columns.deliveryType"),
          headerClassName: "hidden lg:table-cell",
          cellClassName: "hidden lg:table-cell",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.deliveryType")}
          />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary">
            {tDelivery(row.original.deliveryType)}
          </Badge>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          headerClassName: "w-10 text-right",
          cellClassName: "w-10 text-right",
        } satisfies DataTableColumnMeta,
        header: () => <span className="sr-only">{tTable("actionsLabel")}</span>,
        cell: ({ row }) => {
          const { progressActions, detailAction } = getRowActions(row.original);
          const DetailIcon = detailAction.icon;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={tTable("actionsAria", {
                      name: row.original.name,
                    })}
                  />
                }
              >
                <MoreHorizontal aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-48">
                {progressActions.length > 0 && (
                  <>
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>
                        {tTable("actionsLabel")}
                      </DropdownMenuLabel>
                      {progressActions.map((action) => {
                        const Icon = action.icon;
                        return (
                          <DropdownMenuItem
                            key={action.id}
                            disabled={action.disabled}
                            onClick={action.onSelect}
                          >
                            <Icon aria-hidden="true" />
                            <span>{action.label}</span>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={detailAction.onSelect}>
                    <DetailIcon aria-hidden="true" />
                    <span>{detailAction.label}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tTable, tStatus, tQuality, tDelivery, tVendors]
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      initialSorting={[{ id: "remainingToHunt", desc: true }]}
      getRowClassName={(row) =>
        row.isCrafted ? "opacity-75" : undefined
      }
      renderRowContextMenu={(row) => {
        const { progressActions, detailAction } = getRowActions(row);
        const DetailIcon = detailAction.icon;

        return (
          <>
            {progressActions.length > 0 && (
              <>
                <ContextMenuGroup>
                  <ContextMenuLabel>{row.name}</ContextMenuLabel>
                  {progressActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <ContextMenuItem
                        key={action.id}
                        disabled={action.disabled}
                        onClick={action.onSelect}
                      >
                        <Icon aria-hidden="true" />
                        <span>{action.label}</span>
                      </ContextMenuItem>
                    );
                  })}
                </ContextMenuGroup>
                <ContextMenuSeparator />
              </>
            )}
            <ContextMenuGroup>
              <ContextMenuItem onClick={detailAction.onSelect}>
                <DetailIcon aria-hidden="true" />
                <span>{detailAction.label}</span>
              </ContextMenuItem>
            </ContextMenuGroup>
          </>
        );
      }}
    />
  );
}
