import { differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { ProductType } from "@/types/shop/product";
import {
  ORDER_STATUS_CONFIG,
  type OrderStatus,
  type OrderStatusDict,
} from "@/types/shop/orderStatus";
import type { Order, OrderItem } from "@/types/shop/order";
import type { PaymentMethod } from "@/types/shop/payment";
import { getPaymentLabel } from "@/utils/shop/shopUtils";

const DATE_REG = /^\d{4}-\d{2}-\d{2}$/;

export function isValidPickupDeadline(value: string | null | undefined): value is string {
  return Boolean(value && DATE_REG.test(value) && isValid(parseISO(value)));
}

export function formatPickupDeadline(value: string | null | undefined): string | null {
  return isValidPickupDeadline(value) ? value.split("-").reverse().join("/") : null;
}

export function getReadyItemsWithDeadline(order: Pick<Order, "items">): OrderItem[] {
  return (order.items ?? []).filter(
    (item) => !isTicketOrderItem(item) && item.status === "ready" && Boolean(item.pickup_deadline)
  );
}

export function getEarliestReadyPickupDeadline(order: Pick<Order, "items">): string | null {
  let earliest: string | null = null;
  for (const item of getReadyItemsWithDeadline(order)) {
    if (item.pickup_deadline && (!earliest || item.pickup_deadline < earliest))
      earliest = item.pickup_deadline;
  }
  return earliest;
}

export function getOrderPickupDeadlineSummary(order: Pick<Order, "items">): {
  earliest: string | null;
  isOverdue: boolean;
  isNear: boolean;
} {
  const earliest = getEarliestReadyPickupDeadline(order);
  if (!earliest) return { earliest: null, isOverdue: false, isNear: false };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  const daysLeft = differenceInCalendarDays(parseISO(earliest), parseISO(today));
  return {
    earliest,
    isOverdue: daysLeft < 0,
    isNear: daysLeft >= 0 && daysLeft <= 7,
  };
}

export function getStatusLabel(
  status: OrderStatus,
  dict: Record<OrderStatus, string>,
  options?: { isTicket?: boolean; ticketConfirmedLabel?: string }
): string {
  if (options?.isTicket && status === "paid" && options.ticketConfirmedLabel)
    return options.ticketConfirmedLabel;

  return dict[status];
}

export function isTicketOrderItem(item: {
  product_type?: string | null;
  event_id?: string | null;
  event_hook?: string | null;
}): boolean {
  return (
    item.product_type === ProductType._EVENT_TICKET ||
    Boolean(item.event_id) ||
    Boolean(item.event_hook)
  );
}

export function isTicketOrder(order: {
  items?: Array<{
    product_type?: string | null;
    event_id?: string | null;
    event_hook?: string | null;
  }>;
}): boolean {
  return Boolean(order.items?.some(isTicketOrderItem));
}

export function getOrderProgressSteps(isTicket: boolean = false): readonly OrderStatus[] {
  return isTicket ? ["pending", "paid"] : ["pending", "paid", "ready", "delivered"];
}

export function getAllowedOrderStatusTransitions(
  currentStatus: OrderStatus,
  isTicket: boolean = false
): readonly OrderStatus[] {
  if (isTicket) {
    if (currentStatus === "pending") return ["paid", "cancelled"];
    if (currentStatus === "paid") return ["cancelled"];
    return [];
  }
  return ORDER_STATUS_CONFIG[currentStatus].allowedTransitions;
}

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  targetStatus: OrderStatus,
  isTicket: boolean = false
): boolean {
  return getAllowedOrderStatusTransitions(currentStatus, isTicket).includes(targetStatus);
}

export function isReservationOrder(order: Pick<Order, "status" | "payments">): boolean {
  return order.status === "pending" && (!order.payments || order.payments.length === 0);
}

export function isSettledOrderStatus(status: OrderStatus): boolean {
  return status === "paid" || status === "ready" || status === "delivered";
}

export function isCashPayment(method: string | null | undefined): boolean {
  return method === "cash";
}

export function getLocalizedOrderStatusLabel(order: Order, dict: OrderStatusDict): string {
  if (order.delivered_at && dict.delivered_on)
    return dict.delivered_on.replace("{date}", new Date(order.delivered_at).toLocaleDateString());

  if (isTicketOrder(order) && order.status === "paid" && dict.ticket_confirmed)
    return dict.ticket_confirmed;

  return dict.status[order.status];
}

export function getOrderEmailKind(order: Pick<Order, "status" | "updated_by">) {
  if (order.status === "delivered") return "paid";
  if (order.status === "cancelled" && order.updated_by === "system-expiry") return "auto_cancelled";
  return order.status;
}

export interface CancelOrderNoticeDict {
  payment_methods: Record<PaymentMethod, string>;
  cancel_refund_reminder: string;
  cancel_on_demand_ready_warning: string;
}

export function getCancelOrderNotice(
  orders: ReadonlyArray<Pick<Order, "status" | "total_amount" | "payment_method" | "items">>,
  dict: CancelOrderNoticeDict
): string | null {
  const settled = orders.filter((order) => order.status === "paid" || order.status === "ready");
  if (settled.length === 0) return null;

  const refundable = settled.filter((order) => Number(order.total_amount) > 0);
  const notices: string[] = [];

  if (refundable.length > 0) {
    const methods = [
      ...new Set(
        refundable.map((order) =>
          getPaymentLabel(order.payment_method ?? "other", dict.payment_methods)
        )
      ),
    ];
    notices.push(dict.cancel_refund_reminder.replace("{methods}", methods.join(", ")));
  }

  const hasReadyOnDemand = settled.some((order) =>
    order.items.some((item) => item.status === "ready" && item.stock_type === "on_demand")
  );
  if (hasReadyOnDemand) notices.push(dict.cancel_on_demand_ready_warning);

  return notices.length > 0 ? notices.join(" ") : null;
}
