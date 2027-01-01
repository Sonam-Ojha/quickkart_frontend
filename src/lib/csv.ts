import { indiaDay } from './utils';

export type Column<T> = [heading: string, value: (row: T) => string | number];

/** Saves rows as <name>-<today>.csv, ready for Excel. */
export function downloadCSV<T>(name: string, columns: Column<T>[], rows: T[]) {
  const cell = (v: string | number) => {
    // A name starting with = + - @ would run as a formula in Excel.
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[,"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [columns.map(([heading]) => heading), ...rows.map(r => columns.map(([, value]) => value(r)))]
    .map(row => row.map(cell).join(',')).join('\n');
  const a = document.createElement('a');
  // The BOM makes Excel read ₹ and Hindi names correctly.
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
  a.download = `${name}-${indiaDay()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Every page of a list, for an export. */
export async function allPages<T extends { id: number }>(load: (page: number) => Promise<{ rows: T[]; pages: number }>): Promise<T[]> {
  // By id: a new entry pushes rows to the next page while this is running.
  const all = new Map<number, T>();
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await load(page);
    res.rows.forEach(r => all.set(r.id, r));
    pages = res.pages;
  }
  return [...all.values()];
}
