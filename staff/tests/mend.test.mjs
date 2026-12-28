// Corrections laid over the file: only the cells named change, every other cell is read as before, and all can be undone.
import assert from "node:assert/strict";
import { parseCsv, readTable } from "../../design/table.js";
import { writeXlsx } from "../../design/xlsx.js";
import { FIELDS, columns } from "../../shelf/shelf.js";
import { check } from "../check.js";
import { ledger, mend, reader, sheet } from "../mend.js";
import { TEXT } from "../text.js";

let done = 0;
const test = async (name, fn) => { try { await fn(); done++; } catch (e) { console.error(`FAIL ${name}\n${e.stack}`); process.exitCode = 1; } };
const A = { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4.25, snapshot: "2026-06-30" };
const map = (t) => Object.fromEntries(columns(t).filter((c) => c.key).map((c) => [c.key, c.header]));
const open = (lines, head = "matricola;reparto;paese;genere;data assunzione;data cessazione;fte;ral") => { const t = parseCsv([head, ...lines].join("\n"), FIELDS); return [t, map(t)]; };
const read = (t, m, key) => { const f = reader(t, key, m, A); return t.rows.map((r) => f(r[m[key]])); };
const codes = (t, m) => check(t, m, A).map((x) => x.code);

await test("a wrong day, a missing pay and a total: corrected, the check has nothing left", () => {
  const [t, m] = open([...Array.from({ length: 8 }, (_, i) => `${i + 1};Vendite;IT;${i % 2 ? "F" : "M"};15/03/2019;;1;30.000,00`), "9;Vendite;IT;F;31/02/2020;;1;", "Totale;;;;;;9;240.000,00"]), before = JSON.stringify(t);
  assert.deepEqual(codes(t, m).sort(), ["date", "noPay", "total"]);
  const steps = [{ lines: [10], key: "hire_date", value: "2020-02-29" }, { lines: [10], key: "base_salary", value: 31000 }, { lines: [11], gone: true }], x = mend(t, steps, m, A);
  assert.deepEqual(codes(x, m), []);
  assert.equal(x.rows.length, 9);
  assert.deepEqual(read(x, m, "base_salary"), [...Array(8).fill(30000), 31000]);
  assert.equal(JSON.stringify(t), before, "the file as it was loaded does not change");
  assert.deepEqual(codes(mend(t, [], m, A), m).sort(), ["date", "noPay", "total"], "without the steps everything is back");
  assert.deepEqual(ledger(t, steps, m), [
    { line: 10, id: "9", header: "data assunzione", before: "31/02/2020", after: "2020-02-29", gone: false },
    { line: 10, id: "9", header: "ral", before: "", after: 31000, gone: false },
    { line: 11, id: "Totale", header: "", before: "", after: "", gone: true }]);
});
await test("lines keep the number they have in the file after one is left out", () => {
  const [t, m] = open(["1;A;IT;F;15/03/2019;;1;30000", "Totale;;;;;;1;30000", "2;;IT;M;15/03/2019;;1;30000"]), x = mend(t, [{ lines: [3], gone: true }], m, A);
  assert.deepEqual(x.lines, [2, 4]);
  assert.deepEqual(check(x, m, A).find((c) => c.code === "noDepartment").cells.map((c) => c.line), [4]);
  assert.equal(mend(t, [{ lines: [3], gone: true }, { lines: [4], key: "department", value: "B" }], m, A).rows[1].reparto, "B");
});
await test("correcting the only cell that showed the month first does not turn the other dates round", () => {
  const [t, m] = open(["1;A;IT;F;03/04/2019;;1;30000", "2;A;IT;M;05/06/2020;;1;30000", "3;A;IT;M;02/25/2021;;1;30000"]), was = read(t, m, "hire_date");
  assert.deepEqual(was, ["2019-03-04", "2020-05-06", "2021-02-25"]);
  assert.deepEqual(read(mend(t, [{ lines: [4], key: "hire_date", value: "2021-02-26" }], m, A), m, "hire_date"), ["2019-03-04", "2020-05-06", "2021-02-26"]);
});
await test("a wrong cell that hid the right order gives it back when it is corrected", () => {
  const [t, m] = open(["1;A;IT;F;03/04/2019;;1;30000", "2;A;IT;M;05/26/2020;;1;30000", "3;A;IT;M;25/02/2021;;1;30000"]);
  assert.deepEqual(read(mend(t, [{ lines: [4], key: "hire_date", value: "2021-02-25" }], m, A), m, "hire_date"), ["2019-03-04", "2020-05-26", "2021-02-25"]);
});
await test("correcting the only pay with decimals does not turn 30.000 into 30", () => {
  const head = "matricola\treparto\tdata assunzione\tral", [t, m] = open(["1\tA\t15/03/2019\t30.000", "2\tA\t15/03/2019\t31.000", "3\tA\t15/03/2019\t1.234,50"], head);
  assert.deepEqual(read(t, m, "base_salary"), [30000, 31000, 1234.5]);
  assert.deepEqual(read(mend(t, [{ lines: [4], key: "base_salary", value: 32000 }], m, A), m, "base_salary"), [30000, 31000, 32000]);
});
await test("a column chosen again: the corrections follow it, or wait", () => {
  const [t, m] = open(["1;;IT;F;15/03/2019;;1;30000"]), steps = [{ lines: [2], key: "department", value: "B" }];
  assert.equal(mend(t, steps, { ...m, department: "" }, A).rows[0].reparto, "");
  assert.deepEqual(ledger(t, steps, { ...m, department: "" }), []);
});
await test("the corrected list, saved in Excel and loaded again, reads the same in every column", async () => {
  const [t, m] = open(["001;A;IT;F;03/04/2019;;80%;30.000", "002;A;IT;M;05/06/2020;01/02/2026;1;31.000", "003;B;ES;M;02/03/2021;;0,5;1.234,50"]);
  const steps = [{ lines: [4], key: "base_salary", value: 32000.5 }], x = mend(t, steps, m, A), out = sheet(x, m, A), log = ledger(t, steps, m);
  const book = writeXlsx([{ name: "Staff list", rows: [out.headers, ...out.rows] }, { name: "Corrections", rows: [["Line", "Number", "Column", "Before", "After"], ...log.map((c) => [c.line, c.id, c.header, c.before, c.after])] }]);
  const back = await readTable(new File([book], "back.xlsx"), { fields: FIELDS });
  assert.deepEqual(back.headers, t.headers);
  assert.deepEqual(map(back), m);
  for (const k of ["hire_date", "exit_date", "fte", "base_salary"]) assert.deepEqual(read(back, m, k), read(x, m, k), k);
  assert.deepEqual(back.rows.map((r) => r.matricola), ["001", "002", "003"]);
});
await test("every word is there in both languages", () => assert.deepEqual(Object.keys(TEXT.en).filter((k) => !(k in TEXT.it)).concat(Object.keys(TEXT.it).filter((k) => !(k in TEXT.en))), []));
if (!process.exitCode) console.log(`staff corrections: ${done} checks pass`);
