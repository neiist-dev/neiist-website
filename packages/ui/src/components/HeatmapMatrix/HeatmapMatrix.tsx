import React from "react";
import styles from "./HeatmapMatrix.module.css";
import { cn } from "../../utils/cn";

export interface HeatmapRow {
  id: string;
  label: React.ReactNode;
  leading?: React.ReactNode;
  total: React.ReactNode;
}

export interface HeatmapCol {
  id: string;
  label: React.ReactNode;
  total: React.ReactNode;
}

export interface HeatmapMatrixProps extends React.ComponentPropsWithRef<"div"> {
  cornerLabel: React.ReactNode;
  totalLabel: React.ReactNode;
  rows: HeatmapRow[];
  cols: HeatmapCol[];
  getValue: (_rowId: string, _colId: string) => number;
  formatValue?: (_value: number) => React.ReactNode;
  grandTotal: React.ReactNode;
  emptyMessage?: React.ReactNode;
}

function getHeatLevel(value: number, max: number): "0" | "1" | "2" | "3" | "4" | "5" {
  if (value <= 0 || max <= 0) return "0";
  const ratio = value / max;
  if (ratio <= 0.2) return "1";
  if (ratio <= 0.4) return "2";
  if (ratio <= 0.6) return "3";
  if (ratio <= 0.8) return "4";
  return "5";
}

export function HeatmapMatrix({
  cornerLabel,
  totalLabel,
  rows,
  cols,
  getValue,
  formatValue = (value) => (value === 0 ? "–" : value),
  grandTotal,
  emptyMessage = "No data.",
  className,
  ref,
  ...props
}: HeatmapMatrixProps) {
  if (rows.length === 0 || cols.length === 0) {
    return (
      <div ref={ref} className={cn(styles.heatmapMatrix, className)} {...props}>
        <p className={styles.empty}>{emptyMessage}</p>
      </div>
    );
  }

  let max = 0;
  for (const row of rows) {
    for (const col of cols) {
      const value = getValue(row.id, col.id);
      if (value > max) max = value;
    }
  }

  return (
    <div ref={ref} className={cn(styles.heatmapMatrix, "ui-scrollbar", className)} {...props}>
      <table className={styles.table} aria-label={props["aria-label"]}>
        <thead>
          <tr>
            <th scope="col" className={styles.corner}>
              {cornerLabel}
            </th>
            {cols.map((col) => (
              <th key={col.id} scope="col" className={styles.colHead}>
                {col.label}
              </th>
            ))}
            <th scope="col" className={styles.totalHead}>
              {totalLabel}
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className={styles.rowHead}>
                <span className={styles.rowLabel}>
                  {row.leading}
                  <span>{row.label}</span>
                </span>
              </th>
              {cols.map((col) => {
                const value = getValue(row.id, col.id);
                const level = getHeatLevel(value, max);
                return (
                  <td key={col.id} data-level={level} className={styles.cell}>
                    {formatValue(value)}
                  </td>
                );
              })}
              <td className={styles.totalCell}>{row.total}</td>
            </tr>
          ))}
        </tbody>

        <tfoot>
          <tr>
            <th scope="row" className={styles.rowHead}>
              {totalLabel}
            </th>
            {cols.map((col) => (
              <td key={col.id} className={styles.totalCell}>
                {col.total}
              </td>
            ))}
            <td className={styles.grandTotal}>{grandTotal}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
