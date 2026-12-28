// The page where the staff list is loaded once: the file, its columns, how pay is written, the password, and the tools
// that will find it. Keeping, locking and opening are in ../shelf/shelf.js, the same files each tool carries.
import { createI18n } from "../design/i18n.js";
import { download, parseCsv, readTable } from "../design/table.js";
import { writeXlsx } from "../design/xlsx.js";
import { FIELDS, columns, guessDay, isPolish, onChange, peek } from "../shelf/shelf.js";
import { shelfDialogs } from "../shelf/strip.js";
import { changes } from "./changes.js";
import { check } from "./check.js";
import { listOf } from "./company.js";
import { glance } from "./glance.js";
import { TEXT } from "./text.js";

// needs: every entry must be in the list; an entry with "|" is satisfied by either
const TOOLS = [
  { id: "budget", line: "budget", url: "../workforce-cost-model/simulator/", needs: ["department", "base_salary"] },
  { id: "plan", line: "budget", url: "../strategic-workforce-plan/tool/", needs: ["department"] },
  { id: "pay", line: "pay", url: "../pay-transparency-readiness-kit/tool/", needs: ["gender", "base_salary", "role|level|category"] },
  { id: "ranges", line: "pay", url: "../equal-value-pay-ranges/tool/", needs: ["gender", "base_salary", "role|category"] },
  { id: "levels", line: "jobs", url: "../job-architecture-and-levelling/tool/", needs: ["role"] },
  { id: "interviews", line: "hire", url: "../recruiting-funnel-analytics/tool/", needs: ["employee_id", "hire_date"] },
  { id: "retention", line: "people", url: "../hr-people-analytics/tool/", needs: ["hire_date", "exit_date"] },
  { id: "survey", line: "people", url: "../engagement-survey-analytics/tool/", needs: [] },
];
const FX = 4.2568;                                      // ECB reference rate used by the budget tool's 2026 rules
const i18n = createI18n(TEXT, "en"), { t } = i18n, $ = (id) => document.getElementById(id), D = shelfDialogs(i18n);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fail = (text) => { const m = $("error"); m.textContent = text || ""; m.classList.toggle("is-shown", Boolean(text)); if (text) m.scrollIntoView({ block: "center" }); };

let file = null, mapping = {}, answers = null, company = "", edit = false, kept = null, done = false, opened = null;
const missing = (keys) => (x) => !x.split("|").some((k) => keys.includes(k));
const named = (keys) => keys.map((k) => k.split("|").map((f) => t(`f_${f}`)).join(` ${t("or")} `)).join(", ");
const G = glance({ at: $("glance"), i18n, url: (id) => TOOLS.find((x) => x.id === id).url, fields: named });
const C = changes({ at: $("changes"), i18n, fail, openKept: () => D.open(kept) });
const have = () => (file ? Object.keys(mapping).filter((k) => mapping[k]) : kept?.keys);

