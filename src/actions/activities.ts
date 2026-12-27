"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requirePermission, requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/security/permissions";
import {
  getEventAttendanceRoster,
  getActivityById,
  upsertWebsiteActivity,
  deleteActivitiesEvent,
} from "@/lib/db/repositories/event.repository";
import { getProductNoCache } from "@/lib/db/repositories/shop.repository";
import {
  createProductAction,
  updateProductAction,
  type SaveProductInput,
} from "@/actions/shop/products";
import {
  triggerDebouncedCalendarSync,
  scheduleEventReminder,
  cancelEventReminder,
} from "@/lib/redis/queue";
import { sendEmail } from "@/lib/email";
import { interpolateEmailVariables, renderEmailMarkdownToHtml } from "@/lib/email/baseEmail";
import { ProductType } from "@/types/shop/product";
import { ActivityType, type Ticket, type SignupField } from "@/types/events";

export async function getActivitySignupFieldsAction(eventId: string): Promise<SignupField[]> {
  await requireUser();
  const event = await getActivityById(eventId);
  return event?.type === ActivityType._EVENT ? (event.signupFields ?? []) : [];
}

export async function sendEventParticipantsEmailAction(payload: {
  eventId: string;
  subject: string;
  body: string;
  recipientIstids?: string[];
}): Promise<{ success: boolean; sentCount: number }> {
  await requirePermission("events:write");

  const [event, roster] = await Promise.all([
    getActivityById(payload.eventId),
    getEventAttendanceRoster(payload.eventId),
  ]);

  if (!event) throw new Error("Evento não encontrado");

  const targetIstids = payload.recipientIstids ? new Set(payload.recipientIstids) : null;

  const targetAttendees = targetIstids
    ? roster.filter((item: Ticket) => targetIstids.has(item.istid))
    : roster;

  let sentCount = 0;

  for (const attendee of targetAttendees) {
    if (!attendee.email) continue;

    const vars: Record<string, string> = {
      name: attendee.name,
      istid: attendee.istid,
      ticket_code: attendee.ticket_code,
      event_title: event.title,
      email: attendee.email,
    };

    const subject = interpolateEmailVariables(payload.subject, vars);
    const html = renderEmailMarkdownToHtml(payload.body, vars);

    const sent = await sendEmail({
      to: attendee.email,
      subject,
      html,
    });

    if (sent) sentCount++;
  }

  return { success: true, sentCount };
}

export async function saveActivityAction(payload: {
  eventId?: string;
  title?: string;
  signupEnabled?: boolean;
  signupDeadline?: string | null;
  customIcon?: string | null;
  description?: string | null;
  public?: boolean;
  signupFields?: unknown;
  location?: string | string[];
  type?: string;
  start?: string | null;
  end?: string | null;
  allDay?: boolean;
  url?: string | null;
  ticket?: {
    productId?: number;
    product: SaveProductInput;
  } | null;
}): Promise<{ success: boolean; id?: string }> {
  const session = await requirePermission("events:write");
  if (payload.ticket) {
    await requirePermission("shop:write");
  }

  const {
    eventId,
    title,
    signupEnabled,
    signupDeadline,
    customIcon,
    description,
    public: isPublic,
    signupFields,
    location,
    type,
    start,
    end,
    allDay,
    url,
    ticket,
  } = payload;

  if (!title) throw new Error("O título do evento é obrigatório");

  const upsertedId = await upsertWebsiteActivity({
    id: eventId || undefined,
    title,
    description: description ?? "",
    url: url ?? undefined,
    location: Array.isArray(location) ? location : location ? [location] : [],
    type: type ?? "event",
    start: start ? new Date(start) : new Date(),
    end: end ? new Date(end) : undefined,
    allDay: Boolean(allDay),
    public: isPublic !== false,
    signupEnabled: Boolean(signupEnabled),
    signupDeadline: signupDeadline ? new Date(signupDeadline) : null,
    customIcon: customIcon || null,
    signupFields: (signupFields as SignupField[] | null) ?? null,
    creatorIstid: session.user.istid,
  });

  if (ticket) {
    const productPayload: SaveProductInput = {
      ...ticket.product,
      product_type: ProductType._EVENT_TICKET,
      event_id: upsertedId,
      event_hook: "default_signup",
      channels: (ticket.product.channels ?? ["web", "pos"]).filter((c) => c !== "fast-pos"),
    };

    if (ticket.productId) {
      const existingProduct = await getProductNoCache(ticket.productId);
      if (existingProduct) {
        await updateProductAction(ticket.productId, productPayload);
      } else {
        await createProductAction(productPayload);
      }
    } else {
      await createProductAction(productPayload);
    }
  }

  revalidateTag("activities", "max");
  revalidatePath("/[locale]/activities", "page");
  revalidatePath("/[locale]/activities/manage", "page");
  await triggerDebouncedCalendarSync("website_mutation", 3000);

  if (start)
    await scheduleEventReminder({
      id: upsertedId,
      start: { dateTime: new Date(start).toISOString() },
    });

  return { success: true, id: upsertedId };
}

export async function deleteActivityAction(id: string): Promise<{ success: boolean }> {
  await requirePermission("events:delete");

  await deleteActivitiesEvent(id);
  await cancelEventReminder(id);
  revalidateTag("activities", "max");
  revalidatePath("/[locale]/activities", "page");
  revalidatePath("/[locale]/activities/manage", "page");

  await triggerDebouncedCalendarSync("website_mutation", 1000);
  return { success: true };
}

export async function getEventRosterAction(id: string): Promise<Ticket[]> {
  const session = await requireUser();
  if (
    !hasPermission(session.user, "events:read") &&
    !hasPermission(session.user, "events:checkin")
  ) {
    throw new Error("Unauthorized");
  }
  return getEventAttendanceRoster(id);
}
