// The testers' page: pick a test, do three tasks, send the answers yourself. Nothing leaves the page on its own:
// the Content-Security-Policy in index.html allows no connection at all.
import { createI18n } from "../design/i18n.js";
import { TESTS, TEXT, nameOf, taskDone, isEmpty, report } from "./prove.js";

const $ = (id) => document.getElementById(id);
const i18n = createI18n(TEXT, "it");
const t = i18n.t;
const key = (id) => `prova.${id}`;

const read = (id) => { try { return JSON.parse(localStorage.getItem(key(id))) || {}; } catch { return {}; } };
const write = (id, a) => { try { localStorage.setItem(key(id), JSON.stringify(a)); } catch { /* private window: kept until the page closes */ } };
const memory = {};
const answers = (id) => (memory[id] ??= read(id));
const current = () => { const id = location.hash.slice(1); return Object.hasOwn(TESTS, id) ? id : null; };

function el(tag, props = {}, ...kids) {
  const { class: cls, ...rest } = props;
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) k in node ? (node[k] = v) : node.setAttribute(k, v);
  node.append(...kids.filter((k) => k !== null));
  return node;
}

function choices(id, name, legend, options) {
  const a = answers(id);
  return el("fieldset", {}, el("legend", {}, legend), el("div", { class: "opts" }, ...options.map((label, n) =>
    el("label", {}, el("input", { type: "radio", name, checked: a[name] === n, onchange: () => save(id, name, n) }), el("span", {}, label)))));
}

function field(id, name, label, rows = 3) {
  const props = { id: `f-${name}`, value: answers(id)[name] ?? "", oninput: (e) => save(id, name, e.target.value) };
  return el("div", { class: "q" }, el("label", { htmlFor: `f-${name}` }, label),
    rows ? el("textarea", { ...props, rows, maxLength: 1500 }) : el("input", { ...props, type: "text", maxLength: 80, autocomplete: "given-name" }));
}

function save(id, name, value) {
  answers(id)[name] = value;
  write(id, answers(id));
  refresh(id);
}

const day = () => new Date().toLocaleDateString(i18n.lang === "it" ? "it-IT" : "en-GB");

function refresh(id) {
  const a = answers(id), empty = isEmpty(a);
  TESTS[id][i18n.lang].tasks.forEach((task, i) => $(`task-${i}`).classList.toggle("is-done", taskDone(task, a, i)));
  $("text").textContent = empty ? t("empty") : report(id, i18n.lang, a, day());
  $("copy").disabled = empty;
  if ($("share")) $("share").disabled = empty;
  $("clear").hidden = empty;
  $("status").textContent = "";
}

async function copy(id) {
  const text = report(id, i18n.lang, answers(id), day());
  try { await navigator.clipboard.writeText(text); $("status").textContent = t("copied"); }
  catch { $("status").textContent = t("copyFail"); }
}

async function share(id) {
  try { await navigator.share({ text: report(id, i18n.lang, answers(id), day()) }); }
  catch (e) { if (e.name !== "AbortError") await copy(id); }
}

function openLink(test, label) {
  return el("a", { class: "s-btn is-primary go", href: test.url[i18n.lang], target: "_blank", rel: "noopener" }, label, el("span", { class: "s-visually-hidden" }, ` (${t("newTab")})`));
}

function drawTest(id) {
  const test = TESTS[id], c = test[i18n.lang], name = nameOf(test, i18n.lang);
  document.body.className = `l-${test.line}`;
  $("title").textContent = t("title", { name });
  $("lead").textContent = c.lead;
  $("need").replaceChildren(...[t("minutes", { n: test.minutes }), ...c.need].map((n) => el("li", {}, n)));
  const tasks = c.tasks.map((task, i) => el("li", { id: `task-${i}` },
    el("h2", {}, task.goal), el("p", { class: "help" }, task.help),
    task.rate ? choices(id, `r${i}`, t("rateQ"), TEXT[i18n.lang].rate) : null,
    field(id, `t${i}`, task.ask)));
  $("main").replaceChildren(
    el("div", { class: "start" }, openLink(test, t("open", { name })), el("p", {}, t("kept"))),
    el("ol", { class: "line" }, ...tasks),
    el("section", { class: "end" }, el("h2", {}, t("endT")),
      field(id, "extra", c.extra), field(id, "change", t("change")),
      choices(id, "device", t("deviceQ"), TEXT[i18n.lang].device), field(id, "who", t("who"), 0)),
    el("section", { class: "send" }, el("h2", {}, t("sendT")), el("p", {}, t("sendHelp")),
      el("div", { class: "s-actions" },
        navigator.share ? el("button", { type: "button", id: "share", class: "s-btn is-primary", onclick: () => share(id) }, t("share")) : null,
        el("button", { type: "button", id: "copy", class: `s-btn${navigator.share ? "" : " is-primary"}`, onclick: () => copy(id) }, t("copy"))),
      el("p", { id: "status", role: "status" }),
      el("h3", {}, t("preview")), el("pre", { id: "text", tabIndex: 0 }),
      el("button", { type: "button", id: "clear", class: "s-btn is-small", onclick: () => {
        memory[id] = {}; try { localStorage.removeItem(key(id)); } catch { /* nothing kept */ }
        drawTest(id); $("status").textContent = t("cleared"); } }, t("clear"))));
  refresh(id);
}

function drawPick() {
  document.body.className = "";
  $("title").textContent = t("pick");
  $("lead").textContent = t("pickLead");
  $("need").replaceChildren();
  $("main").replaceChildren(el("ul", { class: "pick" }, ...Object.entries(TESTS).map(([id, test]) =>
    el("li", { class: `l-${test.line}` }, el("a", { href: `#${id}` }, el("b", {}, nameOf(test, i18n.lang)), el("span", {}, test[i18n.lang].lead), el("em", {}, t("minutes", { n: test.minutes })))))));
}

function draw() {
  const id = current();
  id ? drawTest(id) : drawPick();
  document.title = `${$("title").textContent} · Domenico Perroni`;
}

i18n.onChange(draw);
i18n.apply();
draw();
addEventListener("hashchange", () => { draw(); scrollTo(0, 0); $("title").focus({ preventScroll: true }); });
