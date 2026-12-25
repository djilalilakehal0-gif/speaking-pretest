/** The French spreadsheet dialect: semicolons between cells, decimal commas. Quotes where needed and disarms cells a spreadsheet would run as a formula. */
function cell(value: string | number): string {
  if (typeof value === 'number') return String(value).replace('.', ',');
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
