// What the company owes, put in order of date, and the calendar file.
//
//   node staff/tests/duties.test.mjs [FOLDER]      with FOLDER, the tools' repositories, the two kits answer for themselves
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { agenda, events, inquire, staffOf, writeIcs } from "../duties.js";

let done = 0;
const test = async (what, f) => { try { await f(); done++; } catch (e) { process.exitCode = 1; console.error(`✗ ${what}\n${e.stack}`); } };
const list = (rows, mapping, country = "PL") => ({ mapping, answers: { snapshot: "2026-06-30", country }, table: { headers: Object.keys(rows[0]), rows, decimalComma: false } });
const pay = (country, x = {}) => ({ country, workers: 300, law: "national", instrument: "Act", checked: "2026-12-29", every: 1, reports: ["2027-06-07", "2028-06-07"], remedy: "2027-12-07", yearly: true, answer: 2, threshold: 0.05, near: null, draft: null, ...x });
const ai = { now: [{ key: "O01" }], ahead: { from: "2027-12-02", items: [{ key: "O04" }, { key: "O05" }] }, countries: [], checked: "2026-12-28" };

await test("the people of each country, however it is written; those who left are not counted", () => {
  const rows = [["Italy", ""], ["IT", ""], ["Italia", "2026-01-10"], ["Polska", ""]].map(([c, z], i) => ({ id: `${i}`, c, z }));
  assert.deepEqual(staffOf(list(rows, { employee_id: "id", country: "c", exit_date: "z" })), { IT: 2, PL: 1 });
  assert.deepEqual(staffOf(list(rows, { employee_id: "id" })), { PL: 4 }, "without a column, the country the person gave");
});
await test("in order of date, countries together, a report that comes back only once", () => {
  const a = agenda({ pay: [pay("IT"), pay("ES", { every: 3, reports: ["2031-06-07"], remedy: "2031-12-07" }), pay("DE", { yearly: false }), pay("FR", { every: 0, reports: [], remedy: null, yearly: false })], ai });
  assert.deepEqual(a.ahead.map((e) => [e.date, e.kind, e.countries.map((c) => c.country).join()]), [["2027-06-07", "report", "IT,DE"], ["2027-12-02", "ai", ""], ["2027-12-07", "remedy", "IT,DE"], ["2031-06-07", "report", "ES"], ["2031-12-07", "remedy", "ES"]]);
  assert.deepEqual([a.none.map((c) => c.country), a.always.yearly.map((c) => c.country), a.always.now.length], [["FR"], ["IT", "ES"], 1]);
});
await test("a tool that does not answer, no AI, no country of the Union", async () => {
  const x = await inquire({ IT: 1 }, async (tool) => { if (tool === "ai") throw new Error("away"); return { duties: async () => [pay("IT")] }; }, "en");
  assert.equal(x.ai, null);
  assert.deepEqual(agenda(x).ahead.map((e) => e.kind), ["report", "remedy"]);
  assert.deepEqual(agenda({ pay: null, ai }).ahead.map((e) => e.kind), ["ai"]);
  assert.deepEqual([agenda({ pay: [], ai }).ahead, events({ pay: [], ai })], [[], []]);
});
await test("the calendar file: whole days, folded lines, reminders, ids that do not change", () => {
  const es = events({ pay: [pay("IT")], ai }).map((e) => ({ ...e, title: "Divario; Italia, è così", note: `Prima riga\nseconda ${"perché ".repeat(30)}` }));
  assert.deepEqual(es.map((e) => e.id), ["pay-report-IT-2027-06-07", "ai-high-risk-2027-12-02", "pay-remedy-IT-2027-12-07", "pay-report-IT-2028-06-07"]);
  const ics = writeIcs(es, "20261229T120000Z"), lines = ics.split("\r\n");
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75) && ics.endsWith("END:VCALENDAR\r\n"));
  const flat = ics.replace(/\r\n /g, "");
  assert.match(flat, /DTSTART;VALUE=DATE:20270607\r\nDTEND;VALUE=DATE:20270608\r\nSUMMARY:Divario\\; Italia\\, è così\r\nDESCRIPTION:Prima riga\\nseconda perché/);
  assert.equal(flat.match(/BEGIN:VEVENT/g).length, 4); assert.equal(flat.match(/TRIGGER:-P\d+D/g).length, 8);
});
if (process.argv[2]) await test("the two kits, as they are now, answer in the shape the page reads", async () => {
  const repo = { pay: "pay-transparency-readiness-kit", ai: "ai-act-hr-readiness-kit" };
  const load = async (tool) => { const web = resolve(process.argv[2], repo[tool], "web"), cfg = JSON.parse(readFileSync(join(web, "inputs.json"), "utf8")), m = await import(pathToFileURL(join(web, "calendar.js"))); return { duties: (staff, o) => m.duties(staff, { ...o, cfg, ...(tool === "pay" ? { today: "2026-12-29" } : {}) }) }; };
  for (const lang of ["en", "it"]) {
    const x = await inquire({ IT: 1053, ES: 60, PL: 160 }, load, lang), a = agenda(x);
    assert.ok(a.ahead.length >= 4 && a.always.now.length && a.always.rules.length === 3 && a.always.yearly.length === 2);
    for (const e of a.ahead) { assert.match(e.date, /^20\d\d-\d\d-\d\d$/); for (const c of e.countries) assert.ok(["national", "waiting", "unread"].includes(c.law) && c.threshold > 0); for (const o of e.items) assert.ok(o.name && o.article); }
  }
});
if (!process.exitCode) console.log(`duties: ${done} checks pass`);