function take(table, name) {
  if (!table.rows.length) throw new Error(t("eEmpty"));
  file = { name, table };
  done = edit = false; opened = null;
  mapping = Object.fromEntries(columns(table).filter((c) => c.key).map((c) => [c.key, c.header]));
  if (!mapping.department && mapping.team) mapping.department = mapping.team, delete mapping.team;
  answers = { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: FX, snapshot: guessDay(table, mapping) };
}
async function load(f) {
  try { take(await readTable(f, { fields: FIELDS }), f.name); fail(""); draw(); overview(); $("steps").scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { fail(t("eFile", { f: f.name, e: e.message })); }
}

// ---- the map: the list on one side, a line to each tool -----------------------------------------------------------------
function drawMap() {
  const keys = have(), lit = Boolean(kept) && !file, o = $("origin");
  const state = file && !done ? "read" : kept ? "kept" : "empty";
  o.dataset.state = state;
  const pick = (label, main) => `<label class="s-btn${main ? " is-primary" : ""}"><input type="file" id="file" accept=".xlsx,.csv,text/csv">${esc(label)}</label>`;
  const btn = (id, label, main) => `<button type="button" class="s-btn${main ? " is-primary" : ""}" id="${id}">${esc(label)}</button>`;
  o.innerHTML = state === "empty"
    ? `<h2>${esc(t("drop"))}</h2><p>${esc(t("dropSub"))}</p><div class="acts">${pick(t("choose"), true)}${btn("sample", t("sample"))}</div><a href="template_staff.csv" download>${esc(t("template"))}</a>`
    : state === "read" ? `<h2>${esc(t("readT", { n: i18n.number(file.table.rows.length) }))}</h2><p>${esc(t("readSub", { f: file.name }))}</p><div class="acts">${pick(t("another"))}</div>`
      : `<h2>${esc(t("keptT", { n: D.about(kept).n }))}</h2><p>${esc(t("keptSub", { d: D.about(kept).d }))}</p><div class="acts">${opened ? "" : btn("see", t("gSee"), true)}${pick(t("another"))}${btn("forget", t("forget"))}</div>`;
  $("stops").innerHTML = TOOLS.map((x) => {
    const lacks = keys ? x.needs.filter(missing(keys)) : [], status = x.id === "survey" ? t("survey")
      : !keys ? "" : lacks.length ? t("lacks", { f: named(lacks) }) : lit ? t("ready") : "";
    return `<li class="l-${x.line}${lit && !lacks.length ? " is-lit" : ""}${lacks.length ? " is-short" : ""}"><i aria-hidden="true"></i><a href="${x.url}?lang=${i18n.lang}"><b>${esc(t(`n_${x.id}`))}</b><span>${esc(t(`w_${x.id}`))}</span>${status ? `<em>${esc(status)}</em>` : ""}</a></li>`;
  }).join("");
  tracks();
}
// The lines are drawn to where the browser put the stops, so they hold at any width and text size.
function tracks() {
  const map = $("map").getBoundingClientRect(), svg = $("tracks"), from = $("origin").getBoundingClientRect(), wide = innerWidth > 860;
  svg.setAttribute("viewBox", `0 0 ${map.width} ${map.height}`);
  const stops = [...document.querySelectorAll("#stops li")], n = stops.length;
  svg.innerHTML = stops.map((li, k) => {
    const b = li.querySelector("i").getBoundingClientRect(), x = b.left - map.left + b.width / 2, y = b.top - map.top + b.height / 2;
    let d;
    if (wide) {
      const gap = 13, x0 = from.right - map.left - 2, y0 = from.top - map.top + from.height / 2 + (k - (n - 1) / 2) * gap, run = Math.abs(y - y0), up = y < y0;
      // lines leave side by side; the outer ones turn first, so none crosses another
      const turn = x0 + 26 + (up ? k : n - 1 - k) * gap, r = Math.min(18, run / 2);
      d = run < 1 ? `M${x0} ${y0}H${x}` : `M${x0} ${y0}H${turn - r}Q${turn} ${y0} ${turn} ${y0 + (up ? -r : r)}V${y + (up ? r : -r)}Q${turn} ${y} ${turn + r} ${y}H${x}`;
    } else {
      const x0 = 5 + k * 6, y0 = from.bottom - map.top - 2, r = 12;
      d = `M${x0} ${y0}V${y - r}Q${x0} ${y} ${x0 + r} ${y}H${x}`;
    }
    return `<path class="${li.className}" d="${d}" pathLength="1" style="--k:${k}"/>`;
  }).join("");
}

// ---- the three steps ------------------------------------------------------------------------------------------------------
const field = (id, label, control, sub = "") => `<div class="s-field"><label for="${id}">${esc(label)}</label>${control}${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
const select = (id, list, value) => `<select id="${id}">${list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
// ---- the check: what would give a wrong number, with the lines to correct
const whole = (x) => i18n.number(Math.round(x)), dayName = (d) => new Intl.DateTimeFormat(i18n.lang === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));
const says = (x) => t(`k_${x.code}`, { c: x.header, v: x.detail?.value ?? x.detail?.values?.join(", ") ?? "", d: x.detail?.date ? dayName(x.detail.date) : "", m: x.detail?.mid ? whole(x.detail.mid) : "" });
let found = [];
function drawCheck() {
  found = check(file.table, mapping, answers);
  const where = (x) => (!x.cells.length ? t("kAll") : x.cells.slice(0, 8).map((c) => c.line).join(", ") + (x.cells.length > 8 ? ` ${t("kMore", { n: i18n.number(x.cells.length - 8) })}` : ""));
  const group = (level, title) => { const xs = found.filter((x) => x.level === level); return xs.length ? `<table class="check is-${level}"><caption>${esc(t(title))}</caption><thead><tr><th scope="col">${esc(t("kWhat"))}</th><th scope="col">${esc(t("kWhere"))}</th></tr></thead><tbody>${xs.map((x) => `<tr><td>${esc(says(x))}</td><td data-label="${esc(t("kWhere"))}">${esc(where(x))}</td></tr>`).join("")}</tbody></table>` : ""; };
  return `<section class="s-card" id="check"><h2><span class="s-step">3</span>${esc(t("kT"))}</h2><p class="s-sub">${esc(found.length ? t("kSub") : t("kClean", { n: i18n.number(file.table.rows.length) }))}</p>
    ${group("fix", "kFix")}${group("look", "kLook")}${found.some((x) => x.cells.length) ? `<button type="button" class="s-btn is-small" id="fixes">${esc(t("kGet"))}</button>` : ""}</section>`;
}
// The lines to correct, by employee number only: no name goes into the file.
function saveFixes() {
  const { rows, lines } = file.table, id = new Map(rows.map((r, i) => [lines?.[i] ?? i + 2, mapping.employee_id ? String(r[mapping.employee_id] ?? "") : ""]));
  const out = found.flatMap((x) => x.cells.map((c) => [c.line, id.get(c.line), x.header, c.value, t(x.level === "fix" ? "kFix" : "kLook"), says(x)])).sort((a, b) => a[0] - b[0]);
  const first = (s) => s[0].toUpperCase() + s.slice(1);
  download(writeXlsx([{ name: t("kSheet"), widths: [8, 18, 22, 22, 16, 90], rows: [[t("kLine"), first(t("f_employee_id")), t("kColumn"), t("kValue"), t("kKind"), t("kWhat")], ...out] }]), `${t("kFile")}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
function drawSteps() {
  $("keeping").innerHTML = "";
  if (!file) { $("steps").innerHTML = done ? `<p class="done" role="status">${esc(t("s3done"))}</p>` : ""; return; }
  const { table } = file, open = edit || !mapping.department, used = FIELDS.filter((f) => mapping[f.key]).length;
  const cols = `<section class="s-card"><h2><span class="s-step">1</span>${esc(t("s1"))}</h2><p class="s-sub">${esc(!mapping.department ? t("s1need") : open ? t("s1sub") : t("s1ok", { n: used }))}</p>
    ${open ? `<div class="s-map two">${FIELDS.map(({ key }) => `<div class="s-map-row${key === "department" && !mapping[key] ? " is-missing" : ""}"><label class="need" for="m-${key}">${esc(t(`f_${key}`))}</label><select class="s-select" id="m-${key}" data-map="${key}"><option value="">${esc(t("notInFile"))}</option>${table.headers.filter(Boolean).map((h) => `<option ${h === mapping[key] ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></div>`).join("")}</div>`
      : `<ul class="found">${FIELDS.filter((f) => mapping[f.key]).map((f) => `<li><b>${esc(t(`f_${f.key}`))}</b> ${esc(mapping[f.key])}</li>`).join("")}</ul><button type="button" class="s-btn is-small" id="edit">${esc(t("change"))}</button>`}</section>`;
  if (!mapping.department) { $("steps").innerHTML = cols; return; }
  const a = answers, pay = mapping.base_salary, polish = mapping.country ? table.rows.some((r) => isPolish(r[mapping.country])) : a.country === "PL";
  const read = `<section class="s-card"><h2><span class="s-step">2</span>${esc(t(pay ? "s2" : "day"))}</h2><p class="s-sub">${esc(t("s2sub"))}</p><div class="s-fields">
    ${field("a-snapshot", t("day"), `<input type="date" id="a-snapshot" value="${esc(a.snapshot)}">`)}
    ${mapping.country ? "" : field("a-country", t("country"), select("a-country", ["IT", "PL", "DE", "ES"].map((c) => [c, t(c)]), a.country), t("countrySub"))}
    ${pay ? field("a-multiplier", t("period"), select("a-multiplier", [1, 12, 13, 14].map((p) => [p, t(`p${p}`)]), a.multiplier)) : ""}
    ${pay && mapping.fte ? field("a-paid", t("basis"), select("a-paid", [["", t("bFull")], ["1", t("bPaid")]], a.paid ? "1" : "")) : ""}
    ${pay && polish ? field("a-pln", t("currency"), select("a-pln", [["", "EUR €"], ["1", "PLN zł"]], a.pln ? "1" : "")) : ""}
    ${pay && polish && a.pln ? field("a-eurPln", t("fx"), `<input type="number" id="a-eurPln" min="1" max="10" step="0.0001" value="${a.eurPln}">`) : ""}</div></section>`;
  const keep = `<section class="s-card"><h2><span class="s-step">4</span>${esc(t("s3"))}</h2><p class="s-sub">${esc(t("s3sub"))}</p><div class="s-fields">${field("company", t("company"), `<input id="company" maxlength="80" autocomplete="off" value="${esc(company)}">`)}</div>
    <div class="s-actions"><button type="button" class="s-btn is-primary" id="keep">${esc(t("keep"))}</button></div></section>`;
  $("steps").innerHTML = cols + read + drawCheck();
  $("keeping").innerHTML = keep;
}
function draw() { drawMap(); drawSteps(); }
// The company at a glance follows every change to the file, its columns and the answers; a kept list needs its password.
function overview() {
  const list = !file ? opened : mapping.department ? listOf({ name: file.name, company, table: file.table, mapping: Object.fromEntries(FIELDS.map(({ key }) => [key, mapping[key] || ""])), answers }) : null;
  G.show(list);
  C.show(list, file ? kept : null, (file ?? opened)?.name === "sample_staff.csv");
}

document.addEventListener("change", (e) => {
  const x = e.target, id = x.id;
  if (id === "file") { const f = x.files[0]; if (f) load(f); return; }
  if (x.dataset.map) { edit = true; mapping = { ...mapping, [x.dataset.map]: x.value }; }
  else if (id === "company") { company = x.value.trim(); return; }
  else if (id.startsWith("a-")) {
    const k = id.slice(2);
    if (k === "multiplier") answers[k] = +x.value;
    else if (k === "paid" || k === "pln") answers[k] = x.value === "1";
    else if (k === "eurPln") { const v = Number(x.value); if (v > 0) answers[k] = v; }
    else if (x.value) answers[k] = x.value;
  } else return;
  draw();
  $(id)?.focus();
  overview();
});
document.addEventListener("click", async (e) => {
  const id = e.target.closest("button")?.id;
  if (id === "edit") { edit = true; draw(); $("m-employee_id").focus(); }
  else if (id === "fixes") saveFixes();
  else if (id === "forget") { if (await D.forget()) { done = false; opened = null; await look(); overview(); } }
  else if (id === "see") {
    const list = kept && await D.open(kept);
    if (list) { opened = list; drawMap(); overview(); $("glance").scrollIntoView({ block: "start", behavior: "smooth" }); }
  } else if (id === "sample") {
    try {
      const r = await fetch("sample_staff.csv");
      if (!r.ok) throw new Error(String(r.status));
      take(parseCsv(await r.text(), FIELDS), "sample_staff.csv");
      company = "Velatura"; answers.snapshot = "2026-06-30";
      fail(""); draw(); overview(); $("steps").scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (err) { fail(t("eFile", { f: "sample_staff.csv", e: err.message })); }
  } else if (id === "keep") {
    company = $("company").value.trim();
    if (await D.keep({ name: file.name, company, table: file.table, mapping: Object.fromEntries(FIELDS.map(({ key }) => [key, mapping[key] || ""])), answers })) {
      opened = listOf({ name: file.name, company, table: file.table, mapping, answers });
      file = null; done = true;
      await look();
      C.show(opened, null, opened.name === "sample_staff.csv");
      $("map").scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
});
const origin = $("origin");
origin.addEventListener("dragover", (e) => { e.preventDefault(); origin.classList.add("is-over"); });
origin.addEventListener("dragleave", () => origin.classList.remove("is-over"));
origin.addEventListener("drop", (e) => { e.preventDefault(); origin.classList.remove("is-over"); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });

async function look() { kept = await peek(); if (!kept) done = false; draw(); }
function words() { $("all-tools").href = i18n.lang === "it" ? "../try/it.html" : "../try/"; }
i18n.apply(); words();
i18n.onChange(() => { words(); draw(); G.draw(); C.draw(); });
onChange(look);
await look();
new ResizeObserver(tracks).observe($("map"));
document.fonts?.ready.then(tracks);
if (typeof indexedDB === "undefined") fail(t("eStorage"));
