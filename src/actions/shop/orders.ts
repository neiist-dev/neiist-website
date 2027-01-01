"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requirePermission, requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/security/permissions";
import {
  getAllOrders,
  getOrderByNumber,
  getOrderByNumberNoCache,
  getProductNoCache,
  setOrderItemStatus,
  setOrderItemsStatusBatch,
  updateOrderItemsPickupDeadline,
  cancelOrder,
  updateOrder,
} from "@/lib/db/repositories/shop.repository";
import { cancelPickupReminder, schedulePickupReminder } from "@/lib/redis/queue";
import { getActivityByIdNoCache, getUserEventTicket } from "@/lib/db/repositories/event.repository";
import { getCheckoutSession } from "@/lib/redis/sessions";
import { Order } from "@/types/shop/order";
import { OrderStatus } from "@/types/shop/orderStatus";
import {
  PaymentMethod,
  POS_PAYMENT_VERIFIED_BY,
  isPaymentMethodAllowedForChannel,
} from "@/types/shop/payment";
import { sendEmail } from "@/lib/email";
import {
  getAutoCancelledOrderEmailTemplate,
  getPaidOrderEmailTemplate,
  getPendingOrderEmailTemplate,
  getPickupDeadlineEmailTemplate,
  getStatusUpdateOrderEmailTemplate,
} from "@/lib/email/templates/shop";
import { interpolateEmailVariables, renderEmailMarkdownToHtml } from "@/lib/email/baseEmail";
import {
  canTransitionOrderStatus,
  formatPickupDeadline,
  getEarliestReadyPickupDeadline,
  getOrderEmailKind,
  getReadyItemsWithDeadline,
  getStatusLabel,
  isTicketOrder,
  isTicketOrderItem,
  isValidPickupDeadline,
} from "@/utils/shop/orderStatusUtils";
import { formatCampus } from "@/utils/shop/shopUtils";
import {
  computeReservationExpiryMs,
  finalizePaidOrders,
  sendTicketCancelledEmails,
} from "@/lib/shop/orders";
import { defaultLocale, isValidLocale } from "@/i18n/i18n-config";
import { getDictionary } from "@/i18n/dictionaries";

export async function getAllOrdersAction(): Promise<Order[]> {
  const session = await requirePermission("orders:read");
  const orders = await getAllOrders();
  const canReadCustomer = hasPermission(session.user, "orders:read_customer");
  if (!canReadCustomer)
    return orders.map((order) => ({
      ...order,
      customer_email: undefined,
      customer_phone: undefined,
      customer_nif: undefined,
    }));

  return orders;
}

export interface OrderActionResult {
  order: Order;
  emailFailed?: boolean;
}

function revalidateOrderPaths(orderNumber: string): void {
  revalidateTag("orders", "max");
  revalidateTag(`order-${orderNumber}`, "max");
  revalidatePath("/orders");
  revalidatePath("/[locale]/orders", "page");
  revalidatePath("/my-orders");
  revalidatePath("/[locale]/my-orders", "page");
}

async function syncPickupReminders(
  orderNumber: string,
  itemIds: number[],
  pickupDeadlineIso: string | null
): Promise<void> {
  for (const itemId of itemIds) {
    try {
      if (pickupDeadlineIso) await schedulePickupReminder(orderNumber, itemId, pickupDeadlineIso);
      else await cancelPickupReminder(orderNumber, itemId);
    } catch (err) {
      console.warn(`[orders] Failed to sync pickup reminder for ${orderNumber}#${itemId}:`, err);
    }
  }
}

async function sendOrderReadyEmail(
  order: Order,
  readyItems: Order["items"],
  pickupDeadlineIso: string
): Promise<boolean> {
  if (!order.customer_email) return false;

  const orderLocale = isValidLocale(order.locale) ? order.locale : defaultLocale;
  const ordersTableDict = getDictionary(orderLocale).orders_table;
  const readyLabel = getStatusLabel("ready", ordersTableDict.status);
  const orderPrefix = orderLocale === "en" ? "Order" : "Encomenda";
  const subject = `${orderPrefix} ${order.order_number} - ${readyLabel}`;
  const html = getStatusUpdateOrderEmailTemplate(
    order.order_number,
    order.customer_name,
    "ready",
    readyLabel,
    order.campus ?? undefined,
    pickupDeadlineIso,
    orderLocale,
    readyItems
  );
  const sent = await sendEmail({ to: order.customer_email, subject, html }).catch(() => false);
  return !sent;
}

