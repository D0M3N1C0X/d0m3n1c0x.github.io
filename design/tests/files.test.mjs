// node design/tests/files.test.mjs — files as other software writes them: encodings, separators, titles above the
// columns, cover sheets, hidden sheets, repeated names; and the Word document and the locked working file.
import assert from "node:assert/strict";
import { decodeText, matchColumns, parseCsv, readTable, rememberMapping, savedMapping, clearMappings } from "../table.js";
import { readXlsx, writeXlsx, zip } from "../xlsx.js";
import { word } from "../docx.js";
import { MIN_PASSWORD, workfile } from "../workfile.js";

let n = 0;
const test = async (name, fn) => { try { await fn(); n++; } catch (e) { console.error(`failed: ${name}\n${e.message}`); process.exitCode = 1; } };
const FIELDS = [{ key: "id", required: true }, { key: "department", aliases: ["unità", "team"] }, { key: "salary", aliases: ["retribuzione", "base pay"] }];
const read = (name, bytes, how) => readTable({ name, arrayBuffer: async () => Uint8Array.from(bytes).buffer }, { fields: FIELDS, ...how });
const book = (sheets) => writeXlsx(sheets);

await test("every encoding Excel and other software save", async () => {
  const text = "id;unità;retribuzione\r\nW1;Qualità;30.000,50\r\nW2;Città;31.000,00\r\n";
  for (const [what, bytes] of Object.entries({ "UTF-8": Buffer.from(text), mark: Buffer.from("\uFEFF" + text), latin1: Buffer.from(text, "latin1"), unicode: Buffer.from("\uFEFF" + text.replaceAll(";", "\t"), "utf16le") })) {
    const t = await read("staff.csv", bytes);
    assert.deepEqual([t.headers, t.rows.map((r) => r["unità"]), t.lines, t.decimalComma], [["id", "unità", "retribuzione"], ["Qualità", "Città"], [2, 3], true], what);
  }
  assert.equal(decodeText(new Uint8Array([0x57, 0x79, 0x70, 0xb3, 0x61, 0x74, 0x61])), "Wypłata", "Polish Excel");
});
await test("a title and blank lines above the columns, with any separator, and the line of each row", () => {
  for (const sep of [",", ";", "\t", "|"]) {
    const t = parseCsv(["Staff 2026, Milan", "", ["id", "department", "salary"].join(sep), ["W1", "HR", "30000"].join(sep), "", ["W2", "IT", "31000"].join(sep)].join("\r\n"), FIELDS);
    assert.deepEqual([t.headers, t.rows.length, t.lines], [["id", "department", "salary"], 2, [4, 6]], sep);
  }
});
await test("Excel's own first line names the separator", () => {
  const t = parseCsv("sep=;\r\nid;salary\r\nW1;1.234,50\r\n", FIELDS);
  assert.deepEqual([t.headers, t.rows, t.lines], [["id", "salary"], [{ id: "W1", salary: "1.234,50" }], [3]]);
});
await test("one known word in a cell does not make a header", () => {
  assert.deepEqual(parseCsv("name,group\nA,id\n", FIELDS).headers, ["name", "group"]);
  assert.deepEqual(parseCsv("id\nteam\nother\n", FIELDS, { loose: true }).headers, ["id"]);
});
await test("a quotation mark inside a cell is a character; one never closed is an error, not a shorter file", () => {
  assert.deepEqual(parseCsv('id,department\nW1,Pipes 12" wide\nW2,"Sales, ""north"""\n', FIELDS).rows, [{ id: "W1", department: 'Pipes 12" wide' }, { id: "W2", department: 'Sales, "north"' }]);
  assert.throws(() => parseCsv('id,department\nW1,"Sales\nW2,HR\nW3,HR\n', FIELDS), /never closed/);
});
await test("two columns with one name stop a payroll and are numbered in a survey", () => {
  const text = "id,comment,Comment,comment,\nW1,first,second,third,extra\n";
  assert.throws(() => parseCsv(text, FIELDS), /duplicate[\s\S]*blank/);
  assert.deepEqual(parseCsv(text, FIELDS, { loose: true }).rows, [{ id: "W1", comment: "first", Comment: "second", "comment (2)": "third", "Column 5": "extra" }]);
  assert.throws(() => parseCsv("id,salary,Salary\nW1,1,2\n", FIELDS), /duplicate/);
});
await test("the sheet with the columns, not the first; a hidden one is never read in silence", async () => {
  const staff = [["Staff 2026"], [], ["id", "department", "salary"], ["W1", "HR", "30.000,50"], ["W2", "IT", 31000.5]];
  const t = await read("a.xlsx", book([{ name: "Notes", rows: [["Read me"], ["Extract of June"]] }, { name: "Staff", rows: staff }]));
  assert.deepEqual([t.sheet, t.rows.length, t.lines, t.decimalComma, t.rows[1].salary], ["Staff", 2, [4, 5], true, 31000.5]);
  const two = book([{ name: "2025", rows: staff }, { name: "2026", rows: staff }]);
  await assert.rejects(read("a.xlsx", two), /multiple worksheets match.*2025, 2026/);
  assert.equal((await read("a.xlsx", two, { loose: true })).sheet, "2025");
  assert.equal((await read("a.xlsx", two, { sheet: "2026" })).sheet, "2026");
  await assert.rejects(read("a.xls", []), /old .xls/);
  await assert.rejects(read("a.xlsx", Buffer.from("not a workbook")), /not a zip/);
});
await test("two columns for one field: a payroll asks, a survey takes the first alias", () => {
  const heads = ["id", "base pay", "Retribuzione"];
  assert.deepEqual(matchColumns(heads, FIELDS), { mapping: { id: "id" }, missing: [], ambiguous: { salary: ["base pay", "Retribuzione"] }, recognized: 2 });
  assert.equal(matchColumns(heads, FIELDS, {}, { loose: true }).mapping.salary, "Retribuzione");
  assert.equal(matchColumns(heads, FIELDS, { salary: "base pay" }).mapping.salary, "base pay");
  assert.equal("id" in matchColumns(heads, FIELDS, { id: "" }).mapping, false, "a column the person set aside stays aside");
});
await test("choices of columns stay in memory, unless the tool asks for this device", () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  rememberMapping("a", ["x"], { id: "x" }); rememberMapping("b", ["x"], { id: "x" }, { device: true });
  assert.deepEqual([savedMapping("a", ["x"]), savedMapping("b", ["x"]), kept.size], [{ id: "x" }, { id: "x" }, 1]);
  clearMappings();
  assert.deepEqual([savedMapping("a", ["x"]), savedMapping("b", ["x"])], [{}, { id: "x" }]);
  delete globalThis.localStorage;
});

