"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Check,
  Info,
  Lock,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MATERIALS_BY_ID } from "@/lib/game-data";
import {
  buildCatalogTableRows,
  type CatalogTableRow,
} from "@/lib/table-rows";
import { cn } from "@/lib/utils";
import type {
  Locale,
  MaterialId,
  MaterialProgress,
  Recipe,
  RecipeId,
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

interface CatalogTableProps {
  vendor: VendorId;
  recipes: readonly Recipe[];
  completedRecipeIds: readonly RecipeId[];
  materialsProgress: Record<string, MaterialProgress>;
  impliedLegendaryDeliveries?: ReadonlyMap<
    MaterialId,
    Partial<Record<VendorId, number>>
  >;
  onToggleCompleted: (recipeId: RecipeId) => void;
  onInspectMaterial: (materialId: MaterialId) => void;
}

export function CatalogTable({
  vendor,
  recipes,
  completedRecipeIds,
  materialsProgress,
  impliedLegendaryDeliveries,
  onToggleCompleted,
  onInspectMaterial,
}: CatalogTableProps) {
  const locale = useLocale() as Locale;
  const tTable = useTranslations("tableView");
  const tCatalog = useTranslations("catalogPage");
  const tCategories = useTranslations("categories");
  const tStatus = useTranslations("status");

  const rows = useMemo(
    () =>
      buildCatalogTableRows(
        recipes,
        {
          completedRecipeIds: completedRecipeIds as RecipeId[],
          materials: materialsProgress,
        },
        locale,
        (category) => tCategories(category),
        impliedLegendaryDeliveries
      ),
    [
      recipes,
      completedRecipeIds,
      materialsProgress,
      locale,
      tCategories,
      impliedLegendaryDeliveries,
    ]
  );

  const showOutfitSet = vendor === "trapper";
  const showPrice = vendor !== "pearson";

  const columns = useMemo<
    ColumnDef<DataTableFeatures, CatalogTableRow, unknown>[]
  >(() => {
    const defs: ColumnDef<DataTableFeatures, CatalogTableRow, unknown>[] = [
      {
        accessorKey: "name",
        enableHiding: false,
        meta: {
          label: tTable("columns.recipe"),
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.recipe")}
          />
        ),
        cell: ({ row }) => {
          const { isCompleted, prerequisitesMet } = row.original.progressInfo;
          return (
            <div className="flex max-w-48 items-center gap-1.5 sm:max-w-64">
              {!isCompleted && !prerequisitesMet && (
                <Lock
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-label={tCatalog("prerequisitesPending")}
                />
              )}
              <span
                className={cn(
                  "truncate font-medium",
                  isCompleted
                    ? "line-through text-muted-foreground"
                    : "text-foreground"
                )}
              >
                {row.original.name}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "categoryLabel",
        id: "category",
        meta: {
          label: tTable("columns.category"),
          headerClassName: "hidden md:table-cell",
          cellClassName: "hidden md:table-cell",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.category")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.categoryLabel}
          </span>
        ),
      },
    ];

    if (showOutfitSet) {
      defs.push({
        accessorKey: "outfitSetLabel",
        id: "outfitSet",
        meta: {
          label: tTable("columns.outfitSet"),
          headerClassName: "hidden lg:table-cell",
          cellClassName: "hidden lg:table-cell",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.outfitSet")}
          />
        ),
        cell: ({ row }) =>
          row.original.outfitSetLabel ? (
            <Badge variant="outline">{row.original.outfitSetLabel}</Badge>
          ) : (
            <span className="text-xs text-muted-foreground">
              {tTable("noOutfitSet")}
            </span>
          ),
      });
    }

    defs.push(
      {
        accessorKey: "progressRatio",
        id: "ingredients",
        meta: {
          label: tTable("columns.ingredients"),
          headerClassName: "hidden sm:table-cell",
          cellClassName: "hidden sm:table-cell whitespace-normal",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.ingredients")}
          />
        ),
        cell: ({ row }) => {
          const { recipe, progressInfo } = row.original;
          return (
            <div className="flex max-w-xs flex-wrap items-center gap-1">
              {recipe.ingredients.map((ingredient) => {
                const material = MATERIALS_BY_ID.get(ingredient.materialId);
                const explicitDelivered =
                  materialsProgress[ingredient.materialId]?.deliveredByVendor?.[
                    recipe.vendor
                  ] ?? 0;
                const impliedDelivered =
                  impliedLegendaryDeliveries?.get(ingredient.materialId)?.[
                    recipe.vendor
                  ] ?? 0;
                const delivered = Math.max(explicitDelivered, impliedDelivered);
                const isSatisfied =
                  progressInfo.isCompleted || delivered >= ingredient.quantity;
                const shownCount = progressInfo.isCompleted
                  ? ingredient.quantity
                  : Math.min(delivered, ingredient.quantity);
                const materialName = material
                  ? material.name[locale]
                  : ingredient.materialId;

                return (
                  <button
                    key={ingredient.materialId}
                    type="button"
                    onClick={() => onInspectMaterial(ingredient.materialId)}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Badge
                      variant="outline"
                      className={cn(
                        "cursor-pointer gap-1 text-[11px] font-normal hover:border-primary",
                        isSatisfied &&
                          (progressInfo.isCompleted
                            ? "border-status-crafted/40 bg-status-crafted/10 text-status-crafted"
                            : "border-status-delivered/40 bg-status-delivered/10 text-status-delivered")
                      )}
                    >
                      <span className="max-w-36 truncate">{materialName}</span>
                      <span className="tabular-nums opacity-80">
                        {shownCount}/{ingredient.quantity}
                      </span>
                    </Badge>
                  </button>
                );
              })}
            </div>
          );
        },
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
        cell: ({ row }) => {
          const { isCompleted, readyToCraft, satisfiedIngredientsCount, totalIngredientsCount } =
            row.original.progressInfo;

          if (isCompleted) {
            return (
              <Badge
                variant="outline"
                className="border-status-crafted/40 bg-status-crafted/10 text-status-crafted"
              >
                {tStatus("completed")}
              </Badge>
            );
          }

          if (readyToCraft) {
            return (
              <Badge
                variant="outline"
                className="border-status-delivered/40 bg-status-delivered/10 text-status-delivered"
              >
                {tCatalog("readyToCraft")}
              </Badge>
            );
          }

          return (
            <Badge variant="secondary" className="tabular-nums">
              {satisfiedIngredientsCount}/{totalIngredientsCount}
            </Badge>
          );
        },
      }
    );

    if (showPrice) {
      defs.push({
        accessorKey: "price",
        meta: {
          label: tTable("columns.price"),
          headerClassName: "hidden md:table-cell text-right",
          cellClassName: "hidden md:table-cell text-right tabular-nums",
        } satisfies DataTableColumnMeta,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={tTable("columns.price")}
            className="ml-auto"
          />
        ),
        cell: ({ row }) =>
          row.original.price > 0 ? (
            <span className="text-xs font-medium text-foreground">
              {tCatalog("priceLabel", { price: row.original.price.toFixed(2) })}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {tTable("freePrice")}
            </span>
          ),
      });
    }

    defs.push({
      id: "actions",
      enableSorting: false,
      enableHiding: false,
      meta: {
        headerClassName: "w-10 text-right",
        cellClassName: "w-10 text-right",
      } satisfies DataTableColumnMeta,
      header: () => <span className="sr-only">{tTable("actionsLabel")}</span>,
      cell: ({ row }) => {
        const { recipe, progressInfo } = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={tTable("actionsAria", { name: row.original.name })}
                />
              }
            >
              <MoreHorizontal aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-48">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{tTable("actionsLabel")}</DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => onToggleCompleted(recipe.id)}
                >
                  {progressInfo.isCompleted ? (
                    <>
                      <RotateCcw aria-hidden="true" />
                      <span>{tCatalog("unmarkCrafted")}</span>
                    </>
                  ) : (
                    <>
                      <Check aria-hidden="true" />
                      <span>{tCatalog("markCrafted")}</span>
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  {tTable("inspectIngredientsLabel")}
                </DropdownMenuLabel>
                {recipe.ingredients.map((ingredient) => {
                  const material = MATERIALS_BY_ID.get(ingredient.materialId);
                  return (
                    <DropdownMenuItem
                      key={ingredient.materialId}
                      onClick={() => onInspectMaterial(ingredient.materialId)}
                    >
                      <Info aria-hidden="true" />
                      <span className="truncate">
                        {material
                          ? material.name[locale]
                          : ingredient.materialId}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    });

    return defs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    showOutfitSet,
    showPrice,
    materialsProgress,
    impliedLegendaryDeliveries,
    locale,
    tTable,
    tCatalog,
    tStatus,
  ]);

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowClassName={(row) =>
        row.progressInfo.isCompleted ? "opacity-75" : undefined
      }
      renderRowContextMenu={(row) => (
        <>
          <ContextMenuGroup>
            <ContextMenuLabel>{row.name}</ContextMenuLabel>
            <ContextMenuItem onClick={() => onToggleCompleted(row.recipe.id)}>
              {row.progressInfo.isCompleted ? (
                <>
                  <RotateCcw aria-hidden="true" />
                  <span>{tCatalog("unmarkCrafted")}</span>
                </>
              ) : (
                <>
                  <Check aria-hidden="true" />
                  <span>{tCatalog("markCrafted")}</span>
                </>
              )}
            </ContextMenuItem>
          </ContextMenuGroup>

          <ContextMenuSeparator />

          <ContextMenuGroup>
            <ContextMenuLabel>
              {tTable("inspectIngredientsLabel")}
            </ContextMenuLabel>
            {row.recipe.ingredients.map((ingredient) => {
              const material = MATERIALS_BY_ID.get(ingredient.materialId);
              return (
                <ContextMenuItem
                  key={ingredient.materialId}
                  onClick={() => onInspectMaterial(ingredient.materialId)}
                >
                  <Info aria-hidden="true" />
                  <span className="truncate">
                    {material ? material.name[locale] : ingredient.materialId}
                  </span>
                </ContextMenuItem>
              );
            })}
          </ContextMenuGroup>
        </>
      )}
    />
  );
}
