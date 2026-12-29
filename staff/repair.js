// The check, drawn, and the corrections made in it: what is wrong, in which lines, a field to write what is right, and the
// corrected list as an Excel file. What is wrong is found by ./check.js; the corrections are laid on the file by ./mend.js.
import { download } from "../design/table.js";
import { genders, number } from "../design/values.js";
import { writeXlsx } from "../design/xlsx.js";
import { check } from "./check.js";
import { DAYS, FIGURES, ledger, mend, reader, sheet } from "./mend.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const SHOWN = 20;
// which cells a remark is corrected in, when it is not only its own column; and the remarks where the line itself can go
const CELLS = { before: (key) => ["hire_date", key], child: () => ["hire_date", "birth_date"], total: () => [] };
const CAN_GO = new Set(["total", "twice", "noId"]);
const ALIKE = new Set(["land", "noCountry", "gender", "noDepartment"]);                 // one answer often fits many lines

// i18n; changed(): the list is another one, draw the page again
export function repair({ i18n, changed }) {
  const { t } = i18n;
  let file = null, mapping = {}, answers = null, found = [], slots = [], open = new Set(), said = "";
  const n = (x) => i18n.number(x), first = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const day = (d) => new Intl.DateTimeFormat(i18n.lang === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));
  const says = (x) => t(`k_${x.code}`, { c: x.header, v: x.detail?.value ?? x.detail?.values?.join(", ") ?? "", d: x.detail?.date ? day(x.detail.date) : "", m: x.detail?.mid ? n(Math.round(x.detail.mid)) : "" });
  const written = (v) => (typeof v === "number" ? i18n.number(v, v % 1 ? 2 : 0) : /^\d{4}-\d\d-\d\d$/.test(v) ? day(v) : String(v));
  const idOf = (x) => `${x.code}|${x.key || ""}`;

  // ---- one field: what is in the file now, and the way to write the right value
  function field(lines, key, now, label) {
    const slot = slots.push({ lines, key }) - 1, header = mapping[key], common = `data-slot="${slot}" aria-label="${esc(`${header}, ${label}`)}"`;
    if (DAYS.includes(key)) return `<label><span>${esc(header)}</span><input type="date" ${common} value="${esc(now ?? "")}"></label>`;
    if (FIGURES.includes(key)) return `<label><span>${esc(header)}</span><input type="text" inputmode="decimal" size="10" ${common} value="${typeof now === "number" ? esc(String(now).replace(".", i18n.lang === "it" ? "," : ".")) : ""}"></label>`;
    if (key === "gender") {
      const own = codes();
      return `<label><span>${esc(header)}</span><select ${common}><option value="">–</option><option value="${esc(own.F)}">${esc(t("mWoman"))}</option><option value="${esc(own.M)}">${esc(t("mMan"))}</option></select></label>`;
    }
    const list = ["department", "country"].includes(key) ? ` list="has-${key}"` : "";
    return `<label><span>${esc(header)}</span><input type="text" size="16" autocomplete="off" ${common}${list} value="${esc(now ?? "")}"></label>`;
  }
  // the codes this file already uses for a woman and a man: M is a woman in a Spanish file, and a new F would confuse it
  function codes() {
    const cells = file.table.rows.map((r) => r[mapping.gender]), read = genders(cells), own = {};
    if (read.both) for (const c of cells) { const g = read(c); if (g && !own[g]) own[g] = String(c).trim(); if (own.F && own.M) break; }
    return { F: own.F || "F", M: own.M || "M" };
  }
  function lineRow(x, line, at, read) {
    const r = file.table.rows[at.get(line)], keys = (CELLS[x.code]?.(x.key) ?? [x.key]).filter((k) => mapping[k]), label = t("mLine", { n: line });
    const about = ["employee_id", "role", "department"].filter((k) => mapping[k] && k !== x.key).map((k) => String(r[mapping[k]] ?? "").trim()).filter(Boolean).slice(0, 3).join(" · ");
    const now = (k) => (read[k] ? read[k](r[mapping[k]]) : String(r[mapping[k]] ?? ""));
    const unread = keys.filter((k) => read[k] && now(k) === undefined).map((k) => t("mQuote", { v: String(r[mapping[k]]).trim() })).concat(x.key === "gender" && now("gender") ? [t("mQuote", { v: now("gender").trim() })] : []);
    return `<li><p><b>${esc(label)}</b>${about ? ` ${esc(about)}` : ""}${unread.length ? `<small>${esc(t("mNow", { v: unread.join(", ") }))}</small>` : ""}</p><div>${keys.map((k) => field([line], k, now(k), label)).join("")}
      ${CAN_GO.has(x.code) ? `<button type="button" class="s-btn is-small" data-mend="gone" data-line="${line}" aria-label="${esc(`${t("mGone")}, ${label}`)}">${esc(t("mGone"))}</button>` : ""}</div></li>`;
  }
  function form(x, at, read) {
    let rows = "";
    if (x.code === "codes") {                                                             // a code for women and men nobody can guess: say it once for each
      const lines = new Map();
      for (const [line, i] of at) { const v = String(file.table.rows[i][mapping.gender] ?? "").trim(); if (v) lines.set(v, [...(lines.get(v) || []), line]); }
      if (lines.size > 5) return "";
      rows = [...lines].map(([v, xs]) => many(xs, "gender", t("mCode", { v }))).join("");
    } else {
      if (!x.cells.length) return "";
      if (ALIKE.has(x.code)) {
        const alike = Map.groupBy ? Map.groupBy(x.cells, (c) => c.value) : x.cells.reduce((m, c) => m.set(c.value, [...(m.get(c.value) || []), c]), new Map());
        rows = [...alike].filter(([, cs]) => cs.length > 1).slice(0, SHOWN).map(([v, cs]) => many(cs.map((c) => c.line), x.key, v ? t("mSame", { v }) : t("mEmpty"))).join("");
      }
      rows += x.cells.slice(0, SHOWN).map((c) => lineRow(x, c.line, at, read)).join("");
    }
    const more = x.cells.length - SHOWN, id = idOf(x);
    return `<details data-fold="${esc(id)}"${open.has(id) ? " open" : ""}><summary>${esc(t("mHere"))}</summary><ul class="mend">${rows}</ul>${more > 0 ? `<p class="s-sub">${esc(t("mMore", { n: n(more) }))}</p>` : ""}
      <p class="wrong" role="alert"></p>${x.code === "total" ? "" : `<button type="button" class="s-btn is-small is-primary" data-mend="apply">${esc(t("mApply"))}</button>`}</details>`;
  }
  const many = (lines, key, what) => `<li class="many"><p><b>${esc(what)}</b><small>${esc(t("mLines", { n: n(lines.length) }))}</small></p><div>${field(lines, key, "", what)}</div></li>`;

  // ---- the corrections made, each with its way back
  function made() {
    if (!file.steps.length) return "";
    const what = (s) => {
      const where = s.lines.length === 1 ? t("mLine", { n: s.lines[0] }) : t("mLines", { n: n(s.lines.length) });
      if (s.gone) return `<b>${esc(where)}</b> ${esc(t("mIsGone"))}`;
      const i = file.loaded.rows.findIndex((_, k) => (file.loaded.lines?.[k] ?? k + 2) === s.lines[0]), before = String(file.loaded.rows[i]?.[mapping[s.key]] ?? "").trim();
      return `<b>${esc(where)}</b> ${esc(mapping[s.key] || "")}: ${before ? `<s>${esc(before)}</s>` : esc(t("mWasEmpty"))} <span>${esc(t("mTo", { v: written(s.value) }))}</span>`;
    };
    const items = file.steps.map((s, i) => `<li><p>${what(s)}</p><button type="button" class="s-btn is-small" data-mend="undo" data-step="${i}" aria-label="${esc(`${t("mUndo")}: ${t("mLine", { n: s.lines[0] })}`)}">${esc(t("mUndo"))}</button></li>`).reverse();
    return `<div class="made"><h3>${esc(t("mMade", { n: n(file.steps.length) }))}</h3><ul>${items.slice(0, 5).join("")}</ul>
      ${items.length > 5 ? `<details data-fold="made"${open.has("made") ? " open" : ""}><summary>${esc(t("mOlder", { n: n(items.length - 5) }))}</summary><ul>${items.slice(5).join("")}</ul></details>` : ""}
      <p class="s-sub">${esc(t("mStay"))}</p><div class="s-actions"><button type="button" class="s-btn" data-mend="save">${esc(t("mSave"))}</button>${items.length > 1 ? `<button type="button" class="s-btn" data-mend="none">${esc(t("mNone"))}</button>` : ""}</div></div>`;
  }

  // The section of step 3. file: { name, loaded, steps, table }, where table is what mend() made of the other two.
  function draw(now, columns, how) {
    file = now; mapping = columns; answers = how; slots = [];
    found = check(file.table, mapping, answers);
    const at = new Map(file.table.lines.map((line, i) => [line, i])), read = Object.fromEntries([...DAYS, ...FIGURES].filter((k) => mapping[k]).map((k) => [k, reader(file.table, k, mapping, answers)]));
    const where = (x) => (!x.cells.length ? t("kAll") : x.cells.slice(0, 8).map((c) => c.line).join(", ") + (x.cells.length > 8 ? ` ${t("kMore", { n: n(x.cells.length - 8) })}` : ""));
    const group = (level, title) => {
      const xs = found.filter((x) => x.level === level);
      return xs.length ? `<table class="check is-${level}"><caption>${esc(t(title))}</caption><thead><tr><th scope="col">${esc(t("kWhat"))}</th><th scope="col">${esc(t("kWhere"))}</th></tr></thead><tbody>${xs.map((x) => {
        const f = form(x, at, read);
        return `<tr${f ? ' class="has-form"' : ""}><td>${esc(says(x))}</td><td data-label="${esc(t("kWhere"))}">${esc(where(x))}</td></tr>${f ? `<tr class="form"><td colspan="2">${f}</td></tr>` : ""}`;
      }).join("")}</tbody></table>` : "";
    };
    const known = (k) => (mapping[k] ? `<datalist id="has-${k}">${[...new Set(file.table.rows.map((r) => String(r[mapping[k]] ?? "").trim()).filter(Boolean))].sort().slice(0, 200).map((v) => `<option value="${esc(v)}">`).join("")}</datalist>` : "");
    return `<section class="s-card" id="check"><h2><span class="s-step">3</span>${esc(t("kT"))}</h2><p class="s-sub">${esc(found.length ? t("kSub") : t("kClean", { n: n(file.table.rows.length) }))}</p>
      <p class="said" role="status" tabindex="-1">${esc(said)}</p>${group("fix", "kFix")}${group("look", "kLook")}${known("department")}${known("country")}
      ${found.some((x) => x.cells.length) ? `<button type="button" class="s-btn is-small" data-mend="lines">${esc(t("kGet"))}</button>` : ""}${made()}</section>`;
  }

  // ---- what the buttons do
  function redo(steps, words) {
    file.steps = steps;
    file.table = mend(file.loaded, steps, mapping, answers);
    said = words;
    changed();
    document.querySelector("#check .said")?.focus({ preventScroll: true });
    said = "";
  }
  // Every field filled in anywhere in the check counts, not only those beside the button: nothing written is lost.
  function apply(button) {
    const steps = [], wrong = [];
    for (const e of document.querySelectorAll("#check [data-slot]")) {
      const { lines, key } = slots[+e.dataset.slot], raw = e.value.trim(), was = e.tagName === "SELECT" ? "" : e.defaultValue;
      e.removeAttribute("aria-invalid");
      if (e.validity?.badInput) { wrong.push(e); continue; }
      if (!raw || raw === was) continue;
      let value = raw;
      if (FIGURES.includes(key)) { value = number(raw, i18n.lang === "it"); if (typeof value !== "number") { wrong.push(e); continue; } }
      steps.push({ lines, key, value });
    }
    const line = button.closest("details").querySelector(".wrong");
    if (wrong.length) {
      wrong.forEach((e) => { e.setAttribute("aria-invalid", "true"); e.closest("details").open = true; });
      wrong[0].closest("details").querySelector(".wrong").textContent = t("mWrong");
      wrong[0].focus();
      return;
    }
    if (!steps.length) { line.textContent = t("mNothing"); return; }
    steps.sort((a, b) => b.lines.length - a.lines.length);                                // the answer for one line wins over the one for many
    redo([...file.steps, ...steps], t(steps.length === 1 ? "mDone1" : "mDone", { n: n(steps.length) }));
  }
  function saveLines() {                                                                  // by employee number only: no name goes into the file
    const id = new Map(file.table.rows.map((r, i) => [file.table.lines[i], mapping.employee_id ? String(r[mapping.employee_id] ?? "") : ""]));
    const out = found.flatMap((x) => x.cells.map((c) => [c.line, id.get(c.line), x.header, c.value, t(x.level === "fix" ? "kFix" : "kLook"), says(x)])).sort((a, b) => a[0] - b[0]);
    download(writeXlsx([{ name: t("kSheet"), widths: [8, 18, 22, 22, 16, 90], rows: [[t("kLine"), first(t("f_employee_id")), t("kColumn"), t("kValue"), t("kKind"), t("kWhat")], ...out] }]), `${t("kFile")}.xlsx`, XLSX);
  }
  function saveList() {                                                                   // the person's own file, whole, with the corrections in
    const all = sheet(file.table, mapping, answers), log = ledger(file.loaded, file.steps, mapping);
    download(writeXlsx([{ name: t("mSheet"), rows: [all.headers, ...all.rows] },
      { name: t("mLog"), widths: [8, 18, 24, 24, 24], rows: [[t("kLine"), t("mNumber"), t("kColumn"), t("mBefore"), t("mAfter")], ...log.map((c) => [c.line, c.id, c.header, c.before, c.gone ? t("mIsGone") : c.after])] }]),
    `${file.name.replace(/\.[^.]*$/, "")}_${t("mFile")}.xlsx`, XLSX);
  }
  document.addEventListener("toggle", (e) => { const id = e.target.dataset?.fold; if (id) open[e.target.open ? "add" : "delete"](id); }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mend]"), does = b?.dataset.mend;
    if (does === "apply") apply(b);
    else if (does === "gone") redo([...file.steps, { lines: [+b.dataset.line], gone: true }], t("mDone1"));
    else if (does === "undo") redo(file.steps.filter((_, i) => i !== +b.dataset.step), t("mUndone"));
    else if (does === "none") redo([], t("mUndone"));
    else if (does === "lines") saveLines();
    else if (does === "save") saveList();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.("#check input[data-slot]")) { e.preventDefault(); apply(e.target); } });
  return { draw, left: () => ({ fix: found.filter((x) => x.level === "fix").length, look: found.filter((x) => x.level === "look").length }), reset: () => { open = new Set(); said = ""; } };
}
