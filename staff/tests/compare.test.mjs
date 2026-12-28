// Two lists of one company: who joined, who left, what changed, and the pay bill that has to add up.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "../../design/table.js";
import { FIELDS, columns } from "../../shelf/shelf.js";
import { listOf } from "../company.js";
import { compare } from "../compare.js";

let done = 0;
const test = (what, f) => { try { f(); done++; } catch (e) { process.exitCode = 1; console.error(`✗ ${what}\n${e.stack}`); } };
const list = (text, snapshot, answers = {}) => {
  const table = parseCsv(text, FIELDS), mapping = Object.fromEntries(columns(table).filter((c) => c.key).map((c) => [c.key, c.header]));
  return listOf({ table, mapping, answers: { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4, snapshot, ...answers } });
};
const near = (x, y) => assert.ok(Math.abs(x - y) < 0.01, `${x} is not ${y}`);
const adds = (b) => near(b.before + b.left + b.joined + b.pay + b.hours, b.after);
const H = "id;reparto;livello;data assunzione;data cessazione;fte;ral\n";
const MAY = `${H}1;Vendite;L1;01/03/2019;;1;30000\n2;Vendite;L1;01/03/2019;;1;30000\n3;Care;L1;01/03/2019;;0,5;40000\n4;Care;L2;01/03/2019;;1;50000\n5;Care;L2;01/03/2019;;1;20000\n6;Care;L2;01/03/2019;31/05/2026;1;20000\n`;
const JUNE = `${H}1;Vendite;L1;01/03/2019;;1;30000\n2;Care;L2;01/03/2019;;1;33000\n3;Care;L1;01/03/2019;;1;40000\n4;Care;L2;01/03/2019;15/06/2026;1;50000\n7;Care;L1;10/06/2026;;1;25000\n8;Care;L1;10/01/2020;;1;25000\n`;

test("joined, left, moved, raised", () => {
  const x = compare(list(MAY, "2026-05-31"), list(JUNE, "2026-06-30"));
  assert.deepEqual([x.before, x.after], [{ day: "2026-05-31", people: 5 }, { day: "2026-06-30", people: 5 }], "someone gone on the day of the list is not in it");
  assert.deepEqual(x.joined, [{ id: "8", department: "Care", date: "2020-01-10" }, { id: "7", department: "Care", date: "2026-06-10" }]);
  assert.deepEqual(x.left, [{ id: "5", department: "Care", date: "" }, { id: "4", department: "Care", date: "2026-06-15" }]);
  assert.deepEqual(x.changes.map((c) => [c.id, c.key, c.from, c.to]), [["2", "department", "Vendite", "Care"], ["2", "level", "L1", "L2"], ["2", "pay", 30000, 33000], ["3", "fte", 0.5, 1]]);
  assert.deepEqual(x.bill, { before: 150000, left: -70000, joined: 50000, pay: 3000, hours: 20000, after: 153000, unpaid: 0 });
  assert.deepEqual(x.look.map((l) => [l.code, l.people.map((p) => p.id)]), [["vanished", ["5"]], ["appeared", ["8"]]]);
  assert.equal(x.unmatched, false);
});
test("the older list is the one with the earlier day, in whichever order they come", () => {
  assert.deepEqual(compare(list(JUNE, "2026-06-30"), list(MAY, "2026-05-31")), compare(list(MAY, "2026-05-31"), list(JUNE, "2026-06-30")));
});
test("the same pay written in another way is not a raise", () => {
  const year = `${H}1;A;L1;01/03/2019;;0,8;39000\n2;A;L1;01/03/2019;;1;26000\n`, month = `${H}0001;A;L1;2019-03-01;;80%;2400,00\n0002;A;L1;2019-03-01;;100%;2000,00\n`;
  const x = compare(list(year, "2026-05-31"), list(month, "2026-06-30", { multiplier: 13, paid: true }));
  assert.deepEqual([x.changes, x.joined, x.left, x.look], [[], [], [], []], "monthly, as paid to a part-timer, with zeros before the numbers");
  adds(x.bill);
});
test("the exchange rate is not a raise either", () => {
  const pl = (pay) => `id;reparto;paese;ral\n1;A;PL;${pay}\n2;A;IT;30000\n`;
  assert.deepEqual(compare(list(pl(80000), "2026-05-31", { pln: true, eurPln: 4 }), list(pl(80000), "2026-06-30", { pln: true, eurPln: 4.4 })).changes, []);
  assert.deepEqual(compare(list(pl(80000), "2026-05-31", { pln: true, eurPln: 4 }), list(pl(88000), "2026-06-30", { pln: true, eurPln: 4.4 })).changes.map((c) => [c.key, c.from, c.to]), [["pay", 18181.82, 20000]]);
});
test("what may be a mistake", () => {
  const B = "id;reparto;data di nascita;data assunzione;ral\n";
  const x = compare(list(`${B}1;A;01/02/1980;01/03/2019;30000\n2;A;01/02/1981;01/03/2019;30000\n3;A;01/02/1982;01/03/2019;30000\n4;A;01/02/1983;01/03/2019;30000\n5;A;01/02/1983;01/03/2019;\n`, "2026-05-31"),
    list(`${B}1;A;07/08/1999;01/06/2026;24000\n2;A;01/02/1981;01/03/2018;30000\n3;A;01/02/1982;01/03/2019;28000\n4;A;01/02/1983;01/03/2019;45000\n5;A;01/02/1983;01/03/2019;31000\n5;A;01/02/1983;01/03/2019;31000\n`, "2026-06-30"));
  assert.deepEqual(x.look.map((l) => [l.code, l.people.map((p) => p.id)]), [["reused", ["1"]], ["twice", ["5"]], ["cut", ["1", "3"]], ["jump", ["4"]], ["payGone", ["5"]], ["hire", ["2"]]]);
  assert.equal(x.bill.unpaid, 1);
  adds(x.bill);
});
test("two lists that do not meet", () => {
  assert.equal(compare(list("id;reparto\n1;A\n2;A\n3;A\n", "2026-05-31"), list("id;reparto\nX1;A\nX2;A\n3;A\n", "2026-06-30")).unmatched, true);
  assert.equal(compare(list("id;reparto\n1;A\n", "2026-05-31"), list("id;reparto\n1;A\n", "2026-06-30")).bill, null);
});
test("the sample company a year apart: the bill adds up and nobody is lost", () => {
  const text = readFileSync(new URL("../sample_staff.csv", import.meta.url), "utf8"), a = list(text, "2025-06-30"), b = list(text, "2026-06-30"), x = compare(a, b);
  assert.equal(x.before.people - x.left.length + x.joined.length, x.after.people);
  assert.equal(x.after.people, 3443);
  assert.deepEqual([x.changes, x.look], [[], []]);
  adds(x.bill);
});
if (!process.exitCode) console.log(`two lists compared: ${done} checks pass`);