export async function setOrderStatusAction(
  orderNumber: string,
  nextStatus: OrderStatus,
  options?: { pickupDeadline?: string }
): Promise<OrderActionResult> {
  const session = await requireUser();
  const user = session.user;
  const canWrite = hasPermission(user, "orders:write");
  const canOverride = hasPermission(user, "orders:override");
  const canDeliver = hasPermission(user, "orders:deliver");

  const order = await getOrderByNumber(orderNumber);
  if (!order) throw new Error("Order not found");

  if (nextStatus === "paid") throw new Error("Use settlePosOrderAction to mark order as paid");

  if (nextStatus === "cancelled") {
    await cancelOrderAction(orderNumber);
    const cancelledOrder = await getOrderByNumber(orderNumber);
    if (!cancelledOrder) throw new Error("Failed to cancel order");
    return { order: cancelledOrder };
  }

  if (!canTransitionOrderStatus(order.status, nextStatus, isTicketOrder(order))) {
    if (!canOverride)
      throw new Error(`Cannot transition order from ${order.status} to ${nextStatus}`);
  }

  if (nextStatus === "delivered") {
    if (!canDeliver && !canWrite) throw new Error("Forbidden: orders:deliver required");
  } else if (!canWrite) {
    throw new Error("Forbidden: orders:write required");
  }

  let pickupDeadline: string | null = null;
  if (nextStatus === "ready") {
    if (isTicketOrder(order)) throw new Error("Ticket orders cannot be marked ready for pickup");
    const resolved = options?.pickupDeadline?.trim() ?? null;
    if (!isValidPickupDeadline(resolved))
      throw new Error("Pickup deadline is required to mark order as ready");
    pickupDeadline = resolved;
  }

  const targetItems =
    nextStatus === "ready"
      ? order.items.filter(
          (item) =>
            !isTicketOrderItem(item) &&
            item.status !== "cancelled" &&
            item.status !== "delivered" &&
            item.status !== "ready"
        )
      : order.items.filter((item) => item.status !== "cancelled" && item.status !== "delivered");

  const itemIds = targetItems
    .map((item) => item.id)
    .filter((id): id is number => typeof id === "number");

  if (nextStatus === "ready" && itemIds.length === 0)
    throw new Error("No eligible items to mark as ready");

  if (itemIds.length > 0)
    await setOrderItemsStatusBatch(itemIds, nextStatus, user.istid, canOverride, pickupDeadline);

  const updated = await getOrderByNumber(order.order_number);
  if (!updated) throw new Error("Failed to update order status");

  if (nextStatus === "ready" && pickupDeadline) {
    await syncPickupReminders(updated.order_number, itemIds, pickupDeadline);
  } else if (nextStatus === "delivered") {
    await syncPickupReminders(updated.order_number, itemIds, null);
  }

  let emailFailed = false;
  if (nextStatus === "ready" && pickupDeadline) {
    emailFailed = await sendOrderReadyEmail(updated, targetItems, pickupDeadline);
  } else if (updated.customer_email) {
    const orderLocale = isValidLocale(updated.locale) ? updated.locale : defaultLocale;
    const ordersTableDict = getDictionary(orderLocale).orders_table;
    const statusLabel = getStatusLabel(updated.status, ordersTableDict.status, {
      isTicket: isTicketOrder(updated),
      ticketConfirmedLabel: ordersTableDict.ticket_confirmed,
    });
    const orderPrefix = orderLocale === "en" ? "Order" : "Encomenda";
    const subject = `${orderPrefix} ${updated.order_number} - ${statusLabel}`;
    const html = getStatusUpdateOrderEmailTemplate(
      updated.order_number,
      updated.customer_name,
      updated.status,
      statusLabel,
      updated.campus ?? undefined,
      undefined,
      orderLocale
    );
    const sent = await sendEmail({
      to: updated.customer_email,
      subject,
      html,
    }).catch(() => false);
    emailFailed = !sent;
  }

  revalidateOrderPaths(updated.order_number);
  return { order: updated, emailFailed };
}