// Workbooks as other software writes them, which writeXlsx does not.
const workbook = ({ sheet, shared = "", styles = "", state = "", p = "" }) => zip([
  ["xl/workbook.xml", `<${p}workbook xmlns:r="r"><${p}sheets><${p}sheet name="S" ${state} r:id="rId1"/></${p}sheets></${p}workbook>`],
  ["xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'],
  ["xl/sharedStrings.xml", shared], ["xl/styles.xml", styles], ["xl/worksheets/sheet1.xml", sheet]]);
await test("an empty shared text does not shift the ones after it, and phonetic script is not text", async () => {
  const [s] = await readXlsx(workbook({ shared: "<sst><si><t>id</t></si><si/><si><t>Sales</t><rPh sb=\"0\" eb=\"1\"><t>seru</t></rPh></si></sst>",
    sheet: '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row></sheetData></worksheet>' }));
  assert.deepEqual(s.rows, [["id", "", "Sales"]]);
});
await test("tags written with a prefix are read", async () => {
  const [s] = await readXlsx(workbook({ p: "x:", sheet: '<x:worksheet><x:sheetData><x:row r="1"><x:c r="A1" t="inlineStr"><x:is><x:t>id</x:t></x:is></x:c><x:c r="B1"><x:v>7</x:v></x:c></x:row></x:sheetData></x:worksheet>' }));
  assert.deepEqual(s.rows, [["id", 7]]);
});
await test("money formats are not dates, even with the letters of a currency in them", async () => {
  const styles = '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="_-* #,##0.00\\ _D_M_-;\\-* #,##0.00\\ _D_M_-"/><numFmt numFmtId="165" formatCode="[Red]#,##0.00 &quot;zł/md&quot;"/><numFmt numFmtId="166" formatCode="dd\\.mm\\.yyyy;@"/></numFmts><cellXfs><xf numFmtId="164"/><xf numFmtId="165"/><xf numFmtId="166"/></cellXfs></styleSheet>';
  const [s] = await readXlsx(workbook({ styles, sheet: '<worksheet><sheetData><row r="1"><c r="A1" s="0"><v>45382</v></c><c r="B1" s="1"><v>45382</v></c><c r="C1" s="2"><v>45382</v></c></row></sheetData></worksheet>' }));
  assert.deepEqual(s.rows, [[45382, 45382, "2024-03-31"]]);
});
await test("columns only in a hidden sheet are reported", async () => {
  const sheet = '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>id</t></is></c><c r="B1" t="inlineStr"><is><t>salary</t></is></c></row></sheetData></worksheet>';
  await assert.rejects(read("a.xlsx", workbook({ sheet, state: 'state="hidden"' })), /hidden/);
});

await test("a Word document carries the tool's colours and language, and figures go to the right", async () => {
  const { writeDocx, toHtml } = word({ ink: "112233", soft: "445566", line: "778899", fill: "AABBCC" });
  const blocks = [{ h1: "Title" }, { p: "Before **the** table" }, { table: [["Who", "Pay", "Range"], ["A & B", "**€1,200**", "12–18%"], ["C", "3.4 pts", "2026-01-01"]] }];
  const bytes = writeDocx(blocks, { title: "T", lang: "it-IT" }), text = new TextDecoder().decode(bytes);
  for (const c of ["112233", "445566", "778899", "AABBCC", 'w:lang w:val="it-IT"', "A &amp; B"]) assert.ok(text.includes(c), c);
  assert.ok(!text.includes("${"));
  assert.equal((toHtml(blocks).match(/<td>/g) || []).length, 3, "a date is not a figure");
});
await test("a working file opens with its password, in its own tool, and only if nobody touched it", async () => {
  const mine = workfile("budget"), state = { a: [1, "è"], b: null }, text = await mine.lock(state, "correct horse");
  assert.deepEqual(await mine.unlock(text, "correct horse"), state);
  await assert.rejects(mine.unlock(text, "wrong horse!"), /password/);
  await assert.rejects(workfile("survey").unlock(text, "correct horse"), /format/);
  await assert.rejects(mine.unlock(JSON.stringify({ ...JSON.parse(text), rounds: 600001 }), "correct horse"), /password/);
  await assert.rejects(mine.lock(state, "x".repeat(MIN_PASSWORD - 1)), /short/);
});
console.log(`files: ${n} checks pass`);
