// The company at a glance: what the staff list says by itself, and what four tools say about it, put side by side by
// department and by country. Cost, pay gap, turnover and the years ahead are not worked out here: each tool gives its
// own figures through its summary.js, so this page and the tools cannot disagree. Pure: no page, no text.
//
//   listOf({ name, company, table, mapping, answers })  -> the list as shelf.open() would return it, before it is kept
//   people(list)            -> { people, women, men, joined, left, departments, countries }     left: null without exit dates
//   ask(list, load, only)   -> { cost, gap, exits, ahead }, each { ok } or { lacks: [fields] } or { failed: message };
//                              only: some of the four, all when missing
//   rows(part, said, kind)  -> one line per department or country, the tools' figures beside the people
import { country, dates, genders } from "../design/values.js";
import { columns, view } from "../shelf/shelf.js";

export function listOf({ name = "", company = "", table, mapping, answers }) {
  const cols = columns(table, mapping).filter((c) => c.keep), map = Object.fromEntries(cols.filter((c) => c.key).map((c) => [c.key, c.header]));
  const headers = cols.map((c) => c.header), lines = table.rows.map((_, i) => table.lines?.[i] ?? i + 2);
  let rows = table.rows;
  if (!map.employee_id) { map.employee_id = "employee_id"; headers.unshift("employee_id"); rows = rows.map((r, i) => ({ ...r, employee_id: `#${lines[i]}` })); }
  return { name, company, mapping: map, answers, table: { headers, lines, decimalComma: Boolean(table.decimalComma), rows: rows.map((r) => Object.fromEntries(headers.map((h) => [h, r[h]]))) } };
}

const NONE = "—";
export const placeOf = (kind, name) => (kind === "countries" && country(name)) || String(name ?? "").trim() || NONE;
const yearBefore = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y - 1, m - 1, m === 2 && d === 29 ? 28 : d)).toISOString().slice(0, 10); };

export function people(list) {
  const { table, mapping: m, answers } = view(list, { gone: true, others: false }), day = answers.snapshot, from = yearBefore(day);
  const column = (k) => table.rows.map((r) => (m[k] ? r[m[k]] : "")), hired = column("hire_date"), gone = column("exit_date"), hire = dates(hired), exit = dates(gone), sexes = column("gender"), sex = genders(sexes);
  const where = { departments: column("department"), countries: m.country ? column("country") : null }, groups = { departments: new Map(), countries: new Map() };
  const out = { people: 0, women: 0, men: 0, joined: m.hire_date ? 0 : null, left: m.exit_date ? 0 : null };
  table.rows.forEach((_, i) => {
    const a = hire(hired[i]), z = exit(gone[i]);
    if (a && a > day) return;                                                     // still to join
    if (out.left !== null && z && z > from && z <= day) out.left++;
    if (z && z <= day) return;
    if (out.joined !== null && a && a > from) out.joined++;
    const s = { F: "women", M: "men" }[sex(sexes[i])];
    out.people++;
    if (s) out[s]++;
    for (const [kind, names] of Object.entries(where)) {
      if (!names) continue;
      const name = placeOf(kind, names[i]), g = groups[kind].get(name) || groups[kind].set(name, { name, people: 0, women: 0, men: 0 }).get(name);
      g.people++;
      if (s) g[s]++;
    }
  });
  for (const k of Object.keys(groups)) out[k] = [...groups[k].values()].sort((a, b) => b.people - a.people || (a.name < b.name ? -1 : 1));
  return out;
}

// needs: the fields a tool cannot do without; "a|b" is satisfied by either
export const ASKED = {
  cost: { tool: "budget", needs: ["department", "base_salary"] },
  gap: { tool: "pay", needs: ["gender", "base_salary", "category|level"] },
  exits: { tool: "retention", needs: ["department", "hire_date", "exit_date"] },
  ahead: { tool: "plan", needs: ["department"] },
};
export async function ask(list, load, only = Object.keys(ASKED)) {
  const one = async ([key, { tool, needs }]) => {
    const lacks = needs.filter((x) => !x.split("|").some((k) => list.mapping[k]));
    if (lacks.length) return [key, { lacks }];
    try { return [key, { ok: await (await load(tool)).summary(list) }]; } catch (e) { return [key, { failed: e.message }]; }
  };
  return Object.fromEntries(await Promise.all(Object.entries(ASKED).filter(([key]) => only.includes(key)).map(one)));
}

export function rows(who, said, kind) {
  const by = (xs, add) => { const m = new Map(); for (const x of xs ?? []) { const k = placeOf(kind, x.name); m.set(k, m.has(k) ? add(m.get(k), x) : x); } return m; };
  const cost = by(said.cost.ok?.[kind], (a, b) => ({ ...a, cost: a.cost + b.cost })), gap = by(said.gap.ok?.[kind], (a) => a);
  // the same country written in two ways is two groups for the tool: their people and exits add up
  const exits = by(said.exits.ok?.[kind], (a, b) => { const headcount = a.headcount + b.headcount, n = a.exits + b.exits; return { ...a, headcount, exits: n, rate: n / headcount }; });
  return who[kind].map((g) => { const c = cost.get(g.name)?.cost ?? null; return { ...g, cost: c, each: c === null ? null : c / g.people, gap: gap.get(g.name)?.mean ?? null, rate: exits.get(g.name)?.rate ?? null }; });
}
