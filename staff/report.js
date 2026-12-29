// A report for the management in Word: what is on the page, in the order a reader who was not there needs it. It works
// nothing out. Each part of the page hands over what it shows, already in words, so the report and the page say the same.
//
//   round(v)          -> euro as the tables of the report write them
//   blocks(parts, t)  -> the document, as ../design/docx.js takes it. Pure.
//     parts: { company, day, words, glance, trial, changes, duties, check: { fix, look }, home }      trial, changes, duties: or null
//   report({ at, i18n, parts }) -> { draw, ready(on) }                parts(): the parts as they are now, or null
import { download } from "../design/table.js";
import { word } from "../design/docx.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const { writeDocx, toHtml } = word({ ink: "141A46", soft: "5A6178", line: "CCD2EA", fill: "E9ECFA" });
const plain = (s) => String(s ?? "").replaceAll("**", "");                    // ** in a name of the file is not bold

// Money in a table of the report: whole figures line up, and the last digits of an estimate say nothing.
export const round = (v) => { const by = Math.abs(v) >= 1e6 ? 1000 : 100; return Math.round(v / by) * by; };

export function blocks({ company, day, words, glance, trial, changes, duties, check, home }, t) {
  const out = [{ h1: company ? t("rTitleOf", { c: plain(company) }) : t("rTitle") }, { small: t("rDay", { d: day }) }];
  for (const p of String(words ?? "").split(/\n+/).map((x) => plain(x).trim()).filter(Boolean)) out.push({ p });
  out.push({ h2: t("rShort") });
  glance.stops.forEach((s, i) => out.push({ li: !i ? `**${plain(s.value)}** ${plain(s.what)}.` : s.value ? `**${plain(s.name)}: ${plain(s.value)}** ${plain(s.what)}.` : `**${plain(s.name)}:** ${plain(s.what)}` }));
  if (glance.finding) out.push({ p: plain(glance.finding) });
  if (trial) {
    out.push({ h2: t("rTrial") }, { p: `**${trial.head}**` });
    for (const d of trial.decisions) out.push({ li: plain(d) });
    out.push({ table: trial.rows.map((r) => r.map(plain)), widths: [46, 20, 20, 18] }, { small: trial.note });
  }
  if (changes) {
    out.push({ h2: t("rChanges", { d: changes.since }) });
    for (const l of changes.lines) out.push({ li: plain(l) });
    if (changes.bill) out.push({ table: changes.bill, widths: [60, 26] });
  }
  if (duties) out.push({ h2: t("oTitle") }, { table: duties.rows.map((r) => r.map(plain)), widths: [22, 40, 38] }, { small: duties.note });
  for (const x of glance.tables) out.push({ h2: x.title }, { table: x.rows.map((r) => r.map(plain)), widths: x.rows[0].map((_, i) => (i ? 16 : 28)) }, ...(x.note ? [{ small: x.note }] : []));
  out.push({ h2: t("rRead") });
  for (const s of glance.stops) if (s.note) out.push({ li: `**${plain(s.name)}.** ${plain(s.note)}` });
  if (check && (check.fix || check.look)) out.push({ li: `**${t("kT")}.** ${t("rCheck", { a: check.fix, b: check.look })}` });
  out.push({ small: t("rFoot", { u: home }) });
  return out;
}

export function report({ at, i18n, parts }) {
  const { t } = i18n;
  let on = false, words = "", open = false;
  const make = () => { const p = parts(); return p && blocks({ ...p, words }, t); };
  function preview() { const box = at.querySelector("#r-paper"), b = open && make(); if (box) box.innerHTML = b ? toHtml(b) : ""; }
  function draw() {
    if (!on) { at.innerHTML = ""; return; }
    at.innerHTML = `<section class="s-card" id="report" aria-labelledby="h-report"><h2 id="h-report">${esc(t("rCard"))}</h2><p class="s-sub">${esc(t("rSub"))}</p>
      <div class="s-field"><label for="r-words">${esc(t("rWords"))}</label><textarea id="r-words" rows="3" maxlength="1500">${esc(words)}</textarea></div>
      <div class="s-actions"><button type="button" class="s-btn is-primary" id="r-save">${esc(t("rSave"))}</button></div>
      <details${open ? " open" : ""}><summary>${esc(t("rSee"))}</summary><div id="r-paper" lang="${i18n.lang}"></div></details></section>`;
    preview();
  }
  at.addEventListener("input", (e) => { if (e.target.id === "r-words") { words = e.target.value; preview(); } });
  at.addEventListener("change", (e) => e.stopPropagation());
  at.addEventListener("toggle", (e) => { open = e.target.open; preview(); }, true);
  at.addEventListener("click", (e) => {
    const b = e.target.closest("#r-save") && make();
    if (b) download(writeDocx(b, { title: b[0].h1, lang: i18n.lang === "it" ? "it-IT" : "en-GB" }), `${t("rFile")}_${parts().iso}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  });
  return { draw, ready(now) { on = now; draw(); } };
}
