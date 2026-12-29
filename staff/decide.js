// A decision tried on the staff list: a raise for some people, or new people. Each decision turns the list into another
// list, and the same tools that give the company at a glance are asked again about it, so nothing is priced here. Pure:
// no page, no network, no text.
//
//   decide(list, decisions)   -> the list as it would be, in the shape ./company.js and the tools take
//     { kind: "raise", department, country, level, below, percent | amount }     "" = everyone; below, amount: € a year
//     { kind: "hire", department, country, level, women, men, pay }              pay: € a year, full time
//   touched(list, decision)   -> how many people it reaches
//   choices(list)             -> { departments, countries, levels } there are to choose from
//   typical(list, where)      -> what people like these have in common: { people, pay, bonus, other, role, category, level, hours }
// Pay is what the list says for a full year of full-time work. A raise moves the bonus by the same share, as the budget
// tool does; other items of pay stay. New people start on the day of the list, full time, with the bonus of those like them.
import { country as code, genders, median } from "../design/values.js";
import { isPolish } from "../shelf/shelf.js";
import { DAYS, FIGURES, reader } from "./mend.js";

const text = (v) => String(v ?? "").trim();
const landOf = (v) => code(v) || text(v);

// The list with every date and figure read once, and what each line means here.
function open(list) {
  const { table, mapping: m, answers: a } = list, read = Object.fromEntries([...DAYS, ...FIGURES].filter((k) => m[k]).map((k) => [k, reader(table, k, m, a)])), sex = genders(table.rows.map((r) => r[m.gender]));
  const rows = table.rows.map((r) => {
    const o = { ...r };
    for (const [k, f] of Object.entries(read)) { const v = f(r[m[k]]); if (v !== undefined) o[m[k]] = v ?? ""; }
    if (m.gender && sex.both) o[m.gender] = sex(r[m.gender]) ?? r[m.gender];
    return o;
  });
  const get = (r, k) => (m[k] ? r[m[k]] : ""), day = a.snapshot;
  const land = (r) => (m.country ? landOf(get(r, "country")) : a.country), grade = m.level ? "level" : "category";
  // from the figure in the list to euro for a full year of full-time work, and back
  const scale = (r) => { const f = get(r, "fte"), share = f > 1.5 ? f / 100 : f; return (a.multiplier * (a.paid && share > 0 ? 1 / share : 1)) / (a.pln && a.eurPln > 0 && isPolish(land(r)) ? a.eurPln : 1); };
  const here = (r) => { const z = get(r, "exit_date"), s = get(r, "hire_date"); return !(z && z <= day) && !(s && s > day); };
  const pay = (r) => { const v = get(r, "base_salary"); return typeof v === "number" && v > 0 ? v * scale(r) : null; };
  const fits = (r, d) => here(r) && (!d.department || text(get(r, "department")) === d.department) && (!d.country || land(r) === d.country) && (!d.level || text(get(r, grade)) === d.level) && (!(d.below > 0) || (pay(r) !== null && pay(r) < d.below));
  return { list, m, a, rows, get, land, grade, scale, pay, here, fits };
}
const most = (xs) => { const n = new Map(); for (const x of xs) if (x !== "" && x !== null && x !== undefined) n.set(x, (n.get(x) || 0) + 1); return [...n].sort((p, q) => q[1] - p[1])[0]?.[0] ?? ""; };

export function choices(list) {
  const x = open(list), rows = x.rows.filter(x.here), names = (f) => [...new Set(rows.map(f))].filter(Boolean).sort((p, q) => p.localeCompare(q, undefined, { numeric: true }));
  return { departments: names((r) => text(x.get(r, "department"))), countries: x.m.country ? names(x.land) : [], levels: x.m[x.grade] ? names((r) => text(x.get(r, x.grade))) : [] };
}
export const touched = (list, d) => { if (d.kind === "hire") return d.women + d.men; const x = open(list); return x.rows.filter((r) => x.fits(r, d) && x.pay(r) !== null).length; };

export function typical(list, where) { return like(open(list), where); }
function like(x, where) {
  const near = x.rows.filter((r) => x.fits(r, where)), paid = near.filter((r) => x.pay(r) !== null), level = where.level || most(near.map((r) => text(x.get(r, x.grade))));
  const share = (k) => (x.m[k] && paid.length ? median(paid.map((r) => (typeof x.get(r, k) === "number" ? x.get(r, k) / x.get(r, "base_salary") : 0))) : 0);
  // a level can be new in a department: what goes with it is then read from the whole company
  const peers = near.length ? near : x.rows.filter((r) => x.fits(r, { level }));
  return { people: near.length, pay: paid.length ? median(paid.map(x.pay)) : null, bonus: share("bonus"), other: share("other_costs"), level, role: most(near.map((r) => text(x.get(r, "role")))),
    category: most(peers.map((r) => text(x.get(r, "category")))), hours: most(x.rows.filter((r) => x.here(r) && !(x.get(r, "fte") < 1)).map((r) => x.get(r, "weekly_hours"))) };
}

export function decide(list, decisions) {
  const first = open(list), { m, a, grade } = first, lines = [...list.table.lines], cents = (v) => Math.round(v * 100) / 100;
  let x = first, next = Math.max(1, ...lines), count = 0;
  for (const d of decisions) {
    if (d.kind === "raise") {
      x = { ...x, rows: x.rows.map((r) => {
        const old = x.fits(r, d) ? x.pay(r) : null;
        if (old === null) return r;
        const by = d.amount ? (old + d.amount) / old : 1 + d.percent / 100, out = { ...r, [m.base_salary]: cents(x.get(r, "base_salary") * by) };
        if (m.bonus && typeof r[m.bonus] === "number") out[m.bonus] = cents(r[m.bonus] * by);
        return out;
      }) };
      continue;
    }
    const t = like(x, d), rows = [...x.rows];
    for (let i = 0; i < d.women + d.men; i++) {
      const r = Object.fromEntries(list.table.headers.map((h) => [h, ""])), put = (k, v) => { if (m[k]) r[m[k]] = v; };
      put("employee_id", `new-${++count}`); put("department", d.department); put("country", d.country); put(grade, t.level); put("role", t.role);
      if (grade !== "category") put("category", t.category);
      put("gender", i < d.women ? "F" : "M"); put("hire_date", a.snapshot); put("fte", 1); put("weekly_hours", t.hours);
      const base = cents(d.pay / x.scale(r));
      put("base_salary", base); put("bonus", cents(base * t.bonus)); put("other_costs", cents(base * t.other));
      rows.push(r); lines.push(++next);
    }
    x = { ...x, rows };
  }
  return { ...list, table: { ...list.table, rows: x.rows, lines } };
}