export async function updateOrderAction(
  orderNumber: string,
  updates: Record<string, unknown>
): Promise<Order> {
  const session = await requirePermission("orders:write");
  const { user } = session;

  const order = await getOrderByNumber(orderNumber);
  if (!order) throw new Error("Order not found");

  const allowedFields = ["notes", "campus", "nif"];

  const filteredUpdates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) filteredUpdates[key] = updates[key];
  }

  if (updates.customer_nif !== undefined) filteredUpdates.nif = updates.customer_nif;

  if (!order.user_istid) {
    for (const guestKey of ["customer_name", "customer_email", "customer_phone"] as const) {
      if (updates[guestKey] !== undefined) filteredUpdates[guestKey] = updates[guestKey];
    }
  }

  if (Object.keys(filteredUpdates).length === 0) throw new Error("No updatable fields provided");

  const updated = await updateOrder(order.order_number, filteredUpdates, false, user.istid);
  if (!updated) throw new Error("Failed to update order");

  revalidateOrderPaths(updated.order_number);
  return updated;
}

export async function updateOrderItemsPickupDeadlineAction(payload: {
  orderNumber: string;
  itemIds?: number[];
  pickupDeadline: string;
}): Promise<{ order: Order; updatedCount: number; emailFailed?: boolean }> {
  const session = await requirePermission("orders:write");
  const pickupDeadline = payload.pickupDeadline.trim();
  if (!isValidPickupDeadline(pickupDeadline)) throw new Error("Invalid pickup deadline");

  const order = await getOrderByNumber(payload.orderNumber);
  if (!order) throw new Error("Order not found");

  const itemIdFilter = payload.itemIds ? new Set(payload.itemIds) : null;
  const readyItems = order.items.filter(
    (item) =>
      !isTicketOrderItem(item) &&
      item.status === "ready" &&
      typeof item.id === "number" &&
      (!itemIdFilter || itemIdFilter.has(item.id))
  );

  if (readyItems.length === 0)
    throw new Error("Only ready items can have their pickup deadline updated");

  const changedItems = readyItems.filter((item) => item.pickup_deadline !== pickupDeadline);

  if (changedItems.length === 0) return { order, updatedCount: 0 };

  const changedIds = changedItems
    .map((item) => item.id)
    .filter((id): id is number => typeof id === "number");

  await updateOrderItemsPickupDeadline(changedIds, pickupDeadline, session.user.istid);

  const updated = await getOrderByNumber(order.order_number);
  if (!updated) throw new Error("Failed to reload order after deadline update");

  await syncPickupReminders(updated.order_number, changedIds, pickupDeadline);

  let emailFailed = false;
  if (updated.customer_email) {
    const orderLocale = isValidLocale(updated.locale) ? updated.locale : defaultLocale;
    const formattedDate = formatPickupDeadline(pickupDeadline) ?? pickupDeadline;
    const subject =
      orderLocale === "en"
        ? `Order ${updated.order_number} - Pickup Deadline Updated (${formattedDate})`
        : `Encomenda ${updated.order_number} - Prazo Limite Atualizado (${formattedDate})`;
    const html = getPickupDeadlineEmailTemplate({
      kind: "updated",
      orderNumber: updated.order_number,
      customerName: updated.customer_name,
      items: changedItems,
      campus: updated.campus ?? undefined,
      pickupDeadline,
      locale: orderLocale,
    });
    const sent = await sendEmail({
      to: updated.customer_email,
      subject,
      html,
    }).catch(() => false);
    emailFailed = !sent;
  }

  revalidateOrderPaths(updated.order_number);
  return { order: updated, updatedCount: changedIds.length, emailFailed };
}

