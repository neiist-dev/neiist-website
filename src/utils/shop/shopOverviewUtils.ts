import { format, startOfDay, subDays } from "date-fns";
import type {
  OverviewBucketRow,
  OverviewMatrixCell,
  OverviewOptionAggRow,
  OverviewPaymentBucketRow,
} from "@/types/shop/overview";
import {
  DB_PAYMENT_METHODS,
  type DbPaymentMethod,
  fromDbPaymentMethod,
  PAYMENT_FEES,
  type PaymentMethod,
} from "@/types/shop/payment";
import { getAcademicYearForDate, parseAcademicYearRange } from "@/utils/academicYearUtils";
import { formatMoney } from "@/utils/shop/moneyUtils";
import {
  formatCampus,
  isColorKey,
  isSizeKey,
  splitNameHex,
  stripOptionOrderPrefix,
} from "@/utils/shop/shopUtils";

export type PeriodPreset = "today" | "last_7" | "last_30" | "academic_year" | "all_time";

export const PERIOD_PRESETS: PeriodPreset[] = [
  "today",
  "last_7",
  "last_30",
  "academic_year",
  "all_time",
];

export type OverviewMetric = "units" | "amount";

export interface OverviewRow extends OverviewBucketRow {
  label: string;
  hex?: string;
}

export interface OverviewOptionGroup {
  key: string;
  name: string;
  rows: OverviewRow[];
}

export interface OverviewMatrix {
  rowName: string;
  colName: string;
  rows: Array<{ key: string; label: string; hex?: string }>;
  cols: Array<{ key: string; label: string }>;
  cells: Record<string, Record<string, number>>;
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  total: number;
}

export interface OverviewProductMatrix {
  key: string;
  name: string;
  matrix: OverviewMatrix;
}

const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "2xl", "xxxl", "3xl", "4xl"];

