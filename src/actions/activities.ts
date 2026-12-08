"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requirePermission, requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/security/permissions";
import {
  getEventAttendanceRoster,
  getActivityById,
  getActivityByIdNoCache,
  upsertWebsiteActivity,
  deleteActivitiesEvent,
} from "@/lib/db/repositories/event.repository";
import { getProductNoCache, updateProduct } from "@/lib/db/repositories/shop.repository";
import { deriveTicketStockFromActivity } from "@/lib/shop/pricing";
import {
  triggerDebouncedCalendarSync,
  scheduleEventReminder,
  cancelEventReminder,
} from "@/lib/redis/queue";
import { sendEmail } from "@/lib/email";
import { interpolateEmailVariables, renderEmailMarkdownToHtml } from "@/lib/email/baseEmail";
import type { Ticket, SignupField } from "@/types/events";

export async function getActivitySignupFieldsAction(eventId: string): Promise<SignupField[]> {
  await requireUser();
  const event = await getActivityById(eventId);
  return event?.signupFields ?? [];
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
  maxAttendees?: number | string | null;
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
}): Promise<{ success: boolean; id?: string }> {
  const session = await requirePermission("events:write");

  const {
    eventId,
    title,
    signupEnabled,
    signupDeadline,
    maxAttendees,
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
  } = payload;

  if (!title) throw new Error("O título do evento é obrigatório");

  if (signupEnabled && (type ?? "Event") !== "Advent of Code") {
    const existing = eventId ? await getActivityByIdNoCache(eventId) : null;
    if (!existing?.ticketProductId)
      throw new Error("Para ativar inscrições, associa ou cria primeiro um bilhete na loja.");
  }

  const upsertedId = await upsertWebsiteActivity({
    id: eventId || undefined,
    title,
    description: description ?? "",
    url: url ?? undefined,
    location: Array.isArray(location) ? location : location ? [location] : [],
    type: type ?? "Event",
    start: start ? new Date(start) : new Date(),
    end: end ? new Date(end) : undefined,
    allDay: Boolean(allDay),
    public: isPublic !== false,
    signupEnabled: Boolean(signupEnabled),
    signupDeadline: signupDeadline ? new Date(signupDeadline) : null,
    maxAttendees:
      maxAttendees !== undefined && maxAttendees !== null && maxAttendees !== ""
        ? Number(maxAttendees)
        : null,
    customIcon: customIcon || null,
    signupFields: (signupFields as SignupField[] | null) ?? null,
    creatorIstid: session.user.istid,
  });

  const updatedActivity = await getActivityByIdNoCache(upsertedId);
  if (updatedActivity?.ticketProductId) {
    const ticketProduct = await getProductNoCache(updatedActivity.ticketProductId);
    if (ticketProduct) {
      const synced = deriveTicketStockFromActivity(updatedActivity);
      await updateProduct(ticketProduct.id, {
        stock_type: synced.stock_type,
        ...(ticketProduct.variants?.length ? {} : { stock_quantity: synced.stock_quantity }),
        order_deadline: synced.order_deadline,
      });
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
