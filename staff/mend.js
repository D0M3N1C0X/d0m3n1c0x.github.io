// Corrections made on the page, laid over the file as it was loaded. Pure: no page, no network. The file itself is never
// changed: every correction is one step in a list, so taking a step out of the list undoes it.
//
//   mend(table, steps, mapping, answers) -> the table with the corrections in, for the check and for every tool
//     steps: [{ lines: [12], key, value }] writes value in those lines; [{ lines: [12], gone: true }] leaves them out
//   ledger(table, steps, mapping)        -> [{ line, id, header, before, after, gone }], one for each cell that changed
//   sheet(table, mapping, answers)       -> { headers, rows }, dates and figures written so that they read one way only
import { dates, numbers } from "../design/values.js";

export const DAYS = ["hire_date", "exit_date", "contract_end", "birth_date"], FIGURES = ["base_salary", "bonus", "other_costs", "fte", "weekly_hours", "age"];
const lineOf = (table, i) => table.lines?.[i] ?? i + 2;

// How the cells of one column are read, as ./check.js and the tools read them; null for a column of words.
export function reader(table, key, mapping, answers) {
  const cells = table.rows.map((r) => r[mapping[key]]);
  if (DAYS.includes(key)) return dates(cells, key === "birth_date" ? { latest: answers.snapshot } : {});
  return FIGURES.includes(key) ? numbers(cells, table.decimalComma) : null;
}
// A column where some dates only make sense with the day first and others with the month first
function torn(cells) {
  const parts = cells.map((v) => String(v ?? "").trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d/)).filter(Boolean);
  return parts.some((p) => +p[1] > 12) && parts.some((p) => +p[2] > 12);
}

export function mend(table, steps, mapping, answers) {
  const lines = table.rows.map((_, i) => lineOf(table, i));
  if (!steps.length) return { ...table, lines };
  const at = new Map(lines.map((line, i) => [line, i])), rows = table.rows.map((r) => ({ ...r })), gone = new Set();
  // The day-first or month-first order, and the decimal mark, are read from the whole column. Correcting the one cell that
  // showed them must not turn the others round, so a corrected column keeps the reading it had. Not when its dates
  // contradict each other: there the wrong cell was the reason for the wrong order.
  for (const key of new Set(steps.filter((s) => !s.gone).map((s) => s.key))) {
    const read = reader(table, key, mapping, answers), h = mapping[key];
    if (!read || (DAYS.includes(key) && torn(rows.map((r) => r[h])))) continue;
    for (const r of rows) { const v = read(r[h]); if (v !== undefined && v !== null) r[h] = v; }
  }
  for (const s of steps) for (const line of s.lines) {
    const i = at.get(line);
    if (i === undefined) continue;
    if (s.gone) gone.add(i); else if (mapping[s.key]) rows[i][mapping[s.key]] = s.value;
  }
  const stay = (_, i) => !gone.has(i);
  return { ...table, rows: rows.filter(stay), lines: lines.filter(stay) };
}

export function ledger(table, steps, mapping) {
  const at = new Map(table.rows.map((_, i) => [lineOf(table, i), i])), cells = new Map(), gone = new Set();
  const id = (line) => String(table.rows[at.get(line)]?.[mapping.employee_id] ?? "");
  for (const s of steps) for (const line of s.lines) {
    if (!at.has(line)) continue;
    if (s.gone) { gone.add(line); continue; }
    const header = mapping[s.key];
    if (header) cells.set(`${line}|${header}`, { line, id: id(line), header, before: table.rows[at.get(line)][header] ?? "", after: s.value, gone: false });
  }
  return [...[...cells.values()].filter((c) => !gone.has(c.line)), ...[...gone].map((line) => ({ line, id: id(line), header: "", before: "", after: "", gone: true }))].sort((a, b) => a.line - b.line);
}

export function sheet(table, mapping, answers) {
  const read = Object.fromEntries([...DAYS, ...FIGURES].filter((k) => mapping[k]).map((k) => [mapping[k], reader(table, k, mapping, answers)]));
  return { headers: table.headers, rows: table.rows.map((r) => table.headers.map((h) => { const v = read[h]?.(r[h]); return v === undefined || v === null ? r[h] ?? "" : v; })) };
}