function sortSizeEntries<T extends { label: string }>(values: T[], optionName: string): T[] {
  if (!isSizeKey(optionName)) return values;
  return [...values].sort((a, b) => {
    const idxA = SIZE_ORDER.indexOf(a.label.trim().toLowerCase());
    const idxB = SIZE_ORDER.indexOf(b.label.trim().toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.label.localeCompare(b.label);
  });
}

function parseOptionEntry(
  optionName: string,
  value: string
): { key: string; label: string; hex?: string } {
  const trimmed = value.trim();
  if (!isColorKey(optionName)) return { key: trimmed.toLowerCase(), label: trimmed };
  const { name, hex } = splitNameHex(trimmed);
  const label = name || trimmed;
  return {
    key: hex ? `${label.toLowerCase()}|${hex.toLowerCase()}` : label.toLowerCase(),
    label,
    hex: hex || undefined,
  };
}

export function getPresetRange(preset: PeriodPreset, now = new Date()): { from?: Date; to?: Date } {
  const today = startOfDay(now);
  switch (preset) {
    case "today":
      return { from: today, to: now };
    case "last_7":
      return { from: subDays(today, 6), to: now };
    case "last_30":
      return { from: subDays(today, 29), to: now };
    case "academic_year": {
      const year = getAcademicYearForDate(now);
      const { start, end } = parseAcademicYearRange(year);
      return { from: start, to: end };
    }
    case "all_time":
      return {};
  }
}

export function formatCount(count: number, singular: string, plural: string): string {
  return (count === 1 ? singular : plural).replace("{count}", String(count));
}

export function formatMetric(value: number, metric: OverviewMetric): string {
  return metric === "amount" ? formatMoney(value) : String(value);
}

export function formatOverviewStatuses(
  rows: OverviewBucketRow[],
  labels: Record<string, string>
): OverviewRow[] {
  return rows.map((row) => ({ ...row, label: labels[row.key] ?? row.key }));
}

function mergeBucketRows<T extends OverviewBucketRow>(
  rows: T[],
  dayKey: string | null | undefined,
  resolveKey: (_row: T) => string = (row) => row.key
): T[] {
  const merged = new Map<string, T>();
  for (const row of rows) {
    if (dayKey && row.dayKey !== dayKey) continue;
    const key = resolveKey(row);
    const existing = merged.get(key);
    if (existing) {
      existing.orders += row.orders;
      existing.units += row.units;
      existing.amount += row.amount;
      existing.paidUnits += row.paidUnits;
      existing.paidAmount += row.paidAmount;
      existing.pendingUnits += row.pendingUnits;
      existing.pendingAmount += row.pendingAmount;
      if ("feeAmount" in existing && "feeAmount" in row) {
        (existing as OverviewPaymentBucketRow).feeAmount += (
          row as OverviewPaymentBucketRow
        ).feeAmount;
      }
    } else {
      merged.set(key, { ...row, key });
    }
  }
  return Array.from(merged.values()).sort((a, b) => b.units - a.units || b.amount - a.amount);
}

export function formatOverviewCampuses(
  rows: OverviewBucketRow[],
  noneLabel: string,
  dayKey?: string | null
): OverviewRow[] {
  return mergeBucketRows(rows, dayKey).map((row) => ({
    ...row,
    label: row.key === "__none__" ? noneLabel : formatCampus(row.key) || noneLabel,
  }));
}

export function formatOverviewChannels(
  rows: OverviewBucketRow[],
  labels: Record<string, string>,
  dayKey?: string | null
): OverviewRow[] {
  return mergeBucketRows(rows, dayKey).map((row) => ({
    ...row,
    label: labels[row.key] ?? row.key,
  }));
}

export function formatOverviewPayments(
  rows: OverviewPaymentBucketRow[],
  labels: Record<string, string>,
  noneLabel: string,
  feeNoteTemplate: string,
  dayKey?: string | null
): { rows: OverviewRow[]; paymentNotes: Record<string, string> } {
  const merged = mergeBucketRows(rows, dayKey, (row) =>
    (DB_PAYMENT_METHODS as readonly string[]).includes(row.key)
      ? fromDbPaymentMethod(row.key as DbPaymentMethod)
      : "__none__"
  );

  const formattedRows = merged.map((row) => ({
    ...row,
    label: row.key === "__none__" ? noneLabel : (labels[row.key] ?? row.key),
  }));

  const paymentNotes = Object.fromEntries(
    merged
      .filter((row) => row.feeAmount > 0 && row.key !== "__none__")
      .map((row) => {
        const rate = PAYMENT_FEES[row.key as PaymentMethod]?.rate ?? 0;
        return [
          row.key,
          feeNoteTemplate
            .replace("{amount}", formatMoney(row.feeAmount))
            .replace("{rate}", `${(rate * 100).toFixed(1)}%`),
        ];
      })
  );

  return { rows: formattedRows, paymentNotes };
}

export function formatOverviewDays(rows: OverviewBucketRow[]): OverviewRow[] {
  return rows.map((row) => ({
    ...row,
    label: format(new Date(`${row.key}T00:00:00`), "dd/MM"),
  }));
}

export function formatOverviewOptions(
  rows: OverviewOptionAggRow[],
  dayKey?: string | null
): OverviewOptionGroup[] {
  const byGroup = new Map<string, { name: string; rows: OverviewRow[] }>();

  for (const raw of rows) {
    if (dayKey && raw.dayKey !== dayKey) continue;
    const optionName = stripOptionOrderPrefix(raw.optionName);
    const groupKey = isColorKey(optionName) ? "color" : optionName.trim().toLowerCase();
    const parsed = parseOptionEntry(optionName, raw.optionValue);
    let group = byGroup.get(groupKey);
    if (!group) {
      group = { name: optionName, rows: [] };
      byGroup.set(groupKey, group);
    }

    const existing = group.rows.find((r) => r.key === parsed.key);
    if (existing) {
      existing.orders += raw.orders;
      existing.units += raw.units;
      existing.amount += raw.amount;
      existing.paidUnits += raw.paidUnits;
      existing.paidAmount += raw.paidAmount;
      existing.pendingUnits += raw.pendingUnits;
      existing.pendingAmount += raw.pendingAmount;
    } else {
      group.rows.push({
        key: parsed.key,
        label: parsed.label,
        hex: parsed.hex,
        orders: raw.orders,
        units: raw.units,
        amount: raw.amount,
        paidUnits: raw.paidUnits,
        paidAmount: raw.paidAmount,
        pendingUnits: raw.pendingUnits,
        pendingAmount: raw.pendingAmount,
      });
    }
  }

  return Array.from(byGroup.entries()).map(([key, group]) => ({
    key,
    name: group.name,
    rows: sortSizeEntries(group.rows, group.name),
  }));
}

export function formatOverviewMatrices(cells: OverviewMatrixCell[]): OverviewProductMatrix[] {
  const byProduct = new Map<string, OverviewMatrixCell[]>();
  for (const cell of cells) {
    const list = byProduct.get(cell.productKey) ?? [];
    list.push(cell);
    byProduct.set(cell.productKey, list);
  }

  const results: OverviewProductMatrix[] = [];

  for (const [productKey, items] of byProduct.entries()) {
    const first = items[0];
    if (!first) continue;

    // Prefer color as rows and size as columns when both exist.
    const cleanRowName = stripOptionOrderPrefix(first.rowName);
    const cleanColName = stripOptionOrderPrefix(first.colName);
    const swapAxes = isSizeKey(cleanRowName) || isColorKey(cleanColName);
    const rowName = swapAxes ? cleanColName : cleanRowName;
    const colName = swapAxes ? cleanRowName : cleanColName;

    const rowMeta = new Map<string, { key: string; label: string; hex?: string }>();
    const colMeta = new Map<string, { key: string; label: string }>();
    const cellGrid: Record<string, Record<string, number>> = {};
    const rowTotals: Record<string, number> = {};
    const colTotals: Record<string, number> = {};
    let total = 0;

    for (const item of items) {
      const rawRow = swapAxes ? item.colValue : item.rowValue;
      const rawCol = swapAxes ? item.rowValue : item.colValue;
      const r = parseOptionEntry(rowName, rawRow);
      const c = parseOptionEntry(colName, rawCol);

      rowMeta.set(r.key, r);
      colMeta.set(c.key, { key: c.key, label: c.label });
      cellGrid[r.key] ??= {};
      cellGrid[r.key][c.key] = (cellGrid[r.key][c.key] ?? 0) + item.units;
      rowTotals[r.key] = (rowTotals[r.key] ?? 0) + item.units;
      colTotals[c.key] = (colTotals[c.key] ?? 0) + item.units;
      total += item.units;
    }

    const sortedRows = sortSizeEntries(
      Array.from(rowMeta.values()).sort(
        (a, b) => (rowTotals[b.key] ?? 0) - (rowTotals[a.key] ?? 0)
      ),
      rowName
    );
    const sortedCols = sortSizeEntries(Array.from(colMeta.values()), colName);

    results.push({
      key: productKey,
      name: first.productName,
      matrix: {
        rowName,
        colName,
        rows: sortedRows,
        cols: sortedCols,
        cells: cellGrid,
        rowTotals,
        colTotals,
        total,
      },
    });
  }

  return results;
}
