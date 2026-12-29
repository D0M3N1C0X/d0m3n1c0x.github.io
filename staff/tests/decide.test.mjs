// A decision tried on the list: who it reaches, how pay is read and written back, and what the four tools then say.
//
//   node staff/tests/decide.test.mjs [FOLDER]      FOLDER holds the tools' repositories: then their figures are checked too
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseCsv } from "../../design/table.js";
import { FIELDS, columns } from "../../shelf/shelf.js";
import { listOf, people } from "../company.js";
import { choices, decide, touched, typical } from "../decide.js";

let done = 0;
const test = async (name, fn) => { try { await fn(); done++; } catch (e) { console.error(`FAIL ${name}\n${e.stack}`); process.exitCode = 1; } };
const A = { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4, snapshot: "2026-06-30" };
const open = (text, more = {}) => { const table = parseCsv(text, FIELDS), mapping = Object.fromEntries(columns(table).filter((c) => c.key).map((c) => [c.key, c.header])); return listOf({ table, mapping, answers: { ...A, ...more } }); };
const HEAD = "matricola;reparto;paese;livello;genere;data assunzione;data cessazione;fte;ore settimanali;ral;premio";
const BASE = [HEAD, "1;Vendite;IT;L1;F;01/03/2019;;1;40;20.000;1.000", "2;Vendite;Italia;L1;M;13/03/2019;;50%;40;22.000;1.100", "3;Vendite;PL;L2;M;01/03/2019;;1;40;30.000;", "4;Ufficio;IT;L2;F;01/03/2019;;1;38;30.000;", "5;Vendite;IT;L1;F;01/03/2015;01/02/2020;1;40;18.000;900"].join("\n");
const pay = (l) => l.table.rows.map((r) => r.ral), raise = (o) => ({ kind: "raise", department: "", country: "", level: "", below: 0, ...o }), hire = (o) => ({ kind: "hire", department: "Vendite", country: "IT", level: "L1", women: 1, men: 0, pay: 24000, ...o });

await test("a raise reaches the people chosen, moves their bonus, and leaves who has left alone", () => {
  const l = open(BASE), before = JSON.stringify(l), x = decide(l, [raise({ department: "Vendite", country: "IT", percent: 10 })]);
  assert.deepEqual(pay(x), [22000, 24200, 30000, 30000, 18000]);
  assert.deepEqual(x.table.rows.map((r) => r.premio), [1100, 1210, "", "", 900]);
  assert.equal(touched(l, raise({ department: "Vendite", country: "IT", percent: 10 })), 2);
  assert.equal(JSON.stringify(l), before, "the list on the page does not change");
});
await test("a fixed amount, only below a figure, one decision after the other", () => {
  assert.deepEqual(pay(decide(open(BASE), [raise({ below: 25000, amount: 1000 })])), [21000, 23000, 30000, 30000, 18000]);
  assert.deepEqual(pay(decide(open(BASE), [raise({ percent: 10 }), raise({ below: 23000, percent: 10 })])).slice(0, 2), [24200, 24200], "the second sees the pay the first has left");
});
await test("euro a year become what the file is written in: monthly, zloty, actual part-time pay", () => {
  const up = [raise({ amount: 1200 })];
  assert.deepEqual(pay(decide(open(BASE, { multiplier: 12 }), up)), [20100, 22100, 30100, 30100, 18000]);
  assert.deepEqual(pay(decide(open(BASE, { pln: true }), up)), [21200, 23200, 34800, 31200, 18000]);
  assert.deepEqual(pay(decide(open(BASE, { paid: true }), up)), [21200, 22600, 31200, 31200, 18000]);
  assert.equal(decide(open(BASE, { pln: true, multiplier: 12 }), [hire({ country: "PL", level: "L2", pay: 12000 })]).table.rows.at(-1).ral, 4000);
});
await test("new people look like those beside them", () => {
  const l = open(BASE), x = decide(l, [hire({ women: 2, men: 1 })]), now = x.table.rows.slice(-3);
  assert.deepEqual(now.map((r) => r.genere), ["F", "F", "M"]);
  assert.deepEqual([now[0].ral, now[0].premio, now[0]["ore settimanali"], now[0].fte, now[0]["data assunzione"]], [24000, 1200, 40, 1, "2026-06-30"]);
  assert.equal(new Set(x.table.rows.map((r) => r.matricola)).size, 8);
  assert.equal(x.table.lines.length, 8);
  assert.deepEqual([people(l).people, people(x).people, people(x).women], [4, 7, 4]);
  assert.deepEqual(typical(l, { department: "Vendite", country: "IT", level: "L1" }).pay, 21000);
  assert.equal(typical(l, { department: "Ufficio", country: "PL", level: "L1" }).pay, null, "nobody to compare with: no figure is made up");
});
await test("the choices are the ones in the list, a country written in two ways once", () => assert.deepEqual(choices(open(BASE)), { departments: ["Ufficio", "Vendite"], countries: ["IT", "PL"], levels: ["L1", "L2"] }));

