// The staff shelf without a browser: which columns stay, what each tool receives, and what an anonymous survey may know.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "../../design/table.js";
import { FIELDS, columns, genders, guessDay, headcount, roles, view } from "../shelf.js";

let n = 0;
const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`failed: ${name}\n${e.message}`); process.exitCode = 1; } };
const listOf = (text, answers = {}, mapping) => {
  const table = parseCsv(text, FIELDS), cols = columns(table, mapping).filter((c) => c.keep);
  return { name: "f.csv", company: "", saved: "2026-12-23", table, mapping: Object.fromEntries(cols.filter((c) => c.key).map((c) => [c.key, c.header])), answers: { paid: false, snapshot: "2026-12-31", ...answers } };
};
const kinds = (text, mapping) => Object.fromEntries(columns(parseCsv(text, FIELDS), mapping).map((c) => [c.header, c.kind]));

test("names, emails and tax codes never stay, whatever the column is called", () => {
  const k = kinds("Matricola;Cognome;Nome;Codice fiscale;Reparto;RAL;Contatto;Rif;Note;Indennità turno;Ore straordinario\n1;Rossi;Anna;RSSNNA80A41F205X;Sales;30.000,00;a@b.it;RSSNNA80A41F205X;ok;100;3\n");
  assert.deepEqual(k, { Matricola: "field", Cognome: "personal", Nome: "personal", "Codice fiscale": "personal", Reparto: "field", RAL: "field", Contatto: "personal", Rif: "personal", Note: "other", "Indennità turno": "pay", "Ore straordinario": "other" });
});
test("an email used as the employee number does not stay either", () => assert.equal(kinds("employee_id,department\na@b.com,Sales\n").employee_id, "personal"));
test("unknown columns stay only if the person asks", () => assert.equal(columns(parseCsv("department,union member\nA,yes\n", FIELDS))[1].keep, false));
test("the choices made in a tool win over the guesses", () => {
  const cols = columns(parseCsv("who,unit,salary,pay\n1,A,10,20\n", FIELDS), { employee_id: "who", base_salary: "pay", department: "" });
  assert.deepEqual(cols.map((c) => c.key), ["employee_id", null, null, "base_salary"]);
});
test("cells are read from the whole column before anyone is left out", () => {
  const list = listOf("id;department;role;sesso;salary;fte;hire_date;exit_date\n1;A;Clerk;M;1.234,50;0.5;03/04/2020;\n2;A;Clerk;H;30.000;1.000;04/05/2021;\n3;A;Clerk;H;31.000;0.875;01/31/2020;06/30/2026\n"), v = view(list);
  assert.deepEqual(v.table.rows.map((r) => [r.sesso, r.salary, r.fte, r.hire_date]), [["F", 1234.5, 0.5, "2020-03-04"], ["M", 30000, 1, "2021-04-05"]]);
  assert.deepEqual(roles(list).map((r) => [r.women, r.men]), [[1, 1]]);
});
test("what cannot be read stays as it was written", () => {
  const v = view(listOf("id,department,salary,hire_date,birth_date\n1,A,ask Anna,soon,1980\n"));
  assert.deepEqual(v.table.rows[0], { id: "1", department: "A", salary: "ask Anna", hire_date: "soon", birth_date: "1980" });
});

const STAFF = "employee_id,department,role,level,gender,birth_date,fte,base_salary,shift_allowance,hire_date,exit_date,contract_end\n"
  + "1,Sales,Agent,L1,F,1980-01-01,0.5,30000,100,2020-01-01,,\n2,Sales,Agent,L1,M,1981-01-01,1,31000,0,2020-01-01,2026-06-30,\n3,Sales,Agent,L2,M,1981-01-01,1,33000,0,2020-01-01,2027-03-31,2027-12-31\n";
