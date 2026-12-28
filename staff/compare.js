// Two lists of the same company, one after the other: who joined, who left, and what changed for those who stayed.
// Pure: no page, no text. Both lists are read as every tool reads them (../shelf/shelf.js), then told apart by employee
// number. Pay is compared as yearly full-time pay in euro, at the newer list's exchange rate, so neither a change of
// hours nor of rate looks like a raise.
//
//   compare(one, two) -> { before, after, joined, left, changes, bill, look, unmatched }     the older list is `before`
//     before, after: { day, people }
//     joined, left:  [{ id, department, date }]      date: hired or left, "" when the list does not say
//     changes:       [{ id, department, key, from, to }]       key: a field of the list; "pay" for base pay
//     bill:          { before, left, joined, pay, hours, after, unpaid } yearly base pay, null when a list has none;
//                    before + left + joined + pay + hours = after. unpaid: people without pay in a list, left out of it
//     look:          [{ code, people: [{ id, department, from, to }] }]        what may be a mistake in one of the lists
//     unmatched:     true when so few numbers are in both that these may be two companies, or two ways of numbering
import { country, dates } from "../design/values.js";
import { view } from "../shelf/shelf.js";

export const KEYS = ["department", "team", "site", "country", "role", "level", "category", "contract_end", "fte", "weekly_hours", "bonus"];
const DATES = new Set(["contract_end"]), FIGURES = new Set(["fte", "weekly_hours", "bonus"]), text = (v) => String(v ?? "").trim();
const JUMP = 0.25;                                           // a raise above this share is worth a second look

function read(list, eurPln) {
  const { table, mapping: m, answers } = view({ ...list, answers: { ...list.answers, eurPln } }, { gone: true, euro: true, others: false }), day = answers.snapshot, out = new Map(), twice = new Set();
  const day_ = Object.fromEntries(["hire_date", "exit_date", "contract_end", "birth_date"].filter((k) => m[k]).map((k) => [k, dates(table.rows.map((r) => r[m[k]]))]));
  for (const r of table.rows) {
    const id = text(r[m.employee_id]), at = (k) => (m[k] ? r[m[k]] : ""), on = (k) => day_[k]?.(at(k)) || "";
    if (!id) continue;
    const exit = on("exit_date"), hire = on("hire_date"), here = !(exit && exit <= day) && !(hire && hire > day);
    const share = typeof at("fte") === "number" && at("fte") > 0 ? (at("fte") > 1.5 ? at("fte") / 100 : at("fte")) : 1, base = at("base_salary");
    const p = { id, here, hire, exit, birth: on("birth_date"), gender: text(at("gender")), share, pay: typeof base === "number" && base > 0 ? (base * answers.multiplier) / (answers.paid ? share : 1) : null, department: text(at("department")) };
    for (const k of KEYS) p[k] = DATES.has(k) ? on(k) : k === "fte" ? (m.fte ? share : "") : k === "country" ? country(at(k)) || text(at(k)) : FIGURES.has(k) ? (typeof at(k) === "number" ? at(k) : "") : text(at(k));
    // someone who left and came back has two lines: the one still open counts
    const seen = out.get(id);
    if (seen?.here && here) twice.add(id);
    if (!seen || (here && !seen.here) || (here === seen.here && !here && exit > seen.exit)) out.set(id, p);
  }
  return { day, mapping: m, all: out, here: new Map([...out].filter(([, p]) => p.here)), twice };
}
// "00123" in one export and "123" in the other are the same person, if that is how the two lists meet.
const bare = (all) => { const out = new Map(); for (const [id, p] of all) out.set(id.replace(/^0+(?=.)/, ""), p); return out.size === all.size ? out : all; };
const shared = (a, b) => { let n = 0; for (const id of a.keys()) if (b.has(id)) n++; return n; };