const folder = process.argv[2];
if (folder) {
  const web = (repo, f) => join(folder, repo, "web", f), json = (repo, f) => JSON.parse(readFileSync(web(repo, f), "utf8")), tool = (repo) => import(pathToFileURL(web(repo, "summary.js")));
  const budget = await tool("workforce-cost-model"), kit = await tool("pay-transparency-readiness-kit"), plan = await tool("strategic-workforce-plan"), now = new Date("2026-12-29");
  const cfg = { b: json("workforce-cost-model", "tool.json"), k: json("pay-transparency-readiness-kit", "inputs.json"), p: json("strategic-workforce-plan", "tool.json"), pb: json("strategic-workforce-plan", "budget/tool.json") };
  const ask = async (l) => ({ cost: await budget.summary(l, { cfg: cfg.b, now }), gap: await kit.summary(l, { cfg: cfg.k }), ahead: await plan.summary(l, { cfg: cfg.p, budget: cfg.pb }) });
  const list = open(readFileSync(new URL("../sample_staff.csv", import.meta.url), "utf8")), was = await ask(list);
  await test("no decision, no change: the tools read the rewritten list as the original", async () => assert.deepEqual(await ask(decide(list, [])), was));
  await test("the same raise for everyone leaves the gap where it was, and costs about as much more", async () => {
    const x = await ask(decide(list, [raise({ percent: 10 })]));
    assert.ok(Math.abs(x.gap.mean - was.gap.mean) < 1e-5);
    assert.ok(x.cost.cost / was.cost.cost > 1.09 && x.cost.cost / was.cost.cost < 1.101, String(x.cost.cost / was.cost.cost));
  });
  await test("a raise only for the lowest paid narrows the gap", async () => assert.ok((await ask(decide(list, [raise({ below: 25000, percent: 5 })]))).gap.mean < was.gap.mean));
  await test("twenty new people are in every tool, and no tool leaves them out", async () => {
    const x = await ask(decide(list, [{ kind: "hire", department: "Tech", country: "IT", level: "L3", women: 12, men: 8, pay: 45000 }]));
    assert.deepEqual([x.cost.today, x.ahead.today, x.gap.women, x.gap.men].map((v, i) => v - [was.cost.today, was.ahead.today, was.gap.women, was.gap.men][i]), [20, 20, 12, 8]);
    assert.deepEqual([x.cost.leftOut, x.ahead.leftOut, x.gap.leftOut], [was.cost.leftOut, was.ahead.leftOut, was.gap.leftOut]);
    const each = (x.cost.cost - was.cost.cost) / 20;
    assert.ok(each > 45000 * 1.2 && each < 45000 * 1.5, `an employer in Italy pays ${each}`);
    assert.ok(x.ahead.here > was.ahead.here && x.ahead.here < was.ahead.here + 20);
    assert.deepEqual(x.ahead.turnover, was.ahead.turnover);
  });
}
if (!process.exitCode) console.log(`decisions: ${done} checks pass`);