test("a tool that does not know leavers does not see them, and a future exit ends the contract", () => {
  const v = view(listOf(STAFF), { keys: ["employee_id", "department", "base_salary", "contract_end"], others: false });
  assert.equal(v.left, 1);
  assert.deepEqual(v.table.rows.map((r) => [r.employee_id, r.contract_end]), [["1", ""], ["3", "2027-03-31"]]);
  assert.deepEqual(v.table.lines, [2, 4]);
  assert.ok(!v.table.headers.includes("birth_date") && !v.table.headers.includes("shift_allowance") && !v.table.headers.includes("exit_date"));
  assert.ok(v.table.rows.every((r) => !("birth_date" in r) && !("gender" in r)));
});
test("a file with exit dates and no contract ends still ends the contract of who is leaving", () => {
  const v = view(listOf("id,department,exit_date\n1,A,\n2,A,2027-02-28\n"), { keys: ["department", "contract_end"] });
  assert.deepEqual(v.table.rows.map((r) => r[v.mapping.contract_end]), ["", "2027-02-28"]);
});
test("a tool that studies leavers receives them all", () => assert.equal(view(listOf(STAFF), { gone: true }).table.rows.length, 3));
test("pay in the file is full-time: what part-timers are paid, for tools that divide by hours", () => {
  const list = listOf(STAFF), v = view(list, { paid: true, keys: ["base_salary", "fte"] });
  assert.deepEqual(v.table.rows.map((r) => Number(r.base_salary)), [15000, 33000]);
  assert.equal(v.answers.paid, true);
  assert.deepEqual(v.table.headers, ["fte", "base_salary", "shift_allowance"]);
  assert.equal(Number(view(listOf(STAFF, { paid: true }), { paid: true }).table.rows[0].base_salary), 30000, "already what is paid");
  assert.equal(list.table.rows[0].base_salary, "30000", "the kept list is not changed");
});
test("zloty become euro on Polish rows only, once", () => {
  const list = listOf("id,department,country,salary,night allowance\n1,A,Polska,85136,425.68\n2,A,IT,30000,100\n", { pln: true, eurPln: 4.2568 }), v = view(list, { euro: true });
  assert.deepEqual(v.table.rows.map((r) => [Number(r.salary), Number(r["night allowance"])]), [[20000, 100], [30000, 100]]);
  assert.equal(v.answers.pln, false);
  assert.equal(view(list).table.rows[0].salary, 85136);
});
test("roles carry no person, only titles, levels and how many", () => {
  assert.deepEqual(roles(listOf(STAFF)), [{ title: "Agent", level: "L1", people: 1, women: 1, men: 0, family: "Sales" }, { title: "Agent", level: "L2", people: 1, women: 0, men: 1, family: "Sales" }]);
});

test("women and men in a role are counted only when the codes are clear", () => {
  const read = (...codes) => { const g = genders(codes); return g && codes.map(g); };
  assert.deepEqual(read("F", "M"), ["women", "men"]);
  assert.deepEqual(read("M", "H"), ["women", "men"], "Spanish: mujer, hombre");
  assert.deepEqual(read("D", "U"), ["women", "men"], "Italian: donna, uomo");
  assert.deepEqual(read("w", "m", "d"), ["women", "men", ""], "German: divers is neither");
  assert.deepEqual(read("K", "M"), ["women", "men"], "Polish");
  assert.equal(read("1", "2"), null);
  assert.deepEqual(roles(listOf("id,department,job title,gender,exit_date\n1,A,Clerk,F,\n2,A,Clerk,M,\n3,A,Clerk,F,\n4,A,Clerk,F,2026-01-01\n")), [{ title: "Clerk", level: "", people: 3, women: 2, men: 1, family: "A" }]);
});
test("the day of the list is guessed from its last hire or leaver, and counts who is there then", () => {
  const list = listOf("id,department,hire_date,exit_date\n1,A,2020-01-01,\n2,A,2020-01-01,2026-10-12\n3,A,2026-11-03,\n4,A,2027-02-01,\n");
  assert.equal(guessDay(list.table, list.mapping, "2026-12-23"), "2026-11-30");
  assert.equal(guessDay(list.table, {}, "2026-12-23"), "2026-12-23");
  list.answers.snapshot = "2026-11-30";
  assert.equal(headcount(list), 2);
});
test("the part a survey may have cannot open the list", () => {
  const code = readFileSync(new URL("../peek.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /decrypt|deriveKey|password|import /i);
});
console.log(`shelf: ${n} checks pass`);
