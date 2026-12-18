"use client";

import { useState } from "react";
import {
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "@/components/shared/data-table/data-table-pagination";
import {
  DATA_TABLE_FEATURES,
  type DataTableColumnMeta,
  type DataTableFeatures,
} from "@/components/shared/data-table/features";

interface DataTableProps<TData extends RowData> {
  data: TData[];
  columns: ColumnDef<DataTableFeatures, TData, unknown>[];
  initialSorting?: SortingState;
  initialPageSize?: number;
  getRowClassName?: (row: TData) => string | undefined;
  renderRowContextMenu?: (row: TData) => React.ReactNode;
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  initialSorting = [],
  initialPageSize = 20,
  getRowClassName,
  renderRowContextMenu,
}: DataTableProps<TData>) {
  const t = useTranslations("tableView");
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const table = useTable({
    features: DATA_TABLE_FEATURES,
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    autoResetPageIndex: true,
  });

  const hideableColumns = table
    .getAllColumns()
    .filter((column) => column.getCanHide());

  return (
    <div className="flex flex-col gap-3">
      {hideableColumns.length > 0 && (
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button type="button" variant="outline" size="sm" />}
            >
              <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
              <span>{t("columnsButton")}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-44">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("toggleColumnsLabel")}</DropdownMenuLabel>
                {hideableColumns.map((column) => {
                  const meta = column.columnDef.meta as
                    | DataTableColumnMeta
                    | undefined;
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) =>
                        column.toggleVisibility(Boolean(checked))
                      }
                    >
                      {meta?.label ?? column.id}
                    </DropdownMenuCheckboxItem>
                  );
                })}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as
                    | DataTableColumnMeta
                    | undefined;
                  return (
                    <TableHead
                      key={header.id}
                      className={meta?.headerClassName}
                    >
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.map((row) => {
              const rowClassName = getRowClassName?.(row.original);
              const cells = row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef.meta as
                  | DataTableColumnMeta
                  | undefined;
                return (
                  <TableCell key={cell.id} className={meta?.cellClassName}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                );
              });

              if (!renderRowContextMenu) {
                return (
                  <TableRow key={row.id} className={rowClassName}>
                    {cells}
                  </TableRow>
                );
              }

              return (
                <ContextMenu key={row.id}>
                  <ContextMenuTrigger
                    render={
                      <TableRow className={cn("select-text", rowClassName)} />
                    }
                  >
                    {cells}
                  </ContextMenuTrigger>
                  <ContextMenuContent className="w-auto min-w-48">
                    {renderRowContextMenu(row.original)}
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {data.length > 0 && <DataTablePagination table={table} />}
    </div>
  );
}