export async function cancelOrderAction(orderNumber: string): Promise<boolean> {
  const session = await requireUser();
  const user = session.user;
  const canWrite = hasPermission(user, "orders:write");
  const canDelete = hasPermission(user, "orders:delete");
  const canPos = hasPermission(user, "pos:access");

  const order = await getOrderByNumber(orderNumber);
  if (!order) throw new Error("Order not found");

  if (order.status === "cancelled") throw new Error("Order is already cancelled");
  if (order.status === "delivered") throw new Error("Cannot cancel a delivered order");

  const isOwner = order.user_istid === user.istid;
  const isFreeTicket = isTicketOrder(order) && order.total_amount === 0 && order.status === "paid";
  const isOwnerFreeTicket = isOwner && isFreeTicket;

  if (order.status !== "pending") {
    if (!canDelete && !isOwnerFreeTicket)
      throw new Error("Forbidden: orders:delete required to cancel a non-pending order");

    if (isOwnerFreeTicket && !canDelete) {
      const ticketItem = order.items?.find(isTicketOrderItem);
      const eventId = ticketItem?.event_id;
      if (eventId) {
        const [ticket, product, activity] = await Promise.all([
          getUserEventTicket(eventId, user.istid),
          ticketItem.product_id ? getProductNoCache(ticketItem.product_id) : Promise.resolve(null),
          getActivityByIdNoCache(eventId),
        ]);
        if (ticket?.checked_in_at)
          throw new Error("Não é possível cancelar um bilhete após o check-in.");

        const cutoff = product?.order_deadline ?? activity?.start;
        if (cutoff && new Date() > new Date(cutoff))
          throw new Error("O prazo para cancelar esta inscrição já terminou.");
      }
    }
  } else {
    if (!canWrite && !canDelete && !canPos && !isOwner)
      throw new Error("Forbidden: orders:write, orders:delete, or pos:access required");
  }

  await cancelOrder(orderNumber, user.istid);
  const itemIds = order.items
    .map((item) => item.id)
    .filter((id): id is number => typeof id === "number");
  await syncPickupReminders(orderNumber, itemIds, null);
  if (isFreeTicket) sendTicketCancelledEmails(order);
  revalidateTag("orders", "max");
  revalidateTag(`order-${orderNumber}`, "max");
  revalidateTag("activities", "max");
  revalidatePath("/[locale]/orders", "page");
  revalidatePath("/[locale]/my-orders", "page");
  revalidatePath("/[locale]/activities", "page");
  return true;
}

export async function setOrderItemStatusAction(
  orderItemId: number,
  status: OrderStatus,
  options?: { pickupDeadline?: string }
): Promise<OrderActionResult | null> {
  if (status === "paid") throw new Error("Use settlePosOrderAction to mark order as paid");
  if (status === "cancelled") throw new Error("Use cancelOrderAction to cancel an order");

  const session = await requireUser();
  const canWrite = hasPermission(session.user, "orders:write");
  const canDeliver = hasPermission(session.user, "orders:deliver");

  let pickupDeadline: string | null = null;
  if (status === "delivered") {
    if (!canDeliver && !canWrite) throw new Error("Forbidden: orders:deliver required");
  } else {
    if (!canWrite) throw new Error("Forbidden: orders:write required");
    if (status === "ready") {
      const resolved = options?.pickupDeadline?.trim() ?? null;
      if (!isValidPickupDeadline(resolved))
        throw new Error("Pickup deadline is required to mark item as ready");
      pickupDeadline = resolved;
    }
  }

  const canOverride = hasPermission(session.user, "orders:override");
  const updatedOrder = await setOrderItemStatus(
    orderItemId,
    status,
    session.user.istid,
    canOverride,
    pickupDeadline
  );
  if (!updatedOrder) return null;

  let emailFailed = false;

  if (status === "ready" && pickupDeadline) {
    await syncPickupReminders(updatedOrder.order_number, [orderItemId], pickupDeadline);
    const readyItem = updatedOrder.items.find((item) => item.id === orderItemId);
    if (readyItem)
      emailFailed = await sendOrderReadyEmail(updatedOrder, [readyItem], pickupDeadline);
  } else if (status === "delivered") {
    await syncPickupReminders(updatedOrder.order_number, [orderItemId], null);
  }

  revalidateOrderPaths(updatedOrder.order_number);
  return { order: updatedOrder, emailFailed };
}

export async function batchSetOrderItemsStatusAction(
  orderNumber: string,
  deliveredItemIds: number[]
): Promise<{ success: boolean; count: number }> {
  const session = await requireUser();
  const canDeliver = hasPermission(session.user, "orders:deliver");
  const canWrite = hasPermission(session.user, "orders:write");
  if (!canDeliver && !canWrite)
    throw new Error("Forbidden: orders:deliver or orders:write required");

  const order = await getOrderByNumberNoCache(orderNumber);
  if (!order) throw new Error("Order not found");

  const validIds = new Set(
    order.items.map((i) => i.id).filter((id): id is number => typeof id === "number")
  );
  if (deliveredItemIds.some((id) => !validIds.has(id)))
    throw new Error("Invalid order item ID for this order");

  await setOrderItemsStatusBatch(deliveredItemIds, "delivered", session.user.istid);
  await syncPickupReminders(orderNumber, deliveredItemIds, null);
  revalidateOrderPaths(orderNumber);
  return { success: true, count: deliveredItemIds.length };
}

