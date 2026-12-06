import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { checkRoles, UserRole } from "@/types/roles";
import {
  signUpToEvent,
  removeSignUpFromEvent,
  getActivityById,
} from "@/lib/db/repositories/event.repository";
import { sendEmail, sendEventTicketEmail } from "@/lib/email";
import { getEventCancelledEmailTemplate } from "@/lib/email/templates/events";
import { handleApiError } from "@/utils/apiErrorUtils";
import { revalidatePath } from "next/cache";
import type { SignupField } from "@/types/events";

function validateFormResponses(
  fields: SignupField[] | null | undefined,
  rawResponses: unknown
):
  | { valid: true; sanitized: Record<string, string | boolean> | undefined }
  | { valid: false; error: string } {
  if (!Array.isArray(fields) || fields.length === 0) {
    return { valid: true, sanitized: undefined };
  }

  const input =
    rawResponses && typeof rawResponses === "object" && !Array.isArray(rawResponses)
      ? (rawResponses as Record<string, unknown>)
      : {};

  const sanitized: Record<string, string | boolean> = {};
  for (const field of fields) {
    const val = input[field.id];
    if (field.type === "checkbox") {
      const checked = Boolean(val);
      if (field.required && !checked)
        return {
          valid: false,
          error: `Campo obrigatório por preencher: ${field.label}`,
        };

      sanitized[field.id] = checked;
      continue;
    }

    const strVal = typeof val === "string" ? val.trim() : val != null ? String(val).trim() : "";
    if (field.required && !strVal)
      return {
        valid: false,
        error: `Campo obrigatório por preencher: ${field.label}`,
      };

    if (strVal.length > 1000)
      return {
        valid: false,
        error: `Resposta demasiado longa no campo: ${field.label}`,
      };

    if (
      field.type === "select" &&
      strVal &&
      Array.isArray(field.options) &&
      !field.options.includes(strVal)
    ) {
      return { valid: false, error: `Opção inválida no campo: ${field.label}` };
    }
    if (strVal) sanitized[field.id] = strVal;
  }

  return { valid: true, sanitized };
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();
    if (!auth) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const user = auth.user;

    const { eventId, signUp, formResponses } = await req.json();

    if (!eventId) return NextResponse.json({ error: "Event ID required" }, { status: 400 });

    const activity = await getActivityById(eventId);
    if (!activity) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    if (
      !activity.public &&
      !checkRoles(user, [UserRole._MEMBER, UserRole._COORDINATOR, UserRole._ADMIN])
    ) {
      return NextResponse.json(
        { error: "Sem permissão para aceder a esta atividade interna." },
        { status: 403 }
      );
    }

    if (signUp) {
      if (!activity.signupEnabled) {
        return NextResponse.json(
          { error: "As inscrições para este evento estão desativadas." },
          { status: 403 }
        );
      }

      if (activity.signupDeadline && new Date() > new Date(activity.signupDeadline)) {
        return NextResponse.json(
          { error: "O prazo limite para inscrições já terminou." },
          { status: 403 }
        );
      }

      if (activity.end && new Date() > new Date(activity.end)) {
        return NextResponse.json(
          { error: "Não é possível inscrever num evento já terminado." },
          { status: 403 }
        );
      }

      if (activity.ticketProductId) {
        return NextResponse.json(
          { error: "Este evento requer a aquisição de um bilhete na loja." },
          { status: 400 }
        );
      }

      if (activity.type === "Advent of Code")
        return NextResponse.json(
          {
            error: "A inscrição no Advent of Code deve ser feita na página do Advent of Code.",
          },
          { status: 400 }
        );

      const validation = validateFormResponses(activity.signupFields, formResponses);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const ticket = await signUpToEvent(eventId, user.istid, undefined, validation.sanitized);

      // Send (Ticket pass confirmation)
      (async () => {
        const recipientEmail =
          (user.alternativeEmailVerified && user.alternativeEmail) || user.email;
        if (!recipientEmail) return;

        const start = activity.start || new Date();
        const eventEnd = activity.end || null;

        await sendEventTicketEmail({
          eventId: activity.id,
          eventTitle: activity.title,
          eventDescription: activity.description,
          eventLocation: activity.location,
          eventStart: start,
          eventEnd,
          attendeeName: user.name,
          recipientEmail,
          ticketCode: ticket?.ticket_code || "CONFIRMED",
          formResponses: validation.sanitized,
          signupFields: activity.signupFields,
        });
      })().catch((err) => console.warn("[sign-up route] Email E1 dispatch failed:", err));

      revalidatePath("/[locale]/activities", "page");
      revalidatePath("/[locale]/my-tickets", "page");

      return NextResponse.json({
        success: true,
        signedUp: true,
        ticketCode: ticket?.ticket_code,
      });
    } else {
      // Cancellation
      if (activity.ticketProductId)
        return NextResponse.json(
          { error: "Não é possível cancelar a inscrição de um evento pago." },
          { status: 403 }
        );

      if (activity.type === "Advent of Code")
        return NextResponse.json(
          { error: "Não é possível cancelar a inscrição do Advent of Code." },
          { status: 403 }
        );

      const removed = await removeSignUpFromEvent(eventId, user.istid);

      if (removed) {
        // Send Email (Cancellation confirmation)
        (async () => {
          const recipientEmail =
            (user.alternativeEmailVerified && user.alternativeEmail) || user.email;
          if (!recipientEmail) return;

          const html = getEventCancelledEmailTemplate({
            eventTitle: activity.title,
            attendeeName: user.name,
          });

          await sendEmail({
            to: recipientEmail,
            subject: `[NEIIST] Inscrição Cancelada: ${activity.title}`,
            html,
          });
        })().catch((err) => console.warn("[sign-up route] Email E2 dispatch failed:", err));

        revalidatePath("/[locale]/activities", "page");
        revalidatePath("/[locale]/my-tickets", "page");
      }

      return NextResponse.json({
        success: true,
        signedUp: false,
      });
    }
  } catch (error) {
    return handleApiError(error);
  }
}
