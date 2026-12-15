export interface OverviewTotals {
  orders: number;
  units: number;
  amount: number;
}

export type OverviewSummary = Record<"total" | "paid" | "pending" | "cancelled", OverviewTotals>;

export interface OverviewFinanceTotals {
  units: number;
  gross: number;
  discounts: number;
  net: number;
  fees: number;
  cost: number;
  profit: number;
  margin: number | null;
}

export interface OverviewFinance {
  paid: OverviewFinanceTotals;
  expected: OverviewFinanceTotals;
  pendingNet: number;
  missingCost: Array<{ productId: number; name: string }>;
}

export interface OverviewProductFinance extends OverviewFinanceTotals {
  key: string;
  productId: number | null;
  label: string;
  paidUnits: number;
  averagePrice: number;
  unitCost: number | null;
}

export interface OverviewBucketTotals extends OverviewTotals {
  dayKey?: string;
  paidUnits: number;
  paidAmount: number;
  pendingUnits: number;
  pendingAmount: number;
}

export interface OverviewBucketRow extends OverviewBucketTotals {
  key: string;
}

export interface OverviewPaymentBucketRow extends OverviewBucketRow {
  feeAmount: number;
}

export interface OverviewOptionAggRow extends OverviewBucketTotals {
  optionName: string;
  optionValue: string;
}

export interface OverviewMatrixCell {
  productKey: string;
  productName: string;
  rowName: string;
  colName: string;
  rowValue: string;
  colValue: string;
  units: number;
}

export interface ShopOverviewData {
  summary: OverviewSummary;
  finance: OverviewFinance;
  products: OverviewProductFinance[];
  statuses: OverviewBucketRow[];
  campuses: OverviewBucketRow[];
  channels: OverviewBucketRow[];
  payments: OverviewPaymentBucketRow[];
  days: OverviewBucketRow[];
  option_rows: OverviewOptionAggRow[];
  matrix_cells: OverviewMatrixCell[];
}

export interface OverviewDbProduct {
  product_key: string;
  product_name: string;
}