export async function resendOrderEmailAction(orderNumber: string): Promise<{ success: boolean }> {
  await requirePermission("orders:write");
  const order = await getOrderByNumber(orderNumber);
  if (!order) throw new Error("Order not found");
  if (!order.customer_email) throw new Error("Cliente não possui email associado");

  const orderLocale = isValidLocale(order.locale) ? order.locale : defaultLocale;
  const ordersTableDict = getDictionary(orderLocale).orders_table;
  const orderPrefix = orderLocale === "en" ? "Order" : "Encomenda";
  const customerName = order.customer_name;
  const statusLabel = getStatusLabel(order.status, ordersTableDict.status, {
    isTicket: isTicketOrder(order),
    ticketConfirmedLabel: ordersTableDict.ticket_confirmed,
  });
  let subject = `${orderPrefix} ${order.order_number} - ${statusLabel}`;
  let html: string;

  const emailKind = getOrderEmailKind(order);

  if (emailKind === "paid") {
    subject =
      orderLocale === "en"
        ? `Order ${order.order_number} - Payment Confirmed`
        : `Encomenda ${order.order_number} - Pagamento Confirmado`;
    html = getPaidOrderEmailTemplate(
      order.order_number,
      customerName,
      order.items,
      Number(order.total_amount),
      order.campus ?? undefined,
      order.payment_method ?? undefined,
      order.payment_reference ?? undefined,
      isTicketOrder(order),
      orderLocale
    );
  } else if (emailKind === "pending") {
    const { customDeadlineIso } = await computeReservationExpiryMs(order);
    subject =
      orderLocale === "en"
        ? `Order ${order.order_number} - Awaiting Payment`
        : `Encomenda ${order.order_number} - Aguardar Pagamento`;
    html = getPendingOrderEmailTemplate(
      order.order_number,
      customerName,
      order.items,
      Number(order.total_amount),
      order.campus ?? undefined,
      order.payment_method ?? undefined,
      customDeadlineIso,
      undefined,
      isTicketOrder(order),
      orderLocale
    );
  } else if (emailKind === "auto_cancelled") {
    subject =
      orderLocale === "en"
        ? `Order ${order.order_number} - Cancelled due to expiration`
        : `Encomenda ${order.order_number} - Cancelada por expiração`;
    html = getAutoCancelledOrderEmailTemplate(
      order.order_number,
      customerName,
      order.campus ?? undefined,
      orderLocale
    );
  } else {
    const readyItems = getReadyItemsWithDeadline(order);
    const earliestDeadline = getEarliestReadyPickupDeadline(order);
    html = getStatusUpdateOrderEmailTemplate(
      order.order_number,
      customerName,
      order.status,
      statusLabel,
      order.campus ?? undefined,
      earliestDeadline ?? undefined,
      orderLocale,
      order.status === "ready" ? readyItems : undefined
    );
  }

  const sent = await sendEmail({ to: order.customer_email, subject, html });
  return { success: Boolean(sent) };
}

export async function retryOrderEventHookAction(orderNumber: string): Promise<{
  success: boolean;
  message: string;
  processed: Array<{ item_id?: number; event_id: string; success: boolean }>;
}> {
  await requirePermission("orders:write");
  const order = await getOrderByNumber(orderNumber);
  if (!order) throw new Error("Order not found");
  if (!order.user_istid) throw new Error("Encomenda não possui IST ID de aluno associado");
  if (order.status === "cancelled" || order.status === "pending")
    throw new Error("Apenas encomendas pagas podem reprocessar bilhetes");

  const ticketItems = (order.items || []).filter(
    (item) => Boolean(item.event_id) && item.status !== "cancelled"
  );
  if (ticketItems.length === 0) throw new Error("A encomenda não contém bilhetes de evento ativos");

  const { executeEventTicketHook } = await import("@/lib/shop/orders");
  const results = [];
  for (const item of ticketItems) {
    if (item.event_id) {
      await executeEventTicketHook({
        type: "event_hook",
        order_number: order.order_number,
        event_id: item.event_id,
        user_istid: order.user_istid,
      });
      results.push({
        item_id: item.id,
        event_id: item.event_id,
        success: true,
      });
    }
  }

  if (results.length > 0) revalidateTag("activities", "max");

  return {
    success: true,
    message: `Hook de evento reprocessado com sucesso para ${results.length} bilhete(s)`,
    processed: results,
  };
}

