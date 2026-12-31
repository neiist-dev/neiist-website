"use client";

import React, { useMemo, useRef, useState } from "react";
import { FiFilter, FiMoreVertical } from "react-icons/fi";
import { LuArrowUp, LuArrowDown, LuArrowUpDown } from "react-icons/lu";
import { Checkbox } from "../Checkbox/Checkbox";
import { Popover } from "../Popover/Popover";
import { DropdownMenu } from "../DropdownMenu/DropdownMenu";
import { Button } from "../Button/Button";
import { Table, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from "./Table";
import dropdownStyles from "../DropdownMenu/DropdownMenu.module.css";
import styles from "./DataTable.module.css";

export interface ColumnDef<T> {
  id: string;
  header: React.ReactNode | ((_props: { column: ColumnDef<T> }) => React.ReactNode);
  cell: (_row: T) => React.ReactNode;
  dataLabel?: string;
  isCardHeader?: boolean;
  hasFilter?: boolean;
  sortable?: boolean;
  filterButtonAriaLabel?: string;
  onFilterClick?: (
    _event: React.MouseEvent<HTMLButtonElement>,
    _buttonRef: React.RefObject<HTMLButtonElement | null>
  ) => void;
  className?: string;
  width?: number | string;
  minWidth?: number | string;
  align?: "start" | "center" | "end";
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  enableRowSelection?: boolean;
  selectedRowIds?: Set<string>;
  onSelectionChange?: (_selectedIds: Set<string>) => void;
  getRowId?: (_row: T) => string;
  columnOrder?: string[];
  responsive?: "cards" | "scroll";
  onRowClick?: (_row: T) => void;
  rowActions?: (_row: T) => React.ReactNode;
  actionsTitle?: string;
  sortField?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (_field: string, _direction: "asc" | "desc") => void;
  emptyMessage?: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
}

export interface FilterButtonProps {
  onClick: (
    _event: React.MouseEvent<HTMLButtonElement>,
    _ref: React.RefObject<HTMLButtonElement | null>
  ) => void;
  ariaLabel?: string;
}

function FilterButton({ onClick, ariaLabel = "Filter" }: FilterButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      className={styles.headerFilterBtn}
      onClick={(event) => {
        event.stopPropagation();
        onClick(event, ref);
      }}>
      <FiFilter size={14} />
    </button>
  );
}

const EMPTY_SET = new Set<string>();

