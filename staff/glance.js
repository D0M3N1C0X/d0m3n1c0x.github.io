// The company at a glance, drawn: a line with a stop for each figure, then the departments and the countries side by side.
import { download } from "../design/table.js";
import { writeXlsx } from "../design/xlsx.js";
import { ASKED, ask, people, rows } from "./company.js";
import { round } from "./report.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const LINE = { people: "people", cost: "budget", gap: "pay", exits: "hire", ahead: "jobs" };

// at: the element; url(tool): the tool's folder; fields(list of missing fields): their names in words
// changed(): the figures are another list's, or not ready yet
export function glance({ at, i18n, url, fields, changed = () => {} }) {
  const { t } = i18n, load = (tool) => import(new URL(`${url(tool)}summary.js`, location.href));
  let now = null, turn = 0;
  const n = (x, d = 0) => i18n.number(x, d), pct = (x, d = 1) => i18n.percent(x, d).replace(/^-/, "−"), it = () => i18n.lang === "it";
  const euro = (x) => { const [v, u] = x >= 999_500 ? [n(x / 1e6, x >= 1e8 ? 0 : 1), it() ? "\u00a0mln" : "M"] : x >= 1e4 ? [n(x / 1e3), it() ? "\u00a0mila" : "k"] : [n(x), ""]; return it() ? `${v}${u}\u00a0€` : `€${v}${u}`; };
  const day = (iso, o = { month: "long", year: "numeric" }) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(it() ? "it-IT" : "en-GB", { ...o, timeZone: "UTC" });
  const place = (kind, name) => { if (kind === "countries" && /^[A-Z]{2}$/.test(name)) { try { return new Intl.DisplayNames([i18n.lang], { type: "region" }).of(name); } catch { /* not a code */ } } return name === "—" ? t("gNone") : name; };
  const yearName = ([y, m]) => (m === 1 ? String(y) : `${y}/${String(y + 1).slice(2)}`);

  // each stop: the figure, what it is, and what it rests on
  const STOPS = {
    people: ({ who }) => [n(who.people), t("gPeopleSub", { w: who.women + who.men ? pct(who.women / (who.women + who.men), 0) : "–" }), who.joined !== null && who.left !== null ? t("gMoves", { a: n(who.joined), b: n(who.left) }) : ""],
    cost: (_, x) => [euro(x.cost), t("gCostSub", { y: yearName(x.start) }), x.unpriced.length ? t("gUnpriced", { c: x.unpriced.join(", ") }) : t("gCostNote")],
    gap: (_, x) => (x.mean === null ? ["–", t("gFew"), ""] : [pct(Math.abs(x.mean)), t(x.mean >= 0 ? "gGapSub" : "gGapSubM"), t("gGapNote", { a: n(x.flagged), b: n(x.categories), p: pct(x.threshold, 0) })]),
    exits: (_, x) => [pct(x.rate ?? 0), t("gExitsSub", { n: n(x.exits), a: day(x.start, { month: "short", year: "numeric" }), b: day(x.end, { month: "short", year: "numeric" }) }), t(x.typed ? "gExitsTyped" : "gExitsAll")],
    ahead: (_, x) => [n(x.here), t("gAheadSub", { n: n(x.today), d: day(x.end) }), t(x.turnover.from === "file" ? "gAheadNote" : "gAheadGuess", { h: n(x.hires), a: n(Math.max(0, x.lo)), b: n(x.hi), p: pct(x.turnover.late, 0) })],
  };
  function stop(key) {
    const tool = ASKED[key]?.tool, said = now.said?.[key];
    let body;
    if (key !== "people" && !said) body = `<span class="wait">${esc(t("gWait"))}</span>`;
    else if (said?.lacks) body = `<span class="no">${esc(t("gLacks", { f: fields(said.lacks) }))}</span>`;
    else if (said?.failed !== undefined) body = `<span class="no">${esc(t("gFailed"))}</span>`;
    else {
      const [value, what, note] = STOPS[key](now, said?.ok), out = said?.ok?.leftOut;
      body = `<b>${esc(value)}</b><span>${esc(what)}</span>${note ? `<small>${esc(note)}</small>` : ""}${out ? `<small class="out">${esc(t(out === 1 ? "gOut1" : "gOut", { n: n(out) }))}</small>` : ""}`;
    }
    return `<li class="l-${LINE[key]}" data-stop="${key}"><i aria-hidden="true"></i><h3>${esc(t(`g_${key}`))}</h3>${body}${tool ? `<a href="${esc(url(tool))}?lang=${i18n.lang}">${esc(t(`n_${tool}`))}</a>` : ""}</li>`;
  }

  // the columns of the two tables: [key, words, colour of the line, how the figure is written]
  const columns = (kind) => [["people", "gPeople", "people", n], ["women", "gWomen", "", (x) => pct(x, 0)], ["cost", "gCost", "budget", euro], ["each", "gEach", "", euro], ...(kind === "countries" ? [["gap", "gGap", "pay", pct]] : []), ["rate", "gRate", "hire", pct]];
  const cell = (r, k) => (k === "women" ? (r.women + r.men ? r.women / (r.women + r.men) : null) : r[k]);
  function table(kind) {
    const xs = rows(now.who, now.said, kind);
    if (xs.length < 2) return "";
    const cols = columns(kind).filter(([k]) => xs.some((r) => cell(r, k) !== null));
    const top = Object.fromEntries(cols.map(([k]) => [k, Math.max(...xs.map((r) => Math.abs(cell(r, k) ?? 0)))]));
    return `<div class="s-card side"><h3>${esc(t(`g_${kind}`))}</h3><table><thead><tr><th scope="col">${esc(t(`g1_${kind}`))}</th>${cols.map(([, w]) => `<th scope="col">${esc(t(w))}</th>`).join("")}</tr></thead><tbody>${xs.map((r) => `<tr><th scope="row">${esc(place(kind, r.name))}</th>${cols.map(([k, w, line, f]) => {
      const v = cell(r, k);
      return `<td data-label="${esc(t(w))}"${line ? ` class="l-${line}"` : ""}><span>${v === null ? "–" : esc(f(v))}</span>${line ? `<i style="--w:${v === null || !top[k] ? 0 : (Math.abs(v) / top[k]).toFixed(3)}" aria-hidden="true"></i>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table>${kind === "countries" && now.said.gap.ok ? `<p class="s-sub">${esc(t("gGapLaw"))}</p>` : ""}</div>`;
  }
  // The finding no single tool can show: where cost and exits meet.
  function finding() {
    const xs = rows(now.who, now.said, "departments").filter((r) => r.rate !== null), all = now.said.exits.ok?.rate, cost = now.said.cost.ok?.cost;
    if (xs.length < 3 || !all) return "";
    const r = xs.reduce((a, b) => (b.rate > a.rate ? b : a));
    return r.rate > all * 1.1 ? t(r.cost && cost ? "gFind" : "gFindShort", { d: place("departments", r.name), r: pct(r.rate), a: pct(all), c: cost ? pct(r.cost / cost, 0) : "" }) : "";
  }
  function draw() {
    if (!now) { at.innerHTML = ""; return; }
    const ready = Boolean(now.said);
    at.innerHTML = `<section class="glance" aria-labelledby="h-glance" aria-busy="${!ready}"><div class="board"><h2 id="h-glance">${esc(now.list.company ? t("gTitleOf", { c: now.list.company }) : t("gTitle"))}</h2><p>${esc(t("gSub", { d: day(now.list.answers.snapshot, { day: "numeric", month: "long", year: "numeric" }) }))}</p>
      <ol>${Object.keys(STOPS).map(stop).join("")}</ol></div>${ready ? `${finding() && `<p class="finding">${esc(finding())}</p>`}${table("departments")}${table("countries")}<div class="s-actions"><button type="button" class="s-btn" data-glance="save">${esc(t("gSave"))}</button></div>` : ""}</section>`;
  }
  // What is on the page, in words, for the report; null while the tools are at work.
  function parts() {
    if (!now?.said) return null;
    const lacking = (k) => now.said[k]?.lacks ? t("gLacks", { f: fields(now.said[k].lacks) }) : now.said[k]?.failed !== undefined ? t("gFailed") : "";
    const tables = ["departments", "countries"].map((kind) => {
      const xs = rows(now.who, now.said, kind), cols = columns(kind).filter(([k]) => xs.some((r) => cell(r, k) !== null));
      return xs.length > 1 && { title: t(`g_${kind}`), rows: [[t(`g1_${kind}`), ...cols.map(([, w]) => t(w))], ...xs.map((r) => [place(kind, r.name), ...cols.map(([k, , , f]) => { const v = cell(r, k); return v === null ? "–" : k === "cost" || k === "each" ? i18n.money(round(v), 0) : f(v); })])], note: kind === "countries" && now.said.gap.ok ? t("gGapLaw") : "" };
    }).filter(Boolean);
    return { iso: now.list.answers.snapshot, company: now.list.company, day: day(now.list.answers.snapshot, { day: "numeric", month: "long", year: "numeric" }), finding: finding(), tables,
      stops: Object.keys(STOPS).map((k) => { const no = k !== "people" && lacking(k), [value, what, note] = no ? ["", no, ""] : STOPS[k](now, now.said[k]?.ok); return { name: t(`g_${k}`), value, what, note }; }) };
  }
  function save() {
    const sheet = (kind) => {
      const cols = columns(kind), share = (k) => ["women", "gap", "rate"].includes(k);       // shares go in as 54.7 under a "%" header
      const figure = (r, k) => { const v = cell(r, k); return v === null ? "" : share(k) ? Math.round(v * 1000) / 10 : Math.round(v); };
      return { name: t(`g_${kind}`).slice(0, 31), widths: [28, ...cols.map(() => 20)], rows: [[t(`g1_${kind}`), ...cols.map(([k, w]) => `${t(w)}${share(k) ? " (%)" : k === "people" ? "" : " (€)"}`)],
        ...rows(now.who, now.said, kind).map((r) => [place(kind, r.name), ...cols.map(([k]) => figure(r, k))])] };
    };
    const first = Object.keys(STOPS).map((k) => { const x = now.said[k]; return [t(`g_${k}`), ...(k === "people" || x.ok ? STOPS[k](now, x?.ok) : [x.lacks ? t("gLacks", { f: fields(x.lacks) }) : t("gFailed")])]; });
    download(writeXlsx([{ name: t("gSheet"), widths: [24, 18, 60, 80], rows: [[t("gSub", { d: day(now.list.answers.snapshot, { day: "numeric", month: "long", year: "numeric" }) })], [], ...first] }, sheet("departments"), ...(now.who.countries.length ? [sheet("countries")] : [])]), `${t("gFile")}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }
  at.addEventListener("click", (e) => { if (e.target.closest("[data-glance=save]")) save(); });
  return {
    draw,
    parts,
    // Shows a list, or nothing. While the tools work the people are already there; a newer list wins over an older one.
    async show(list) {
      const mine = ++turn;
      if (!list) { now = null; draw(); changed(); return; }
      const who = people(list), before = now;
      now = { list, who, said: null };
      changed();
      if (!before) draw();
      await new Promise((r) => setTimeout(r, 30));                                  // let the page answer before the sums
      if (mine !== turn) return;
      const said = await ask(list, load);
      if (mine !== turn) return;
      now.said = said;
      draw();
      changed();
    },
  };
}
