/**
 * Quotes one CSV cell. A leading =, +, -, @, tab or carriage return would make
 * Excel run the cell as a formula, so it is prefixed with an apostrophe.
 */
export function csvCell(value: unknown): string {
  if (typeof value === "number") return String(value);
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
