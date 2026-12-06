import { describe, expect, it } from "vitest";
import type { OrderStatus } from "@/types/shop/orderStatus";
import type { PaymentMethod, PaymentRecord } from "@/types/shop/payment";
import {
  canTransitionOrderStatus,
  getAllowedOrderStatusTransitions,
  getCancelOrderNotice,
  getLocalizedOrderStatusLabel,
  getOrderEmailKind,
  getOrderProgressSteps,
  getStatusLabel,
  isCashPayment,
  isReservationOrder,
  isSettledOrderStatus,
  isTicketOrder,
  isTicketOrderItem,
} from "@/utils/shop/orderStatusUtils";
import { createMockOrder, createMockOrderItem } from "../../fixtures/shop";

const STATUS_DICT: Record<OrderStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  ready: "Pronto",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

const PAYMENT_DICT: Record<PaymentMethod, string> = {
  cash: "Numerário",
  "sumup-tpa": "TPA",
  sumup: "Cartão",
  "apple-pay": "Apple Pay",
  mbway: "MB WAY",
  other: "Outro",
};

const payment: PaymentRecord = {
  id: 1,
  order_number: "NEI-0001",
  method: "cash",
  amount: 10,
  status: "pending",
  created_at: "2026-03-10T10:00:00.000Z",
} as PaymentRecord;

describe("getAllowedOrderStatusTransitions", () => {
  it.each<[OrderStatus, OrderStatus[]]>([
    ["pending", ["paid", "cancelled"]],
    ["paid", ["ready", "delivered", "cancelled"]],
    ["ready", ["delivered", "cancelled"]],
    ["delivered", []],
    ["cancelled", []],
  ])("merchandise %s → %j", (status, expected) => {
    expect(getAllowedOrderStatusTransitions(status)).toEqual(expected);
  });

  it.each<[OrderStatus, OrderStatus[]]>([
    ["pending", ["paid", "cancelled"]],
    ["paid", ["cancelled"]],
    ["ready", []],
    ["delivered", []],
    ["cancelled", []],
  ])("ticket %s → %j", (status, expected) => {
    expect(getAllowedOrderStatusTransitions(status, true)).toEqual(expected);
  });
});

describe("canTransitionOrderStatus", () => {
  it.each<[OrderStatus, OrderStatus, boolean, boolean]>([
    ["pending", "paid", false, true],
    ["paid", "delivered", false, true],
    ["ready", "delivered", false, true],
    ["pending", "ready", false, false],
    ["delivered", "pending", false, false],
    ["cancelled", "paid", false, false],
    ["paid", "pending", false, false],
    ["paid", "ready", true, false],
    ["paid", "cancelled", true, true],
  ])("%s → %s (ticket: %s) is %s", (from, to, isTicket, expected) => {
    expect(canTransitionOrderStatus(from, to, isTicket)).toBe(expected);
  });
});

describe("getOrderProgressSteps", () => {
  it("shows two steps for tickets and four otherwise", () => {
    expect(getOrderProgressSteps(true)).toEqual(["pending", "paid"]);
    expect(getOrderProgressSteps()).toEqual(["pending", "paid", "ready", "delivered"]);
  });
});

describe("ticket detection", () => {
  it.each([
    [{ product_type: "event_ticket" }, true],
    [{ event_id: "evt" }, true],
    [{ event_hook: "aoc" }, true],
    [{ product_type: "merchandise", event_id: null, event_hook: "" }, false],
  ])("isTicketOrderItem(%j) is %s", (item, expected) => {
    expect(isTicketOrderItem(item)).toBe(expected);
  });

  it("flags an order with any ticket item", () => {
    expect(isTicketOrder({})).toBe(false);
    expect(isTicketOrder({ items: [] })).toBe(false);
    expect(isTicketOrder({ items: [{ product_type: "merchandise" }, { event_id: "evt" }] })).toBe(
      true
    );
  });
});

describe("status predicates", () => {
  it("treats a pending order with no payments as a reservation", () => {
    expect(isReservationOrder({ status: "pending" })).toBe(true);
    expect(isReservationOrder({ status: "pending", payments: [] })).toBe(true);
    expect(isReservationOrder({ status: "pending", payments: [payment] })).toBe(false);
    expect(isReservationOrder({ status: "paid" })).toBe(false);
  });

  it.each<[OrderStatus, boolean]>([
    ["paid", true],
    ["ready", true],
    ["delivered", true],
    ["pending", false],
    ["cancelled", false],
  ])("isSettledOrderStatus(%s) is %s", (status, expected) => {
    expect(isSettledOrderStatus(status)).toBe(expected);
  });

  it("detects cash payments", () => {
    expect(isCashPayment("cash")).toBe(true);
    expect(isCashPayment("mbway")).toBe(false);
    expect(isCashPayment(null)).toBe(false);
  });
});

