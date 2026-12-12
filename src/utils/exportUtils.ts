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
