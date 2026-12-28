// The check of the staff list: every fault is found on its own line, and a clean list has none.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "../../design/table.js";
import { FIELDS, columns } from "../../shelf/shelf.js";
import { check } from "../check.js";
import { TEXT } from "../text.js";

let done = 0;
const test = (name, fn) => { try { fn(); done++; } catch (e) { console.error(`FAIL ${name}\n${e.message}`); process.exitCode = 1; } };
const ANSWERS = { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4.25, snapshot: "2026-06-30" };
const map = (t) => Object.fromEntries(columns(t).filter((c) => c.key).map((c) => [c.key, c.header]));
const run = (text, more = {}) => { const t = parseCsv(text, FIELDS); return check(t, map(t), { ...ANSWERS, ...more }); };
const brief = (xs) => Object.fromEntries(xs.map((x) => [`${x.code}${x.key ? ` ${x.key}` : ""}`, x.cells.map((c) => c.line)]));

const HEAD = "matricola;reparto;paese;genere;data di nascita;data assunzione;data cessazione;scadenza;fte;ral";
const good = (n) => `${n};Vendite;Italia;${n % 2 ? "F" : "M"};15/05/1985;01/03/2019;;;1;30.000,00`;
const people = Array.from({ length: 8 }, (_, i) => good(i + 1));                       // lines 2 to 9
const list = (...lines) => [HEAD, ...people, ...lines].join("\n");
const one = (line) => brief(run(list(line)));                                          // the fault is on line 10

test("a clean list has nothing to say", () => assert.deepEqual(run(list()), []));
for (const [what, line, want] of [
  ["a total at the bottom", "Totale;;;;;;;;8;240.000,00", { "total employee_id": [10] }],
  ["the same number twice, both lines named", good(3), { "twice employee_id": [4, 10] }],
  ["no employee number", good(""), { "noId employee_id": [10] }],
  ["a day that does not exist", "9;Vendite;IT;F;15/05/1985;31/02/2020;;;1;30.000", { "date hire_date": [10] }],
  ["left before joining", "9;Vendite;IT;F;15/05/1985;01/03/2020;01/02/2020;;1;30.000", { "before exit_date": [10] }],
  ["a contract that ends before it starts", "9;Vendite;IT;F;15/05/1985;01/03/2020;;01/02/2020;1;30.000", { "before contract_end": [10] }],
  ["hired after the day of the list", "9;Vendite;IT;F;15/05/1985;01/09/2026;;;1;30.000", { "later hire_date": [10] }],
  ["hired as a child", "9;Vendite;IT;F;15/05/2010;01/03/2020;;;1;30.000", { "child birth_date": [10] }],
  ["no pay", "9;Vendite;IT;F;15/05/1985;01/03/2020;;;1;", { "noPay base_salary": [10] }],
  ["pay that is a word", "9;Vendite;IT;F;15/05/1985;01/03/2020;;;1;da definire", { "number base_salary": [10] }],
  ["one monthly figure among yearly ones", "9;Vendite;IT;F;15/05/1985;01/03/2020;;;1;2.300,00", { "far base_salary": [10] }],
  ["a share of zero", "9;Vendite;IT;F;15/05/1985;01/03/2020;;;0;30.000", { "share fte": [10] }],
  ["no department", "9;;IT;F;15/05/1985;01/03/2020;;;1;30.000", { "noDepartment department": [10] }],
  ["an unknown country", "9;Vendite;Atlantide;F;15/05/1985;01/03/2020;;;1;30.000", { "land country": [10] }],
  ["a code for women and men it does not know", "9;Vendite;IT;Z;15/05/1985;01/03/2020;;;1;30.000", { "gender gender": [10] }],
  ["a year of birth and a percentage are fine", "9;Vendite;IT;F;1985;01/03/2020;;;80%;30.000", {}],
  ["who has left can lack the pay, and come back with the same number", "3;Vendite;IT;F;15/05/1985;01/03/2015;01/02/2018;;;", {}],
]) test(what, () => assert.deepEqual(one(line), want));

test("dates that can be read both ways are shown with their reading", () => {
  const [x, ...rest] = run("id,department,hire date\n1,Sales,03/04/2024\n2,Sales,05/06/2023\n");
  assert.deepEqual([x.code, x.detail, rest], ["either", { value: "03/04/2024", date: "2024-04-03" }, []]);
  const [y] = run("id,department,hire date,birth date\n1,Sales,03/04/2024,12/31/1980\n2,Sales,05/06/2023,01/02/1990\n");
  assert.deepEqual([y.code, y.key, y.level], ["either", "hire_date", "fix"], "another column writes the month first");
});
test("pay on another scale than the one chosen", () => {
  const month = `id;reparto;ral\n${[1, 2, 3, 4, 5].map((i) => `${i};A;2.${i}00`).join("\n")}`, year = month.replaceAll(";2.", ";32.");
  assert.deepEqual([brief(run(month)), brief(run(month, { multiplier: 13 }))], [{ "monthly base_salary": [] }, {}]);
  assert.deepEqual([brief(run(year)), brief(run(year, { multiplier: 13 }))], [{}, { "yearly base_salary": [] }]);
  const zloty = `id;reparto;ral\n${[1, 2, 3, 4, 5].map((i) => `${i};A;8.${i}00`).join("\n")}`;
  assert.deepEqual(brief(run(zloty, { country: "PL", pln: true })), { "monthly base_salary": [] }, "8,000 zloty is a month's pay");
});
test("codes that do not tell women from men", () => {
  const [x] = run("id;reparto;sesso\n1;A;1\n2;A;2\n");
  assert.deepEqual([x.code, x.detail.values], ["codes", ["1", "2"]]);
});
test("the sample company is clean, but for what it really holds", () => {
  const t = parseCsv(readFileSync(new URL("../sample_staff.csv", import.meta.url), "utf8"), FIELDS);
  assert.deepEqual(brief(check(t, map(t), ANSWERS)), {});
});
test("every remark has its words in both languages", () => {
  const codes = [...new Set([...readFileSync(new URL("../check.js", import.meta.url), "utf8").matchAll(/add\("(\w+)"/g)].map((m) => m[1]))].sort();
  for (const lang of ["en", "it"]) assert.deepEqual(Object.keys(TEXT[lang]).filter((k) => k.startsWith("k_")).map((k) => k.slice(2)).sort(), codes, lang);
  assert.deepEqual(Object.keys(TEXT.en).sort(), Object.keys(TEXT.it).sort());
});
if (!process.exitCode) console.log(`staff check: ${done} checks pass`);
