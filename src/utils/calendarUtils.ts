import {
  ActivityType,
  type Activity,
  type SignupField,
  type SignupFormResponses,
} from "@/types/events";
import type { User } from "@/types/user";

const formatDate = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;

export function formatEventDateTime(event: Activity): {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
} {
  if (!event?.start && !event?.end)
    return {
      startDate: "TBD",
      endDate: "TBD",
      startTime: "TBD",
      endTime: "TBD",
      isAllDay: false,
    };

  const start = new Date(event.start);
  const end = new Date(event.end);
  const startTime = `${String(start.getHours()).padStart(2, "0")}h${String(start.getMinutes()).padStart(2, "0")}`;
  const endTime = `${String(end.getHours()).padStart(2, "0")}h${String(end.getMinutes()).padStart(2, "0")}`;

  return {
    startDate: formatDate(start),
    endDate: formatDate(end),
    startTime,
    endTime,
    isAllDay: Boolean(event.allDay),
  };
}

export function getUserCalendarEmails(
  user: Pick<User, "email" | "alternativeEmail" | "alternativeEmailVerified" | "neiistEmail">
): string[] {
  const altEmail = user.alternativeEmailVerified ? user.alternativeEmail : undefined;
  return [user.email, altEmail, user.neiistEmail].filter((e): e is string => Boolean(e?.trim()));
}

export function normalizeUserEmails(emails: Array<string | null | undefined>): Set<string> {
  return new Set(
    emails
      .filter((email): email is string => Boolean(email?.trim()))
      .map((email) => email.trim().toLowerCase())
  );
}

export function shouldIncludeCalendarEvent(event: Activity, userEmailSet?: Set<string>): boolean {
  if (!event.start) return false;
  if (event.type === ActivityType._MEETING)
    return Boolean(
      userEmailSet && event.attendees.some((email) => userEmailSet.has(email.trim().toLowerCase()))
    );

  return userEmailSet ? true : event.public;
}

export function getValidEventUrl(event: Activity): string | undefined {
  return event.url && event.url.startsWith("http") ? event.url : undefined;
}

export function getEventLastEditedIso(event: Activity): string {
  return event.lastEditedTime ? event.lastEditedTime.toISOString() : new Date().toISOString();
}

export function validateFormResponses(
  fields: SignupField[] | null | undefined,
  rawResponses: unknown
): { valid: true; sanitized: SignupFormResponses | undefined } | { valid: false; error: string } {
  if (!Array.isArray(fields) || fields.length === 0) return { valid: true, sanitized: undefined };

  const input =
    rawResponses && typeof rawResponses === "object" && !Array.isArray(rawResponses)
      ? (rawResponses as Record<string, unknown>)
      : {};

  const sanitized: SignupFormResponses = {};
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

export interface ResolvedFormResponse {
  key: string;
  label: string;
  value: string;
}

export function resolveFormResponses(
  formResponses: SignupFormResponses | null | undefined,
  signupFields?: SignupField[] | null,
  booleanLabels: { yes: string; no: string } = { yes: "Sim", no: "Não" }
): ResolvedFormResponse[] {
  if (!formResponses || typeof formResponses !== "object") return [];

  const labelMap = new Map<string, string>();
  if (Array.isArray(signupFields))
    for (const field of signupFields) {
      if (field?.id && field?.label) labelMap.set(field.id, field.label);
    }

  return Object.entries(formResponses).map(([key, rawValue]) => {
    const label = labelMap.get(key) ?? key;
    const value =
      typeof rawValue === "boolean"
        ? rawValue
          ? booleanLabels.yes
          : booleanLabels.no
        : rawValue === null || rawValue === undefined
          ? ""
          : String(rawValue);
    return { key, label, value };
  });
}
