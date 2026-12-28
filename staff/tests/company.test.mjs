// The company at a glance: what the list says by itself, and the tools' figures beside it.
import assert from "node:assert/strict";
import { parseCsv } from "../../design/table.js";
import { FIELDS, columns } from "../../shelf/shelf.js";
import { ask, listOf, people, rows } from "../company.js";
import { TEXT } from "../text.js";

let done = 0;
const test = async (what, f) => { try { await f(); done++; } catch (e) { process.exitCode = 1; console.error(`✗ ${what}\n${e.stack}`); } };
const list = (text, answers = {}) => {
  const table = parseCsv(text, FIELDS), mapping = Object.fromEntries(columns(table).filter((c) => c.key).map((c) => [c.key, c.header]));
  return listOf({ name: "x.csv", table, mapping, answers: { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4, snapshot: "2026-06-30", ...answers } });
};
const HEAD = "nome;matricola;reparto;paese;sesso;data assunzione;data cessazione\n";

await test("who is here, who joined and who left in the twelve months", () => {
  const x = people(list(`${HEAD}Anna;1;Vendite;Italia;F;01/03/2019;\nMarco;2;Vendite;IT;M;01/07/2025;\nLia;3;Care;Polska;F;15/01/2026;31/12/2026
Ugo;4;Care;PL;M;01/03/2019;30/06/2026\nEva;5;Care;PL;F;01/03/2019;30/06/2025\nIvo;6;Care;PL;M;01/09/2026;\nPia;7;;PL;;01/03/2019;\n`));
  assert.deepEqual([x.people, x.women, x.men, x.joined, x.left], [4, 2, 1, 2, 1], "gone on the last day counts as left; a year and a day ago does not; still to join does not count");
  assert.deepEqual(x.departments.map((d) => [d.name, d.people]), [["Vendite", 2], ["Care", 1], ["—", 1]]);
  assert.deepEqual(x.countries.map((d) => [d.name, d.people]), [["IT", 2], ["PL", 2]], "one country, however it is written");
});
await test("without dates, countries or numbers", () => {
  const l = list("nome;reparto\nAnna;Vendite\nMarco;Care\n"), x = people(l);
  assert.deepEqual([x.people, x.joined, x.left, x.countries], [2, null, null, []]);
  assert.deepEqual(l.table.headers, ["employee_id", "reparto"], "names never reach the tools");
  assert.deepEqual(l.table.rows.map((r) => r.employee_id), ["#2", "#3"]);
});
await test("a tool that lacks a column, or does not answer, leaves the others alone", async () => {
  const l = list(`${HEAD}Anna;1;Vendite;Italia;F;01/03/2019;\n`), said = await ask(l, async (tool) => { if (tool === "plan") throw new Error("offline"); return { summary: () => ({ tool }) }; });
  assert.deepEqual(said, { cost: { lacks: ["base_salary"] }, gap: { lacks: ["base_salary", "category|level"] }, exits: { ok: { tool: "retention" } }, ahead: { failed: "offline" } });
});
await test("the tools' figures land on the right line", () => {
  const who = { countries: [{ name: "IT", people: 10 }, { name: "PL", people: 5 }] };
  const said = { cost: { ok: { countries: [{ name: "IT", cost: 500 }] } }, gap: { failed: "" }, exits: { ok: { countries: [{ name: "Italia", headcount: 6, exits: 1, rate: 1 / 6 }, { name: "IT", headcount: 4, exits: 1, rate: 1 / 4 }] } } };
  assert.deepEqual(rows(who, said, "countries").map((r) => [r.name, r.cost, r.each, r.gap, r.rate]), [["IT", 500, 50, null, 0.2], ["PL", null, null, null, null]]);
});
await test("every word is in both languages", () => assert.deepEqual(Object.keys(TEXT.en).sort(), Object.keys(TEXT.it).sort()));
if (!process.exitCode) console.log(`company at a glance: ${done} checks pass`);
