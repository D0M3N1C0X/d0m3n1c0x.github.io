// What changed between two lists, drawn: how many people and how much pay, what to look at, then every line.
import { download, readTable } from "../design/table.js";
import { writeXlsx } from "../design/xlsx.js";
import { FIELDS, columns, guessDay } from "../shelf/shelf.js";
import { listOf } from "./company.js";
import { compare } from "./compare.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const SHOWN = 40, MONEY = new Set(["pay", "bonus"]), DATE = new Set(["contract_end"]), ORDER = ["pay", "bonus", "department", "team", "site", "country", "role", "level", "category", "fte", "weekly_hours", "contract_end"];
const numbered = (list) => !/^#\d+$/.test(list.table.rows[0]?.[list.mapping.employee_id] ?? "#0");

// at: the element; openKept(): the kept list after its password, or null; fail(text): the page's error line
// changed(): another comparison, or none
export function changes({ at, i18n, openKept, fail, changed = () => {} }) {
  const { t } = i18n;
  let list = null, kept = null, sample = false, x = null, busy = false;
  const it = () => i18n.lang === "it", n = (v, d = 0) => i18n.number(v, d), euro = (v) => i18n.money(v, 0).replace(/ /g, "\u00a0"), signed = (v, f) => (v > 0 ? "+" : v < 0 ? "−" : "") + f(Math.abs(v));
  const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(it() ? "it-IT" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const short = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(it() ? "it-IT" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const name = (k) => { const s = t(k === "pay" ? "dPay" : `f_${k}`); return s[0].toUpperCase() + s.slice(1); };
  const value = (k, v) => (v === "" || v === null ? "–" : MONEY.has(k) ? euro(v) : DATE.has(k) ? short(v) : k === "fte" ? i18n.percent(v, 0) : typeof v === "number" ? n(v, v % 1 ? 1 : 0) : v);
  const button = (id, label, main) => `<button type="button" class="s-btn${main ? " is-primary" : ""}" data-changes="${id}">${esc(label)}</button>`;

  function offer() {
    const acts = [kept ? button("kept", t("dKept", { d: short(kept.asOf) }), true) : "", sample ? button("sample", t("dSample"), !kept) : "",
      `<label class="s-btn${kept || sample ? "" : " is-primary"}"><input type="file" id="earlier" accept=".xlsx,.csv,text/csv">${esc(t("dFile"))}</label>`];
    return `<section class="s-card" id="compare"><h2>${esc(t("dOffer"))}</h2><p class="s-sub">${esc(numbered(list) ? t("dOfferSub") : t("dNoId"))}</p>${numbered(list) ? `<div class="s-actions">${acts.join("")}</div>` : ""}</section>`;
  }
  const rowsOf = (part) => `<table class="lines"><thead><tr><th scope="col">${esc(t("dNumber"))}</th><th scope="col">${esc(name("department"))}</th><th scope="col">${esc(t("dDate"))}</th></tr></thead><tbody>${x[part].slice(0, SHOWN).map((p) => `<tr><th scope="row">${esc(p.id)}</th><td>${esc(p.department || "–")}</td><td>${p.date ? esc(short(p.date)) : esc(t("dNoDate"))}</td></tr>`).join("")}</tbody></table>`;
  const movesOf = (xs, k) => `<table class="lines"><thead><tr><th scope="col">${esc(t("dNumber"))}</th>${k === "department" ? "" : `<th scope="col">${esc(name("department"))}</th>`}<th scope="col">${esc(t("dBefore"))}</th><th scope="col">${esc(t("dAfter"))}</th></tr></thead><tbody>${(k === "pay" ? [...xs].sort((a, b) => Math.abs(b.to / b.from - 1) - Math.abs(a.to / a.from - 1)) : xs).slice(0, SHOWN).map((c) => `<tr><th scope="row">${esc(c.id)}</th>${k === "department" ? "" : `<td>${esc(c.department || "–")}</td>`}<td class="from">${esc(value(k, c.from))}</td><td class="to">${esc(value(k, c.to))}${k === "pay" && c.from ? ` <em>${esc(signed(c.to / c.from - 1, (v) => i18n.percent(v, 1)))}</em>` : ""}</td></tr>`).join("")}</tbody></table>`;
  const fold = (title, count, body) => (count ? `<details><summary><b>${esc(title)}</b><span>${esc(n(count))}</span></summary>${body}${count > SHOWN ? `<p class="s-sub">${esc(t("dMore", { n: n(count - SHOWN) }))}</p>` : ""}</details>` : "");
  function bill() {
    const b = x.bill;
    if (!b) return "";
    const parts = ["left", "joined", "pay", "hours"], top = Math.max(1, ...parts.map((k) => Math.abs(b[k])));
    return `<div class="bill"><h3>${esc(t("dBill"))}</h3><p class="ends"><b>${esc(euro(b.before))}</b><i aria-hidden="true"></i><b>${esc(euro(b.after))}</b></p>
      <ul>${parts.map((k) => `<li><span>${esc(t(`d_${k}`))}</span><i class="${b[k] < 0 ? "is-less" : ""}" style="--w:${(Math.abs(b[k]) / top).toFixed(3)}" aria-hidden="true"></i><b>${esc(signed(Math.round(b[k]), euro))}</b></li>`).join("")}</ul>
      <p class="s-sub">${esc(t("dBillSub"))}${b.unpaid ? ` ${esc(t("dUnpaid", { n: n(b.unpaid) }))}` : ""}</p></div>`;
  }
  function looks() {
    if (!x.look.length) return `<p class="s-sub">${esc(t("dClean"))}</p>`;
    return `<h3>${esc(t("dLook"))}</h3><ul class="odd">${x.look.map(({ code, people }) => `<li><b>${esc(n(people.length))}</b><div>${esc(t(`l_${code}`))}<small>${esc(people.slice(0, 8).map((p) => p.id).join(", "))}${people.length > 8 ? esc(` ${t("kMore", { n: n(people.length - 8) })}`) : ""}</small></div></li>`).join("")}</ul>`;
  }
  function draw() {
    if (!list) { at.innerHTML = ""; return; }
    if (!x) { at.innerHTML = offer(); return; }
    const by = Object.groupBy ? Object.groupBy(x.changes, (c) => c.key) : x.changes.reduce((o, c) => ((o[c.key] ||= []).push(c), o), {}), touched = new Set(x.changes.map((c) => c.id)).size;
    at.innerHTML = `<section class="s-card" id="compare" aria-labelledby="h-compare"><h2 id="h-compare">${esc(t("dTitle"))}</h2><p class="s-sub">${esc(t("dSub", { a: day(x.before.day), b: day(x.after.day) }))}</p>
      ${x.before.day === x.after.day ? `<p class="warn">${esc(t("dSameDay"))}</p>` : ""}${x.unmatched ? `<p class="warn">${esc(t("dUnmatched"))}</p>` : ""}
      <div class="flow"><p><b>${esc(n(x.before.people))}</b>${esc(short(x.before.day))}</p><i aria-hidden="true"></i><p class="is-less"><b>${esc(signed(-x.left.length, n))}</b>${esc(t("d_left"))}</p><p class="is-more"><b>${esc(signed(x.joined.length, n))}</b>${esc(t("d_joined"))}</p><p class="is-moved"><b>${esc(n(touched))}</b>${esc(t("dTouched"))}</p><i aria-hidden="true"></i><p><b>${esc(n(x.after.people))}</b>${esc(short(x.after.day))}</p></div>
      ${bill()}${looks()}
      <h3>${esc(t("dAll"))}</h3>${fold(t("dJoined"), x.joined.length, rowsOf("joined"))}${fold(t("dLeft"), x.left.length, rowsOf("left"))}${ORDER.filter((k) => by[k]).map((k) => fold(name(k), by[k].length, movesOf(by[k], k))).join("")}${x.changes.length || x.joined.length || x.left.length ? "" : `<p>${esc(t("dNothing"))}</p>`}
      <div class="s-actions">${button("save", t("dSave"))}${button("close", t("dAgain"))}</div></section>`;
  }
  // What the comparison says, in words, for the report; null without one.
  function parts() {
    if (!x) return null;
    const by = {}, b = x.bill;
    for (const c of x.changes) by[c.key] = (by[c.key] ?? 0) + 1;
    return { since: day(x.before.day), lines: [`${t("gPeople")}: ${n(x.before.people)} → ${n(x.after.people)}`, `${t("dJoined")}: ${n(x.joined.length)}`, `${t("dLeft")}: ${n(x.left.length)}`, ...ORDER.filter((k) => by[k]).map((k) => `${name(k)}: ${t("rMoved", { n: n(by[k]) })}`)],
      bill: b && [[t("dBill"), "€"], [short(x.before.day), euro(b.before)], ...["left", "joined", "pay", "hours"].map((k) => { const s = t(`d_${k}`); return [s[0].toUpperCase() + s.slice(1), signed(Math.round(b[k]), euro)]; }), [short(x.after.day), euro(b.after)]] };
  }
  function save() {
    const people = (part) => ({ name: t(part === "joined" ? "dJoined" : "dLeft"), widths: [18, 28, 18], rows: [[t("dNumber"), name("department"), t("dDate")], ...x[part].map((p) => [p.id, p.department, p.date])] });
    const b = x.bill, money = (v) => Math.round(v);
    download(writeXlsx([
      { name: t("dSheet"), widths: [44, 22, 22], rows: [[t("dSub", { a: day(x.before.day), b: day(x.after.day) })], [], ["", short(x.before.day), short(x.after.day)], [t("gPeople"), x.before.people, x.after.people], ...(b ? [[t("dBill"), money(b.before), money(b.after)]] : []), [], [t("d_left"), -x.left.length, ...(b ? [money(b.left)] : [])], [t("d_joined"), x.joined.length, ...(b ? [money(b.joined)] : [])], ...(b ? [[t("d_pay"), "", money(b.pay)], [t("d_hours"), "", money(b.hours)]] : [])] },
      people("joined"), people("left"),
      { name: t("dChanged"), widths: [18, 28, 26, 26, 26], rows: [[t("dNumber"), name("department"), t("kWhat"), t("dBefore"), t("dAfter")], ...x.changes.map((c) => [c.id, c.department, name(c.key), ...[c.from, c.to].map((v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v))])] },
      { name: t("kLook"), widths: [18, 28, 80, 18, 18], rows: [[t("dNumber"), name("department"), t("kWhat"), t("dBefore"), t("dAfter")], ...x.look.flatMap((l) => l.people.map((p) => [p.id, p.department, t(`l_${l.code}`), p.from, p.to].map((v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v))))] },
    ]), `${t("dFileName")}_${x.after.day}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }
  // An earlier file is read with the answers given for the list on the page, and with its columns when they have the same names.
  function earlier(table, file) {
    if (!table.rows.length) throw new Error(t("eEmpty"));
    const mine = Object.fromEntries(Object.entries(list.mapping).filter(([, h]) => table.headers.includes(h))), mapping = Object.fromEntries(columns(table, mine).filter((c) => c.key).map((c) => [c.key, c.header]));
    const old = listOf({ name: file, table, mapping, answers: { ...list.answers, snapshot: guessDay(table, mapping) } });
    if (!numbered(old)) throw new Error(t("dNoId"));
    return old;
  }
  async function against(get, file = "") {
    if (busy) return;
    busy = true;
    const mine = list;
    try {
      const old = await get();
      if (old && mine === list) { if (!numbered(old)) throw new Error(t("dNoId")); x = compare(old, list); fail(""); draw(); changed(); at.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }
    } catch (e) { fail(t("eFile", { f: file, e: e.message })); } finally { busy = false; }
  }
  at.addEventListener("click", (e) => {
    const what = e.target.closest("[data-changes]")?.dataset.changes;
    if (what === "kept") against(openKept);
    else if (what === "sample") against(async () => {
      const file = "sample_staff_before.csv", r = await fetch(file);
      if (!r.ok) throw new Error(String(r.status));
      const old = earlier(await readTable(new File([await r.arrayBuffer()], file), { fields: FIELDS }), file);
      old.answers.snapshot = "2026-05-31";
      return old;
    });
    else if (what === "save") save();
    else if (what === "close") { x = null; draw(); changed(); }
  });
  at.addEventListener("change", (e) => {
    const f = e.target.id === "earlier" && e.target.files[0];
    if (!f) return;
    e.stopPropagation(); e.target.value = "";
    against(async () => earlier(await readTable(f, { fields: FIELDS }), f.name), f.name);
  });
  return {
    draw,
    parts,
    // now: the list on the page, or null; there: what is known of the kept list when it is another one; example: the sample company
    show(now, there, example) { list = now; kept = there; sample = example; x = null; draw(); changed(); },
  };
}
