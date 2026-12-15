import type { CheckoutSessionData } from "@/types/redis";
import type { OrderSource } from "@/types/shop/order";
import { parseDbNumeric } from "@/utils/shop/moneyUtils";

export const PAYMENT_METHODS = [
  "cash",
  "sumup-tpa",
  "sumup",
  "apple-pay",
  "mbway",
  "other",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const isPaymentMethod = (value: unknown): value is PaymentMethod =>
  typeof value === "string" && (PAYMENT_METHODS as readonly string[]).includes(value);

/**
 * Provider fees charged per payment, used to estimate the shop's profit.
 * fee = (amount * rate + fixed) * (1 + vat) - vat of the payment provider
 */
export const PAYMENT_FEES: Record<PaymentMethod, { rate: number; fixed: number; vat: number }> = {
  cash: { rate: 0, fixed: 0, vat: 0 },
  "sumup-tpa": { rate: 0.015, fixed: 0, vat: 0 },
  sumup: { rate: 0.0275, fixed: 0, vat: 0 },
  "apple-pay": { rate: 0.0275, fixed: 0, vat: 0 },
  mbway: { rate: 0.007, fixed: 0.07, vat: 0.23 },
  other: { rate: 0, fixed: 0, vat: 0 },
};

/**
 * Provider-independent payment methods persisted by PostgreSQL.
 */
export const DB_PAYMENT_METHODS = [
  "cash",
  "tpa",
  "card-online",
  "instant-transfer",
  "other",
] as const;

export type DbPaymentMethod = (typeof DB_PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_TO_DB = {
  cash: "cash",
  "sumup-tpa": "tpa",
  sumup: "card-online",
  "apple-pay": "card-online",
  mbway: "instant-transfer",
  other: "other",
} as const satisfies Record<PaymentMethod, DbPaymentMethod>;

export const DB_PAYMENT_METHOD_TO_APP = {
  cash: "cash",
  tpa: "sumup-tpa",
  "card-online": "sumup",
  "instant-transfer": "mbway",
  other: "other",
} as const satisfies Record<DbPaymentMethod, PaymentMethod>;

export function toDbPaymentMethod(method: PaymentMethod): DbPaymentMethod {
  return PAYMENT_METHOD_TO_DB[method];
}

export function fromDbPaymentMethod(method: DbPaymentMethod): PaymentMethod {
  return DB_PAYMENT_METHOD_TO_APP[method];
}

export const DB_PAYMENT_FEE_RULES = Object.fromEntries(
  DB_PAYMENT_METHODS.map((dbMethod) => [dbMethod, PAYMENT_FEES[fromDbPaymentMethod(dbMethod)]])
);

/**
 * "In-person" option is not a payment method but a state
 * */
export const RESERVATION = "reservation" as const;
export type CheckoutChoice = PaymentMethod | typeof RESERVATION;

export const ONLINE_PAYMENT_METHODS = [
  "sumup",
  "apple-pay",
  "mbway",
] as const satisfies ReadonlyArray<PaymentMethod>;

export const POS_PAYMENT_METHODS = [
  "cash",
  "sumup-tpa",
  "mbway",
  "other",
] as const satisfies ReadonlyArray<PaymentMethod>;

export const POS_PAYMENT_VERIFIED_BY: Record<(typeof POS_PAYMENT_METHODS)[number], string | null> =
  {
    cash: null,
    other: null,
    "sumup-tpa": "sumup-reader-poll",
    mbway: "ifthenpay-poll",
  };

export const FAST_POS_PAYMENT_METHODS = [
  "cash",
  "sumup-tpa",
  "mbway",
] as const satisfies ReadonlyArray<PaymentMethod>;

/**
 * Purchase channel owns the payment methods that can be used in it
 */
export const PAYMENT_METHODS_BY_CHANNEL = {
  web: ONLINE_PAYMENT_METHODS,
  pos: POS_PAYMENT_METHODS,
  "fast-pos": FAST_POS_PAYMENT_METHODS,
} as const satisfies Record<OrderSource, ReadonlyArray<PaymentMethod>>;

export function isPaymentMethodAllowedForChannel(
  channel: OrderSource,
  method: PaymentMethod
): boolean {
  const allowed: ReadonlyArray<PaymentMethod> = PAYMENT_METHODS_BY_CHANNEL[channel];
  return allowed.includes(method);
}

export type PaymentStatus = "pending" | "successful" | "failed" | "refunded";

export interface PaymentRecord {
  id: number;
  order_number: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  reference?: string | null;
  paid_at?: string | null;
  received_by?: string | null;
  verified_by?: string | null;
  shift_id?: string | null;
  created_at: string;
}

export interface dbPayment {
  id: number;
  order_number: string;
  method: DbPaymentMethod;
  amount: string | number;
  status: string;
  reference: string | null;
  paid_at: string | null;
  received_by: string | null;
  verified_by?: string | null;
  shift_id: string | null;
  created_at: string;
}

export interface PaymentEventPayload {
  status: string;
  orderNumber?: string;
  requestId?: string;
  clientTransactionId?: string;
  message?: string;
  raw?: unknown;
}

export interface PaymentTarget {
  orderNumber: string;
  orderNumbers: string[];
  totalAmount: number;
  description: string;
  customerEmail?: string;
  redisSession?: CheckoutSessionData;
}

export type ResolvePaymentTargetResult = PaymentTarget | { error: string; statusCode: number };

export function mapdbPaymentToPayment(row: dbPayment): PaymentRecord {
  return {
    id: row.id,
    order_number: row.order_number,
    method: fromDbPaymentMethod(row.method),
    amount: parseDbNumeric(row.amount),
    status: row.status as PaymentStatus,
    reference: row.reference ?? null,
    paid_at: row.paid_at ?? null,
    received_by: row.received_by ?? null,
    verified_by: row.verified_by ?? null,
    shift_id: row.shift_id ?? null,
    created_at: row.created_at,
  };
}
