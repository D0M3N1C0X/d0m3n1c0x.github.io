// What would make the staff list give a wrong number, found before any tool uses it. Pure: no page, no network, no text
// (the page puts each code into words). Cells are read by ../design/values.js, exactly as every tool will read them.
//
//   check(table, mapping, answers) -> [{ code, level, key, header, cells: [{ line, value }], detail }]
//     level: "fix" = a tool would leave the person out or count them wrongly; "look" = it may be right, a person must say
//     cells: where, in the lines of the file; empty when the remark is about the whole column
import { country, dates, genders, median, numbers, plain } from "../design/values.js";

const DAYS = ["hire_date", "exit_date", "contract_end", "birth_date"], FIGURES = ["base_salary", "bonus", "other_costs", "fte", "weekly_hours", "age"];
const TOTAL = /^(grand )?(total|totale|totali|totals|subtotal|subtotale|suma|razem|summe|gesamt|gesamtsumme|total general)( |$)/;
const years = (from, to) => (Date.parse(to) - Date.parse(from)) / (365.25 * 864e5);

export function check(table, mapping, answers) {
  const { rows } = table, day = answers.snapshot, found = new Map();
  const at = (i) => table.lines?.[i] ?? i + 2, cell = (r, k) => (mapping[k] ? r[mapping[k]] : ""), text = (r, k) => String(cell(r, k) ?? "").trim();
  const column = (k) => rows.map((r) => cell(r, k)), has = (k) => Boolean(mapping[k]);
  const add = (code, level, key, i, detail) => {
    const id = `${code}|${key || ""}`, x = found.get(id) || found.set(id, { code, level, key, header: mapping[key] || "", cells: [], detail }).get(id);
    if (i !== undefined) x.cells.push({ line: at(i), value: key ? text(rows[i], key) : "" });
  };
  const when = Object.fromEntries(DAYS.filter(has).map((k) => [k, dates(column(k), k === "birth_date" ? { latest: day } : {})]));
  const figure = Object.fromEntries(FIGURES.filter(has).map((k) => [k, numbers(column(k), table.decimalComma)])), sex = genders(column("gender"));

  // columns that can be read two ways from top to bottom, unless another column shows that this file writes the day first
  const orders = Object.values(when).map((read) => read.first), american = orders.includes("month");
  for (const [k, read] of Object.entries(when)) if (read.first === "either" && (american || !orders.includes("day"))) {
    const v = column(k).map((c) => String(c ?? "").trim()).find((c) => { const p = c.match(/^(\d{1,2})[-/.](\d{1,2})[-/.]/); return p && p[1] !== p[2]; });
    add("either", american ? "fix" : "look", k, undefined, { value: v, date: read(v) });
  }

  const ids = new Map(), pays = [];
  rows.forEach((r, i) => {
    if (["employee_id", "department", "role", "site"].some((k) => TOTAL.test(plain(text(r, k)))) && !text(r, "hire_date")) { add("total", "fix", ["employee_id", "department", "role", "site"].find((k) => TOTAL.test(plain(text(r, k)))), i); return; }
    const d = {};
    for (const [k, read] of Object.entries(when)) {
      const year = k === "birth_date" && /^(19|20)\d\d$/.test(text(r, k));                    // a year of birth alone is enough
      d[k] = year ? `${text(r, k)}-07-01` : read(cell(r, k));
      if (d[k] === undefined) add("date", "fix", k, i);
    }
    const here = !(d.exit_date && d.exit_date <= day);
    for (const k of ["exit_date", "contract_end"]) if (d.hire_date && d[k] && d[k] < d.hire_date) add("before", "fix", k, i);
    if (has("hire_date") && here && d.hire_date === null) add("noHire", "look", "hire_date", i);
    if (d.hire_date > day) add("later", "look", "hire_date", i);
    if (d.birth_date) {
      if (d.hire_date && years(d.birth_date, d.hire_date) < 14) add("child", "fix", "birth_date", i);
      else if (here && years(d.birth_date, day) > 80) add("old", "look", "birth_date", i);
    }

    if (!here) return;                                                                        // who has left counts only for the dates
    if (has("employee_id")) {
      const id = text(r, "employee_id");
      if (!id) add("noId", "fix", "employee_id", i);
      else if (ids.has(id)) { if (ids.get(id) !== null) { add("twice", "fix", "employee_id", ids.get(id)); ids.set(id, null); } add("twice", "fix", "employee_id", i); }
      else ids.set(id, i);
    }
    if (!text(r, "department")) add("noDepartment", "look", "department", i);

    const n = {};
    for (const [k, read] of Object.entries(figure)) { n[k] = read(cell(r, k)); if (n[k] === undefined) add("number", "fix", k, i); }
    if (has("base_salary") && (n.base_salary === null || n.base_salary <= 0)) add("noPay", "fix", "base_salary", i);
    if (n.base_salary > 0) pays.push({ i, pay: n.base_salary, polish: country(has("country") ? cell(r, "country") : answers.country) === "PL" });
    if (typeof n.fte === "number" && (n.fte <= 0 || n.fte > 100 || (n.fte > 1.5 && n.fte < 5))) add("share", "fix", "fte", i);
    if (typeof n.weekly_hours === "number" && (n.weekly_hours <= 0 || n.weekly_hours > 60)) add("hours", "look", "weekly_hours", i);
    if (typeof n.age === "number" && (n.age < 14 || n.age > 80)) add("old", "look", "age", i);

    if (has("country")) { const c = text(r, "country"); if (!c) add("noCountry", "fix", "country", i); else if (!/^[A-Z]{2}$/.test(country(c))) add("land", "look", "country", i); }
    if (has("gender") && sex.both) { const s = sex(cell(r, "gender")); if (s === null) add("noGender", "look", "gender", i); else if (s === undefined) add("gender", "look", "gender", i); }
  });
  if (has("gender") && !sex.both) add("codes", "fix", "gender", undefined, { values: [...new Set(column("gender").map((v) => String(v ?? "").trim()).filter(Boolean))].slice(0, 5) });

  // pay: one figure far from the others, or all of them on another scale than the one chosen
  if (pays.length >= 5) {
    const euro = (p) => (p.polish && answers.pln && answers.eurPln > 0 ? p.pay / answers.eurPln : p.pay), mid = median(pays.map(euro));
    for (const p of pays) { const x = euro(p) / mid; if (x >= 10 || x <= 1 / 6) add("far", "look", "base_salary", p.i, { mid }); }
    if (answers.multiplier === 1 && mid < 5000) add("monthly", "fix", "base_salary", undefined, { mid });
    if (answers.multiplier > 1 && mid > 15000) add("yearly", "fix", "base_salary", undefined, { mid });
  }
  return [...found.values()].sort((a, b) => (a.level === b.level ? b.cells.length - a.cells.length : a.level === "fix" ? -1 : 1));
}
