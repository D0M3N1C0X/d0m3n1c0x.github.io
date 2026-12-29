// A decision tried before it is taken, drawn: a raise or new people, and what the tools say of the company with and
// without it. The list that comes out of a decision is made by ./decide.js; every figure is the tools' own.
import { download } from "../design/table.js";
import { number } from "../design/values.js";
import { writeXlsx } from "../design/xlsx.js";
import { ask, people } from "./company.js";
import { choices, decide, touched, typical } from "./decide.js";
import { round } from "./report.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MOST = 6, WHERE = ["department", "country", "level"];
const blank = () => ({ kind: "raise", department: "", country: "", level: "", below: "", how: "percent", by: "", women: "", men: "", pay: "" });

// at: the element; url(tool): the tool's folder; fields(list of missing fields): their names in words
// changed(): the decisions, or what they do, are not what they were
export function trial({ at, i18n, url, fields, changed = () => {} }) {
  const { t } = i18n, load = (tool) => import(new URL(`${url(tool)}summary.js`, location.href));
  let list = null, can = null, form = blank(), taken = [], steps = [], base = null, busy = false, failed = "", turn = 0;
  const it = () => i18n.lang === "it", n = (v, d = 0) => i18n.number(v, d), euro = (v) => i18n.money(v, 0).replace(/ /g, "\u00a0"), pct = (v, d = 1) => i18n.percent(v, d).replace(/^-/, "−");
  const signed = (v, f) => (v > 0 ? "+" : v < 0 ? "−" : "") + f(Math.abs(v)), money = (v) => { const [x, u] = v >= 999_500 ? [n(v / 1e6, 1), it() ? "\u00a0mln" : "M"] : v >= 1e4 ? [n(v / 1e3), it() ? "\u00a0mila" : "k"] : [n(v), ""]; return it() ? `${x}${u}\u00a0€` : `€${x}${u}`; }, points = (v) => t("tPoints", { n: signed(Math.round(v * 1000) / 10, (x) => n(x, 1)) });
  const land = (c) => { if (/^[A-Z]{2}$/.test(c)) try { return new Intl.DisplayNames([i18n.lang], { type: "region" }).of(c); } catch { /* not a code */ } return c; };
  const placeOf = (d) => [d.department, d.level, d.country && land(d.country)].filter(Boolean).join(", ");
  const says = (d) => (d.kind === "hire" ? t(d.women + d.men === 1 ? "tHire1" : "tHireN", { n: n(d.women + d.men), w: placeOf(d), p: euro(d.pay), a: n(d.women), b: n(d.men) })
    : t("tRaiseN", { by: d.amount ? signed(d.amount, euro) : signed(d.percent / 100, (v) => pct(v, d.percent % 1 ? 1 : 0)), w: placeOf(d) || t("tAll"), b: d.below ? ` ${t("tUnder", { p: euro(d.below) })}` : "", n: n(d.reach) }));

  // ---- the form
  const field = (id, label, control, sub = "") => `<div class="s-field"><label for="t-${id}">${esc(label)}</label>${control}${sub ? `<small id="s-${id}">${esc(sub)}</small>` : ""}</div>`;
  const pick = (id, all) => { const xs = can[{ department: "departments", country: "countries", level: "levels" }[id]]; return xs.length ? field(id, t(`t_${id}`), `<select id="t-${id}">${all ? `<option value="">${esc(t("tEvery"))}</option>` : ""}${xs.map((v) => `<option value="${esc(v)}"${form[id] === v ? " selected" : ""}>${esc(id === "country" ? land(v) : v)}</option>`).join("")}</select>`) : ""; };
  const input = (id, label, sub, hint = "") => field(id, label, `<input type="text" inputmode="decimal" autocomplete="off" id="t-${id}" value="${esc(form[id])}"${hint ? ` placeholder="${esc(hint)}"` : ""}${sub ? ` aria-describedby="s-${id}"` : ""}>`, sub);
  // what the form says now: a decision, or the field that is not right
  function read() {
    const figure = (k) => { const v = String(form[k]).trim(); return v ? number(v, it()) : null; }, where = Object.fromEntries(WHERE.map((k) => [k, form[k]]));
    if (form.kind === "raise") {
      const by = figure("by"), below = figure("below");
      if (typeof by !== "number" || by === 0 || (form.how === "percent" ? by < -50 || by > 100 : Math.abs(by) > 200000)) return { wrong: "by" };
      if (below !== null && !(below > 0)) return { wrong: "below" };
      return { d: { kind: "raise", ...where, below: below ?? 0, [form.how]: by } };
    }
    const women = figure("women") ?? 0, men = figure("men") ?? 0, given = figure("pay"), pay = given ?? usual()?.pay;
    for (const [k, v] of [["women", women], ["men", men]]) if (!Number.isInteger(v) || v < 0 || v > 500) return { wrong: k };
    if (!(women + men)) return { wrong: "women" };
    if (!(pay > 0)) return { wrong: "pay" };
    return { d: { kind: "hire", ...where, women, men, pay: given ?? Math.round(pay / 100) * 100 } };
  }
  const usual = () => typical(list, form);
  function draft() {
    const kinds = `<div class="kinds" role="group" aria-label="${esc(t("tKind"))}">${["raise", "hire"].map((k) => `<button type="button" data-trial="kind" data-kind="${k}" aria-pressed="${form.kind === k}">${esc(t(`t_${k}`))}</button>`).join("")}</div>`;
    let body;
    if (form.kind === "raise") body = `${pick("department", true)}${pick("country", true)}${pick("level", true)}${input("below", t("tBelow"), t("tBelowSub"))}
      ${field("how", t("tHow"), `<select id="t-how">${["percent", "amount"].map((k) => `<option value="${k}"${form.how === k ? " selected" : ""}>${esc(t(`t_${k}`))}</option>`).join("")}</select>`)}${input("by", t(form.how === "percent" ? "tPercent" : "tAmount"), "")}`;
    else { const u = usual(); body = `${pick("department")}${pick("country")}${pick("level")}${input("women", t("tWomen"), "")}${input("men", t("tMen"), "")}${input("pay", t("tPay"), t(u.pay ? "tPaySub" : "tPayNone", { n: n(u.people) }), u.pay ? n(Math.round(u.pay / 100) * 100) : "")}`; }
    return `<div class="draft">${kinds}<div class="s-fields">${body}</div><p class="wrong" role="alert" id="t-wrong"></p><button type="button" class="s-btn is-primary" data-trial="add"${busy ? " disabled" : ""}>${esc(t(taken.length ? "tAnother" : "tTry"))}</button></div>`;
  }

  // ---- what the tools say
  const KEYS = {
    people: [() => t("tPeople"), (x) => x.who.people, n, (v) => signed(v, n), "people"],
    cost: [(x) => t("tCost", { y: x.said.cost.ok.start[0] }), (x) => x.said.cost?.ok?.cost, money, (v) => signed(v, money), "budget"],
    gap: [() => t("tGap"), (x) => x.said.gap?.ok?.mean, pct, points, "pay"],
    flagged: [(x) => t("tFlagged", { p: pct(x.said.gap.ok.threshold, 0) }), (x) => x.said.gap?.ok?.flagged, n, (v) => signed(v, n), "pay"],
    ahead: [() => t("tAhead"), (x) => x.said.ahead?.ok?.here, n, (v) => signed(v, n), "jobs"],
  };
  const has = (k) => [base, steps.at(-1)].every((x) => { const v = KEYS[k][1](x); return v !== null && v !== undefined; });
  function head() {
    const now = steps.at(-1), cost = has("cost") && KEYS.cost[1](now) - KEYS.cost[1](base), gap = has("gap") && KEYS.gap[1](now) - KEYS.gap[1](base);
    return [has("cost") ? t(cost >= 0 ? "tCosts" : "tSaves", { c: money(Math.abs(cost)), p: signed(cost / KEYS.cost[1](base), pct) }) : "",
      has("gap") ? (Math.abs(gap) < 0.0005 ? t("tGapSame", { a: pct(KEYS.gap[1](now)) }) : t("tGapMoves", { a: pct(KEYS.gap[1](base)), b: pct(KEYS.gap[1](now)) })) : ""].filter(Boolean).join(" ");
  }
  const table = () => { const now = steps.at(-1); return Object.keys(KEYS).filter(has).map((k) => { const [name, get, f, d, line] = KEYS[k], a = get(base), b = get(now); return { line, cells: [name(base), f(a), f(b), Math.abs(b - a) < 1e-9 ? t("tSame") : d(b - a)], paper: k === "cost" ? [name(base), i18n.money(round(a), 0), i18n.money(round(b), 0), signed(round(b) - round(a), (v) => i18n.money(v, 0))] : [name(base), f(a), f(b), Math.abs(b - a) < 1e-9 ? "0" : d(b - a).replace(t("tPoints", { n: "" }), t("tPts"))] }; }); };
  function result() {
    const now = steps.at(-1), lacks = [...new Set(Object.values(base.said).flatMap((x) => x.lacks ?? []))], silent = Object.values(base.said).concat(Object.values(now.said)).some((x) => x.failed !== undefined);
    return `<p class="finding" role="status" tabindex="-1">${esc(head())}</p><table class="shift"><thead><tr><th scope="col">${esc(t("tWhat"))}</th><th scope="col">${esc(t("tToday"))}</th><th scope="col">${esc(t("tWith"))}</th><th scope="col">${esc(t("tDiff"))}</th></tr></thead><tbody>${table().map(({ line, cells: [name, a, b, d] }) => `<tr class="l-${line}"><th scope="row">${esc(name)}</th><td data-label="${esc(t("tToday"))}"><b>${esc(a)}</b></td><td class="after" data-label="${esc(t("tWith"))}"><b>${esc(b)}</b></td><td data-label="${esc(t("tDiff"))}">${esc(d)}</td></tr>`).join("")}</tbody></table>${lacks.length ? `<p class="s-sub">${esc(t("gLacks", { f: fields(lacks) }))}</p>` : ""}${silent ? `<p class="s-sub">${esc(t("tSilent"))}</p>` : ""}`;
  }
  function decisions() {
    return `<ol class="taken">${taken.map((d, i) => {
      const a = i ? steps[i - 1] : base, b = steps[i], out = [];
      if (a && b && has("cost")) out.push(signed(KEYS.cost[1](b) - KEYS.cost[1](a), money));
      if (a && b && has("gap")) out.push(`${t("tGapShort")} ${points(KEYS.gap[1](b) - KEYS.gap[1](a))}`);
      return `<li><p>${esc(says(d))}${out.length ? `<small>${esc(out.join(" · "))}</small>` : ""}</p><button type="button" class="s-btn is-small" data-trial="drop" data-i="${i}" aria-label="${esc(`${t("tDrop")}: ${says(d)}`)}"${busy ? " disabled" : ""}>${esc(t("tDrop"))}</button></li>`;
    }).join("")}</ol>`;
  }
  function draw() {
    if (!list) { at.innerHTML = ""; return; }
    const ready = taken.length && steps.length === taken.length;
    at.innerHTML = `<section class="s-card" id="trial" aria-labelledby="h-trial" aria-busy="${busy}"><h2 id="h-trial">${esc(t("tTitle"))}</h2><p class="s-sub">${esc(t("tSub"))}</p>
      ${taken.length ? decisions() : ""}${busy ? `<p class="s-sub" role="status">${esc(t("gWait"))}</p>` : failed ? `<p class="wrong" role="alert">${esc(failed)}</p>` : ready ? result() : ""}
      ${taken.length < MOST ? draft() : `<p class="s-sub">${esc(t("tFull"))}</p>`}
      ${ready ? `<p class="s-sub note">${esc(t("tNote"))}</p><div class="s-actions"><button type="button" class="s-btn" data-trial="save">${esc(t("tSave"))}</button><button type="button" class="s-btn" data-trial="none">${esc(t("tNone"))}</button></div>` : ""}</section>`;
  }

  // What is on the page, in words, for the report; null when nothing is being tried.
  const parts = () => (taken.length && steps.length === taken.length ? { head: head(), decisions: taken.map(says), rows: [[t("tWhat"), t("tToday"), t("tWith"), t("tDiff")], ...table().map((x) => x.paper)], note: t("tNote") } : null);

  // Each decision is priced on top of the ones before it, so the list of decisions adds up to the whole.
  async function work(from, asked) {
    const mine = ++turn, l = list;
    steps = steps.slice(0, from); failed = "";
    if (!taken.length) { busy = false; draw(); changed(); return; }
    busy = true; draw(); changed();
    await new Promise((r) => setTimeout(r, 30));                                    // let the page answer before the sums
    try {
      const say = async (x) => ({ who: people(x), said: await ask(x, load, ["cost", "gap", "ahead"]) });
      if (!base) { const b = await say(l); if (mine !== turn) return; base = b; }
      while (steps.length < taken.length) { const s = await say(decide(l, taken.slice(0, steps.length + 1))); if (mine !== turn) return; steps.push(s); }
    } catch (e) { if (mine !== turn) return; failed = t("tFailed", { e: e.message }); }
    busy = false; draw(); changed();
    if (asked) at.querySelector(".finding, .wrong")?.focus();
  }
  function add() {
    const { d, wrong } = read(), say = (k, text) => { at.querySelector("#t-wrong").textContent = text; const x = at.querySelector(`#t-${k}`); x?.setAttribute("aria-invalid", "true"); x?.focus(); };
    at.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
    if (wrong) { say(wrong, t(`tWrong_${wrong}`)); return; }
    if (d.kind === "raise") { d.reach = touched(decide(list, taken), d); if (!d.reach) { say("department", t("tNobody")); return; } }
    taken = [...taken, d];
    form = { ...blank(), kind: form.kind, department: form.kind === "hire" ? form.department : "", country: form.kind === "hire" ? form.country : "", level: form.kind === "hire" ? form.level : "" };
    work(steps.length, true);
  }
  function save() {
    const now = steps.at(-1), keys = Object.keys(KEYS).filter(has), share = (k) => k === "gap", v = (k, x) => (share(k) ? Math.round(x * 1000) / 10 : Math.round(x));
    download(writeXlsx([
      { name: t("tSheet"), widths: [64, 20, 20, 20], rows: [[t("tWhat"), t("tToday"), t("tWith"), t("tDiff")], ...keys.map((k) => { const a = v(k, KEYS[k][1](base)), b = v(k, KEYS[k][1](now)); return [`${KEYS[k][0](base)}${share(k) ? " (%)" : k === "cost" ? " (€)" : ""}`, a, b, Math.round((b - a) * 10) / 10]; }), [], [t("tNote")]] },
      { name: t("tDecisions"), widths: [90, 22, 22], rows: [[t("tDecisions"), `${t("tCostShort")} (€)`, `${t("tGapShort")} (%)`], ...taken.map((d, i) => { const a = i ? steps[i - 1] : base; return [says(d), has("cost") ? Math.round(KEYS.cost[1](steps[i]) - KEYS.cost[1](a)) : "", has("gap") ? Math.round((KEYS.gap[1](steps[i]) - KEYS.gap[1](a)) * 10000) / 100 : ""]; })] },
    ]), `${t("tFile")}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }

  at.addEventListener("click", (e) => {
    const b = e.target.closest("[data-trial]"), does = b?.dataset.trial;
    if (does === "kind") {
      form = { ...form, kind: b.dataset.kind };
      if (form.kind === "hire") for (const [k, xs] of [["department", can.departments], ["country", can.countries], ["level", can.levels]]) form[k] ||= xs[0] ?? "";
      else form = { ...blank() };
      draw(); at.querySelector(`[data-kind=${form.kind}]`).focus();
    } else if (does === "add") add();
    else if (does === "drop") { const i = +b.dataset.i; taken = taken.filter((_, k) => k !== i); work(i, true); }
    else if (does === "none") { taken = []; work(0); }
    else if (does === "save") save();
  });
  at.addEventListener("input", (e) => { const k = e.target.id?.replace(/^t-/, ""); if (e.target.tagName === "INPUT" && k in form) form[k] = e.target.value; });
  at.addEventListener("change", (e) => {
    const k = e.target.id?.replace(/^t-/, "");
    e.stopPropagation();
    if (e.target.tagName !== "SELECT" || !(k in form)) return;
    form[k] = e.target.value;
    if (k === "how" || form.kind === "hire") { draw(); at.querySelector(`#t-${k}`).focus(); }
  });
  at.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); if (!busy) add(); } });
  return {
    draw,
    parts,
    // Shows a list, or nothing. Decisions stay while the list is corrected, and go when their department or level does.
    show(now) {
      list = now?.mapping.base_salary && now.mapping.department ? now : null;
      base = null; steps = [];
      if (!list) { taken = []; form = blank(); turn++; busy = false; draw(); return; }
      can = choices(list);
      const known = (d) => (!d.department || can.departments.includes(d.department)) && (!d.country || !can.countries.length || can.countries.includes(d.country)) && (!d.level || can.levels.includes(d.level));
      if (!taken.every(known)) taken = [];
      if (!known(form)) form = blank();
      taken = taken.map((d, i) => (d.kind === "raise" ? { ...d, reach: touched(decide(list, taken.slice(0, i)), d) } : d));
      work(0);
    },
  };
}