describe("status labels", () => {
  it("uses the ticket label only for paid tickets", () => {
    const opts = { isTicket: true, ticketConfirmedLabel: "Confirmado" };
    expect(getStatusLabel("paid", STATUS_DICT, opts)).toBe("Confirmado");
    expect(getStatusLabel("pending", STATUS_DICT, opts)).toBe("Pendente");
    expect(getStatusLabel("paid", STATUS_DICT)).toBe("Pago");
  });

  it("prefers the delivery date, then the ticket label, then the status", () => {
    const dict = {
      status: STATUS_DICT,
      delivered_on: "Entregue a {date}",
      ticket_confirmed: "Bilhete confirmado",
    };
    const ticketItem = createMockOrderItem({ product_type: "event_ticket" });

    expect(
      getLocalizedOrderStatusLabel(
        createMockOrder({ status: "delivered", delivered_at: "2026-03-10T10:00:00.000Z" }),
        dict
      )
    ).toMatch(/^Entregue a \S+/);
    expect(
      getLocalizedOrderStatusLabel(createMockOrder({ status: "paid", items: [ticketItem] }), dict)
    ).toBe("Bilhete confirmado");
    expect(getLocalizedOrderStatusLabel(createMockOrder({ status: "paid" }), dict)).toBe("Pago");
    expect(
      getLocalizedOrderStatusLabel(
        createMockOrder({ status: "delivered", delivered_at: "2026-03-10T10:00:00.000Z" }),
        { status: STATUS_DICT }
      )
    ).toBe("Entregue");
  });
});

describe("getOrderEmailKind", () => {
  it("maps delivered and auto-cancelled orders to their email kinds", () => {
    expect(getOrderEmailKind({ status: "delivered" })).toBe("paid");
    expect(getOrderEmailKind({ status: "cancelled", updated_by: "system-expiry" })).toBe(
      "auto_cancelled"
    );
    expect(getOrderEmailKind({ status: "cancelled", updated_by: "ist1123" })).toBe("cancelled");
    expect(getOrderEmailKind({ status: "ready" })).toBe("ready");
  });
});

describe("getCancelOrderNotice", () => {
  const dict = {
    payment_methods: PAYMENT_DICT,
    cancel_refund_reminder: "Reembolso via {methods}.",
    cancel_on_demand_ready_warning: "Artigo já produzido.",
  };

  it("returns null when nothing has been paid", () => {
    expect(getCancelOrderNotice([createMockOrder(), createMockOrder()], dict)).toBeNull();
  });

  it("lists each refund method once", () => {
    const orders = [
      createMockOrder({ status: "paid", total_amount: 10, payment_method: "mbway" }),
      createMockOrder({ status: "ready", total_amount: 5, payment_method: "cash" }),
      createMockOrder({ status: "paid", total_amount: 2, payment_method: "mbway" }),
    ];
    expect(getCancelOrderNotice(orders, dict)).toBe("Reembolso via MB WAY, Numerário.");
  });

  it("falls back to the other method label", () => {
    expect(getCancelOrderNotice([createMockOrder({ status: "paid" })], dict)).toBe(
      "Reembolso via Outro."
    );
  });

  it("warns about produced on-demand items on a free order", () => {
    const order = createMockOrder({
      status: "paid",
      total_amount: 0,
      items: [createMockOrderItem({ status: "ready", stock_type: "on_demand" })],
    });
    expect(getCancelOrderNotice([order], dict)).toBe("Artigo já produzido.");
  });

  it("joins the refund reminder and the on-demand warning", () => {
    const order = createMockOrder({
      status: "ready",
      total_amount: 10,
      payment_method: "cash",
      items: [createMockOrderItem({ status: "ready", stock_type: "on_demand" })],
    });
    expect(getCancelOrderNotice([order], dict)).toBe(
      "Reembolso via Numerário. Artigo já produzido."
    );
  });

  it("returns null for a free order with nothing produced", () => {
    expect(
      getCancelOrderNotice([createMockOrder({ status: "paid", total_amount: 0 })], dict)
    ).toBeNull();
  });
});