export function compare(one, two) {
  const [older, newer] = one.answers.snapshot <= two.answers.snapshot ? [one, two] : [two, one], rate = newer.answers.eurPln || older.answers.eurPln, a = read(older, rate), b = read(newer, rate);
  const [ax, bx] = [bare(a.all), bare(b.all)];
  if (shared(ax, bx) > shared(a.all, b.all)) for (const [x, all] of [[a, ax], [b, bx]]) { x.all = all; x.here = new Map([...all].filter(([, p]) => p.here)); }
  const joined = [], left = [], changes = [], odd = {}, look = (code, p, from = "", to = "") => (odd[code] ||= []).push({ id: p.id, department: p.department, from, to });
  const both = (k) => a.mapping[k] && b.mapping[k], priced = both("base_salary"), bill = priced ? { before: 0, left: 0, joined: 0, pay: 0, hours: 0, after: 0, unpaid: 0 } : null;
  const cost = (p) => (p.pay === null ? null : p.pay * p.share), count = (part, p, sign) => { const c = cost(p); if (!bill) return; if (c === null) bill.unpaid++; else { bill[part] += sign * c; bill[sign < 0 ? "before" : "after"] += c; } };
  for (const id of b.twice) look("twice", b.all.get(id) ?? b.all.get(id.replace(/^0+(?=.)/, "")));
  for (const [id, q] of b.here) {
    const p = a.here.get(id);
    if (!p) {
      joined.push({ id: q.id, department: q.department, date: q.hire });
      count("joined", q, 1);
      if (q.hire && q.hire <= a.day && !a.all.has(id)) look("appeared", q, "", q.hire);
      continue;
    }
    if (p.hire && q.hire && p.hire !== q.hire) look(p.birth && q.birth ? (p.birth !== q.birth ? "reused" : "hire") : p.gender && q.gender && p.gender !== q.gender ? "reused" : "hire", q, p.hire, q.hire);
    for (const k of KEYS) if (both(k) && (FIGURES.has(k) ? Math.abs((p[k] || 0) - (q[k] || 0)) > 0.005 : p[k] !== q[k])) changes.push({ id: q.id, department: q.department, key: k, from: p[k], to: q[k] });
    if (!bill) continue;
    if (p.pay === null || q.pay === null) { bill.unpaid++; if (p.pay !== q.pay) look("payGone", q, p.pay ?? "", q.pay ?? ""); continue; }
    const moved = Math.abs(q.pay - p.pay) > Math.max(1, p.pay * 0.0002);             // rounding to cents or months is not a raise
    if (moved) {
      changes.push({ id: q.id, department: q.department, key: "pay", from: p.pay, to: q.pay });
      if (q.pay < p.pay) look("cut", q, p.pay, q.pay); else if (q.pay > p.pay * (1 + JUMP)) look("jump", q, p.pay, q.pay);
    }
    bill.before += cost(p); bill.after += cost(q); bill.pay += (q.pay - p.pay) * p.share; bill.hours += (q.share - p.share) * q.pay;
  }
  for (const [id, p] of a.here) if (!b.here.has(id)) {
    const q = b.all.get(id);
    left.push({ id: p.id, department: p.department, date: q?.exit || p.exit });
    count("left", p, -1);
    if (!q && !(p.exit && p.exit <= b.day) && !(p.contract_end && p.contract_end <= b.day)) look("vanished", p);
  }
  const order = (x, y) => (x.date || "").localeCompare(y.date || "") || x.id.localeCompare(y.id, undefined, { numeric: true }), stay = a.here.size - left.length;
  return { before: { day: a.day, people: a.here.size }, after: { day: b.day, people: b.here.size }, joined: joined.sort(order), left: left.sort(order), changes, bill,
    look: ["reused", "vanished", "appeared", "twice", "cut", "jump", "payGone", "hire"].filter((c) => odd[c]).map((code) => ({ code, people: odd[code] })), unmatched: stay < Math.min(a.here.size, b.here.size) / 2 };
}
