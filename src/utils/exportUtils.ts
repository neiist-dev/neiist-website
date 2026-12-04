import type { SignupField } from "@/types/events";

/**
 * Neutralizes spreadsheet formula injection by prefixing cells
 * that start with `=`, `+`, `-`, `@`, tab, or carriage return with `'`.
 */
export function escapeSpreadsheetCell(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}`;

  return str;
}

export interface ResolvedFormResponse {
  key: string;
  label: string;
  value: string;
}

/**
 * Resolves `form_responses` entries with activity's
 * `signupFields` definition so the labels are shown.
 */
export function resolveFormResponses(
  formResponses: Record<string, unknown> | null | undefined,
  signupFields?: SignupField[] | null,
  booleanLabels: { yes: string; no: string } = { yes: "Sim", no: "Não" }
): ResolvedFormResponse[] {
  if (!formResponses || typeof formResponses !== "object") return [];

  const labelMap = new Map<string, string>();
  if (Array.isArray(signupFields)) {
    for (const field of signupFields) {
      if (field?.id && field?.label) labelMap.set(field.id, field.label);
    }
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