export function DataTable<T>({
  data,
  columns,
  enableRowSelection = false,
  selectedRowIds = EMPTY_SET,
  onSelectionChange,
  getRowId,
  columnOrder,
  responsive = "cards",
  onRowClick,
  rowActions,
  actionsTitle,
  sortField,
  sortDirection,
  onSortChange,
  emptyMessage = "No data available",
  className,
  wrapperClassName,
}: DataTableProps<T>) {
  const [contextMenuState, setContextMenuState] = useState<{
    row: T;
    point: { x: number; y: number };
    dialog: Element | null;
  } | null>(null);

  const visibleColumns = useMemo(() => {
    let cols = columns;
    if (columnOrder) {
      const colMap = new Map(columns.map((col) => [col.id, col]));
      cols = columnOrder
        .map((id) => colMap.get(id))
        .filter((col): col is ColumnDef<T> => col !== undefined);
    }
    if (!rowActions) return cols;

    const actionsCol: ColumnDef<T> = {
      id: "actions",
      header: "",
      width: 50,
      cell: (row: T) => {
        const actions = rowActions(row);
        if (!actions) return null;
        return (
          <DropdownMenu align="end">
            <DropdownMenu.Trigger>
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="icon"
                aria-label={actionsTitle}
                onClick={(e) => e.stopPropagation()}>
                <FiMoreVertical size={16} />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end" mobileTitle={actionsTitle}>
              {actions}
            </DropdownMenu.Content>
          </DropdownMenu>
        );
      },
    };

    return [...cols, actionsCol];
  }, [columns, columnOrder, rowActions, actionsTitle]);

  const cardHeaderIndex = useMemo(() => {
    const idx = visibleColumns.findIndex((column) => column.isCardHeader);
    return idx !== -1 ? idx : 0;
  }, [visibleColumns]);

  const rowIds = useMemo(
    () => data.map((row, index) => (getRowId ? getRowId(row) : String(index))),
    [data, getRowId]
  );

  const isAllSelected = rowIds.length > 0 && rowIds.every((id) => selectedRowIds.has(id));
  const isSomeSelected = selectedRowIds.size > 0 && !isAllSelected;

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    onSelectionChange(isAllSelected ? new Set() : new Set(rowIds));
  };

  const handleSelectRow = (rowId: string) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedRowIds);
    if (next.has(rowId)) {
      next.delete(rowId);
    } else {
      next.add(rowId);
    }
    onSelectionChange(next);
  };

  const table = (
    <Table className={className} wrapperClassName={wrapperClassName} responsive={responsive}>
      <TableHead>
        <TableRow>
          {enableRowSelection && (
            <TableHeaderCell
              className={styles.checkboxCol}
              onClick={(event) => event.stopPropagation()}>
              <Checkbox
                aria-label="Select all rows"
                checked={isAllSelected || isSomeSelected}
                indeterminate={isSomeSelected}
                onChange={handleSelectAll}
              />
            </TableHeaderCell>
          )}

          {visibleColumns.map((column) => {
            const colStyle: React.CSSProperties | undefined =
              column.width !== undefined || column.minWidth !== undefined
                ? {
                    ...(column.width !== undefined ? { width: column.width } : {}),
                    ...(column.minWidth !== undefined ? { minWidth: column.minWidth } : {}),
                  }
                : undefined;
            const rawHeader =
              typeof column.header === "function" ? column.header({ column }) : column.header;

            const isSorted = Boolean(column.sortable && sortField === column.id);
            const nextDirection: "asc" | "desc" =
              isSorted && sortDirection === "asc" ? "desc" : "asc";

            const renderedHeader = column.sortable ? (
              <button
                type="button"
                className={styles.headerSortBtn}
                onClick={(event) => {
                  event.stopPropagation();
                  onSortChange?.(column.id, nextDirection);
                }}>
                <span>{rawHeader}</span>
                <span className={styles.sortIconWrapper}>
                  {isSorted ? (
                    sortDirection === "asc" ? (
                      <LuArrowUp size={14} className={styles.sortIconActive} />
                    ) : (
                      <LuArrowDown size={14} className={styles.sortIconActive} />
                    )
                  ) : (
                    <LuArrowUpDown size={14} className={styles.sortIconInactive} />
                  )}
                </span>
              </button>
            ) : (
              rawHeader
            );

            return (
              <TableHeaderCell
                key={column.id}
                className={column.className}
                data-align={column.align}
                style={colStyle}>
                {column.hasFilter ? (
                  <div className={styles.headerWithFilter} data-align={column.align}>
                    {renderedHeader}
                    {column.onFilterClick && (
                      <FilterButton
                        onClick={column.onFilterClick}
                        ariaLabel={column.filterButtonAriaLabel}
                      />
                    )}
                  </div>
                ) : (
                  renderedHeader
                )}
              </TableHeaderCell>
            );
          })}
        </TableRow>
      </TableHead>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell
              className={styles.emptyStateCell}
              colSpan={visibleColumns.length + (enableRowSelection ? 1 : 0)}>
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          data.map((row, rowIndex) => {
            const rowId = rowIds[rowIndex];
            const isSelected = selectedRowIds.has(rowId);

            return (
              <TableRow
                key={rowId}
                selected={isSelected}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onContextMenu={
                  rowActions
                    ? (event) => {
                        if (!rowActions(row)) return;
                        event.preventDefault();
                        setContextMenuState({
                          row,
                          point: { x: event.clientX, y: event.clientY },
                          dialog: event.currentTarget.closest("dialog"),
                        });
                      }
                    : undefined
                }
                className={onRowClick ? styles.rowClickable : undefined}>
                {enableRowSelection && (
                  <TableCell
                    className={styles.checkboxCol}
                    data-selection
                    onClick={(event) => event.stopPropagation()}>
                    <Checkbox
                      aria-label={`Select row ${rowId}`}
                      checked={isSelected}
                      onChange={() => handleSelectRow(rowId)}
                    />
                  </TableCell>
                )}

                {visibleColumns.map((column, colIndex) => {
                  const label =
                    column.dataLabel ??
                    (typeof column.header === "string" ? column.header : undefined);
                  const isHeader = colIndex === cardHeaderIndex;

                  return (
                    <TableCell
                      key={column.id}
                      className={column.className}
                      data-actions={column.id === "actions" || undefined}
                      dataLabel={label}
                      isCardHeader={isHeader}
                      data-align={column.align}>
                      {column.cell(row)}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );

  if (!rowActions) return table;

  return (
    <>
      {table}
      {contextMenuState && (
        <Popover
          isOpen={true}
          onClose={() => setContextMenuState(null)}
          anchorPoint={contextMenuState.point}
          portalContainer={contextMenuState.dialog}
          mobileDrawerTitle={actionsTitle}
          width="auto">
          <div
            role="menu"
            className={dropdownStyles.menuList}
            onClick={() => setContextMenuState(null)}>
            {rowActions(contextMenuState.row)}
          </div>
        </Popover>
      )}
    </>
  );
}