export async function settlePosOrderAction(payload: {
  orderNumber: string;
  paymentReference?: string | null;
  paymentMethod: PaymentMethod;
  shiftId?: string | null;
}): Promise<Order> {
  const res = await settlePosOrdersBatchAction({
    orderNumbers: [payload.orderNumber],
    paymentReference: payload.paymentReference,
    paymentMethod: payload.paymentMethod,
    shiftId: payload.shiftId,
  });

  const updated = res.orders?.[0] ?? (await getOrderByNumber(payload.orderNumber));
  if (!updated) throw new Error("Order not found after settlement");
  return updated;
}

export async function settlePosOrdersBatchAction(payload: {
  orderNumbers: string[];
  paymentReference?: string | null;
  paymentMethod: PaymentMethod;
  shiftId?: string | null;
}): Promise<{ success: boolean; orders: Order[] }> {
  const session = await requireUser();
  const canWrite = hasPermission(session.user, "orders:write");
  const canPos = hasPermission(session.user, "pos:access");
  if (!canWrite && !canPos) throw new Error("Forbidden: orders:write or pos:access required");

  if (!isPaymentMethodAllowedForChannel("pos", payload.paymentMethod))
    throw new Error("Invalid payment method for POS");

  if (payload.paymentMethod === "other" && !hasPermission(session.user, "orders:override")) {
    const totals = await Promise.all(
      payload.orderNumbers.map(async (num) => {
        const cs = await getCheckoutSession(num);
        if (cs) return Number(cs.total_amount);
        const ord = await getOrderByNumberNoCache(num);
        return ord ? Number(ord.total_amount) : null;
      })
    );
    if (totals.some((t) => t === null || t > 0))
      throw new Error("Forbidden: orders:override required for 'other' payment method");
  }

  if (payload.paymentMethod === "sumup-tpa" || payload.paymentMethod === "mbway")
    throw new Error("Electronic payments are settled exclusively via provider confirmation");

  const result = await finalizePaidOrders({
    orderNumbers: payload.orderNumbers,
    paymentReference: payload.paymentReference,
    receivedBy: session.user.istid,
    verifiedBy:
      POS_PAYMENT_VERIFIED_BY[payload.paymentMethod as keyof typeof POS_PAYMENT_VERIFIED_BY] ??
      null,
    paymentMethod: payload.paymentMethod,
    shiftId: payload.shiftId ?? null,
  });

  if (!result.success) throw new Error(result.error || "Failed to settle batch POS orders");

  revalidateTag("orders", "max");
  for (const num of payload.orderNumbers) {
    revalidateTag(`order-${num}`, "max");
  }
  revalidatePath("/orders");
  revalidatePath("/[locale]/orders", "page");
  revalidatePath("/my-orders");
  revalidatePath("/[locale]/my-orders", "page");
  return { success: true, orders: result.orders || [] };
}

export async function sendCustomOrderEmailAction(payload: {
  orderNumbers: string[];
  subject: string;
  body: string;
}): Promise<{
  success: boolean;
  sentCount: number;
  skippedNoEmailCount: number;
  failedCount: number;
}> {
  await requirePermission("orders:write");

  let sentCount = 0;
  let skippedNoEmailCount = 0;
  let failedCount = 0;
  const uniqueOrderNumbers = [...new Set(payload.orderNumbers)];

  for (const orderNum of uniqueOrderNumbers) {
    const order = await getOrderByNumber(orderNum);
    if (!order || !order.customer_email) {
      skippedNoEmailCount++;
      continue;
    }

    const orderLocale = isValidLocale(order.locale) ? order.locale : defaultLocale;
    const ordersTableDict = getDictionary(orderLocale).orders_table;
    const localizedStatus = getStatusLabel(order.status, ordersTableDict.status, {
      isTicket: isTicketOrder(order),
      ticketConfirmedLabel: ordersTableDict.ticket_confirmed,
    });
    const formattedDeadline = formatPickupDeadline(getEarliestReadyPickupDeadline(order)) ?? "-";

    const vars: Record<string, string> = {
      name: order.customer_name || "Cliente",
      order_number: order.order_number,
      total: `${Number(order.total_amount).toFixed(2)}€`,
      status: localizedStatus,
      campus: order.campus ? formatCampus(order.campus) : "",
      pickup_deadline: formattedDeadline,
      email: order.customer_email,
    };

    const subject = interpolateEmailVariables(payload.subject, vars);
    const html = renderEmailMarkdownToHtml(payload.body, vars);

    const sent = await sendEmail({
      to: order.customer_email,
      subject,
      html,
    });

    if (sent) {
      sentCount++;
    } else {
      failedCount++;
    }
  }

  return { success: true, sentCount, skippedNoEmailCount, failedCount };
}
