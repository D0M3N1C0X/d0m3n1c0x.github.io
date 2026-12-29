// The calendar of what the company owes, drawn: the dates ahead on a line, then what holds every day of the year. What is
// owed comes from ./duties.js, which asks the two tools that hold the law.
import { download } from "../design/table.js";
import { agenda, events, inquire, staffOf, writeIcs } from "./duties.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// at: the element; url(tool): the folder of "pay" or "ai"; changed(): the calendar is not what it was
export function calendar({ at, i18n, url, changed = () => {} }) {
  const { t } = i18n, load = (tool) => import(new URL(`${url(tool)}calendar.js`, location.href));
  let list = null, staff = null, said = null, lang = "", ai = true, turn = 0;
  const n = (x) => i18n.number(x, 0), it = () => i18n.lang === "it";
  const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(it() ? "it-IT" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const land = (c) => { if (/^[A-Z]{2}$/.test(c)) try { return new Intl.DisplayNames([i18n.lang], { type: "region" }).of(c); } catch { /* not a code */ } return c; };
  const lands = (xs) => xs.map((c) => land(c.country)).join(", ");
  const answers = () => ({ pay: said.pay, ai: ai ? said.ai : null }), pct = (x) => i18n.percent(x, 0);
  const again = (c) => t(c.every === 1 ? "oEvery1" : "oEvery3");
  // how sure the date is, for one country
  const sure = (c) => [t(`oLaw_${c.law}`), c.draft ? t("oDraft", { a: day(c.draft.dated), b: day(c.draft.first), y: c.draft.first.slice(0, 4) - 1 }) : ""].filter(Boolean).join(" ");
  const nears = () => (said.pay ?? []).filter((c) => c.near).map((c) => t(c.every ? "oNear" : "oNearFirst", { c: land(c.country), n: n(c.workers), f: n(c.near.floor), d: day(c.near.first), e: t(c.near.every === 1 ? "oEvery1" : "oEvery3") }));
  const TITLE = { report: () => t("oReport"), remedy: () => t("oRemedy"), ai: () => t("oAi") };
  const WHY = { report: () => t("oReportWhy"), remedy: (e) => t("oRemedyWhy", { p: pct(e.countries[0].threshold) }), ai: () => t("oAiWhy") };

  function stop(e) {
    const inner = e.kind === "ai" ? `<details><summary>${esc(t("oAiList", { n: n(e.items.length) }))}</summary><ul class="plain">${e.items.map((o) => `<li>${esc(o.name)} <small>${esc(o.article)}</small></li>`).join("")}</ul></details>`
      : e.kind === "report" ? `<ul class="where">${e.countries.map((c) => `<li class="is-${c.law}"><b>${esc(land(c.country))}</b><span>${esc(t("oPeople", { n: n(c.workers) }))}, ${esc(again(c))}</span><small>${esc(sure(c))}</small></li>`).join("")}</ul>`
        : `<p class="lands">${esc(lands(e.countries))}</p>`;
    return `<li class="l-${e.kind === "ai" ? "jobs" : "pay"}" data-duty="${e.kind}"><time datetime="${e.date}">${esc(day(e.date))}</time><h3>${esc(TITLE[e.kind]())}</h3><p>${esc(WHY[e.kind](e))}</p>${inner}</li>`;
  }
  function always({ yearly, answer, now, rules }) {
    const pay = yearly.length ? `<li><b>${esc(t("oYearly"))}</b><small>${esc(t("oYearlyWhy", { c: lands(yearly) }))}</small></li><li><b>${esc(t("oAnswer", { n: n(answer) }))}</b><small>${esc(t("oAnswerWhy", { c: lands(yearly) }))}</small></li>` : "";
    const inForce = now.map((o) => `<li><b>${esc(o.name)}</b><small>${esc(t("oSince", { a: it() ? o.article.replace("Art.", "art.") : o.article, d: day(o.from) }))}${o.key === "O02" ? ` ${esc(t("oBan"))}` : ""}</small></li>`).join("");
    const local = rules.map((c) => `<details><summary>${esc(t("oRules", { c: land(c.country), n: n(c.rules.length) }))}</summary><ul class="plain">${c.rules.map((r) => `<li><b>${esc(r.name)}</b> ${esc(r.timing)}. <small>${esc(r.source)}</small></li>`).join("")}</ul></details>`).join("");
    return `${pay || inForce ? `<h3>${esc(t("oAlways"))}</h3><ul class="held">${pay}${inForce}</ul>` : ""}${local ? `<h3>${esc(t("oBefore"))}</h3><p class="s-sub">${esc(t("oBeforeSub"))}</p>${local}` : ""}`;
  }
  function draw() {
    if (!list) { at.innerHTML = ""; return; }
    if (said && lang !== i18n.lang) { ask(); return; }                              // the AI duties come in the page's language
    const head = `<h2 id="h-duties">${esc(t("oTitle"))}</h2><p class="s-sub">${esc(t("oSub"))}</p>`;
    if (!said) { at.innerHTML = `<section class="s-card" id="duties" aria-labelledby="h-duties" aria-busy="true">${head}<p>${esc(t("gWait"))}</p></section>`; return; }
    const a = agenda(answers()), near = nears(), checked = [...new Set((said.pay ?? []).map((c) => c.checked).filter(Boolean))].sort()[0], outside = said.pay && !said.pay.length;
    at.innerHTML = `<section class="s-card" id="duties" aria-labelledby="h-duties">${head}
      ${outside ? `<p>${esc(t("oOutside"))}</p>` : `<label class="tick"><input type="checkbox" id="o-ai"${ai ? " checked" : ""}> <span>${esc(t("oUses"))}</span></label>
      ${!said.pay || !said.ai ? `<p class="warn">${esc(t("oSilent"))}</p>` : ""}
      ${a.ahead.length ? `<ol class="dates">${a.ahead.map(stop).join("")}</ol>` : ""}
      ${a.none.length ? `<p>${esc(t("oNone", { c: a.none.map((c) => `${land(c.country)} (${n(c.workers)})`).join(", ") }))}</p>` : ""}
      ${near.map((x) => `<p class="finding">${esc(x)}</p>`).join("")}
      ${a.ahead.length ? `<div class="s-actions"><button type="button" class="s-btn is-primary" data-duties="save">${esc(t("oSave"))}</button><small>${esc(t("oSaveSub"))}</small></div>` : ""}
      ${always(a.always)}
      <p class="s-sub note">${esc(t("oNote"))}${checked ? ` ${esc(t("oChecked", { d: day(checked) }))}` : ""}</p>
      <p class="more"><a href="${esc(url("pay"))}?lang=${i18n.lang}">${esc(t("n_pay"))}</a> <a href="${esc(url("ai"))}?lang=${i18n.lang}">${esc(t("oAiTool"))}</a></p>`}</section>`;
  }
  // each event in words
  function file() {
    const site = new URL(url("pay"), location.href).href, kit = new URL(url("ai"), location.href).href;
    return events(answers()).map((e) => {
      const c = e.country, open = c && c.law !== "national" ? ` (${t("oConfirm")})` : "";
      const note = e.kind === "ai" ? [t("oAiWhy"), ...e.items.map((o) => `- ${o.name} (${o.article})`), kit] : [e.kind === "report" ? `${t("oReportWhy")} ${t("oPeople", { n: n(c.workers) })}, ${again(c)}.` : t("oRemedyWhy", { p: pct(c.threshold) }), sure(c), it() ? "" : c.instrument, site];
      return { ...e, title: e.kind === "ai" ? t("oAi") : `${TITLE[e.kind]()}: ${land(c.country)}${open}`, note: [...note.filter(Boolean), t("oNote")].join("\n") };
    });
  }
  // the dates ahead in words, for the report; null when there are none
  function parts() {
    const a = said && agenda(answers());
    return a?.ahead.length ? { rows: [[t("oWhen"), t("oWhat"), t("oWhere")], ...a.ahead.map((e) => [day(e.date), TITLE[e.kind](), e.countries.length ? e.countries.map((c) => `${land(c.country)}${c.law === "national" ? "" : "*"}`).join(", ") : t("oEverywhere")])],
      note: [a.ahead.some((e) => e.countries.some((c) => c.law !== "national")) ? `* ${t("oStar")}` : "", t("oNote")].filter(Boolean).join(" ") } : null;
  }
  async function ask() {
    const mine = ++turn, asked = i18n.lang, x = await inquire(staff, load, asked);
    if (mine !== turn) return;
    said = x; lang = asked;
    draw();
    changed();
  }
  at.addEventListener("change", (e) => { if (e.target.id !== "o-ai") return; e.stopPropagation(); ai = e.target.checked; draw(); at.querySelector("#o-ai").focus(); changed(); });
  at.addEventListener("click", (e) => { if (e.target.closest("[data-duties=save]")) download(writeIcs(file(), new Date().toISOString().replace(/[-:]|\.\d+/g, "")), `${t("oFile")}.ics`, "text/calendar"); });
  return {
    draw, parts,
    show(next) {
      const now = next && staffOf(next), same = staff && now && JSON.stringify(now) === JSON.stringify(staff);
      list = next; staff = now;
      if (!list) { turn++; said = null; draw(); changed(); return; }
      if (same) return;                                                             // the same people in the same places owe the same
      if (!said) draw();
      ask();
    },
  };
}
