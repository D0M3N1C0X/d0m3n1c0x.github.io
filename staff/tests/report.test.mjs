// The report: every part that is on the page is in it, in order, and nothing in the file can change its shape.
import assert from "node:assert/strict";
import { word } from "../../design/docx.js";
import { blocks, round } from "../report.js";
import { TEXT } from "../text.js";

let done = 0;
const test = (name, fn) => { try { fn(); done++; } catch (e) { console.error(`FAIL ${name}\n${e.stack}`); process.exitCode = 1; } };
const t = (k, v = {}) => { assert.ok(k in TEXT.en, k); return TEXT.en[k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? ""); };
const glance = { stops: [{ name: "People", value: "40", what: "people, 50% of them women", note: "2 joined." }, { name: "Cost", value: "", what: "The list has no base pay.", note: "" }], finding: "Care loses people fastest.", tables: [{ title: "Departments", rows: [["Department", "People"], ["Care **&** <Co>", "40"]], note: "" }] };
const parts = { company: "Acme", day: "30 June 2026", words: "", glance, trial: null, changes: null, check: null, home: "https://example.org" };
const heads = (p) => blocks(p, t).filter((b) => b.h2).map((b) => b.h2);

test("the smallest report: the figures, the tables, how to read them", () => {
  assert.deepEqual(heads(parts), ["In short", "Departments", "How to read the figures"]);
  const li = blocks(parts, t).filter((b) => b.li).map((b) => b.li);
  assert.deepEqual(li, ["**40** people, 50% of them women.", "**Cost:** The list has no base pay.", "**People.** 2 joined."]);
});
test("the decision and the changes come before the tables, the person's words before everything", () => {
  const p = { ...parts, words: "First.\n\n **Second**. ", check: { fix: 1, look: 2 }, trial: { head: "It costs more.", decisions: ["A raise."], rows: [["What", "Today"], ["People", "40"]], note: "A year." }, changes: { since: "31 May 2026", lines: ["Joined: 2"], bill: null } }, b = blocks(p, t);
  assert.deepEqual(heads(p), ["In short", "The decision being considered", "What changed since 31 May 2026", "Departments", "How to read the figures"]);
  assert.deepEqual(b.slice(2, 4), [{ p: "First." }, { p: "Second." }]);
  assert.match(b.filter((x) => x.li).at(-1).li, /1 to correct, 2 to look at/);
});
test("a name written in the file stays text in Word and on the page", () => {
  const { writeDocx, toHtml } = word({ ink: "000000", soft: "000000", line: "000000", fill: "FFFFFF" }), b = blocks(parts, t), xml = new TextDecoder().decode(writeDocx(b));
  assert.match(xml, /Care &amp; &lt;Co&gt;/);
  assert.match(toHtml(b), /Care &amp; &lt;Co&gt;/);
});
test("money in the tables", () => assert.deepEqual([180769442, 832627, 46934, -1234567].map(round), [180769000, 832600, 46900, -1235000]));
if (!process.exitCode) console.log(`report: ${done} checks pass`);
