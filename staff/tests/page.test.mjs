// The staff page in a browser, with the tools it asks beside it as on the published site.
//
//   node staff/tests/page.test.mjs FOLDER      FOLDER holds the tools' repositories
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");

const folder = process.argv[2], site = fileURLToPath(new URL("../..", import.meta.url)), TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".csv": "text/csv", ".woff2": "font/woff2" };
const TOOL = /^\/(workforce-cost-model|strategic-workforce-plan|pay-transparency-readiness-kit|hr-people-analytics|ai-act-hr-readiness-kit)\/(?:tool|simulator)\/(.*)$/;
const server = createServer(async (q, a) => {
  const path = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)), m = path.match(TOOL), file = m ? join(folder, m[1], "web", m[2] || "index.html") : join(site, path.endsWith("/") ? `${path}index.html` : path);
  try { const body = await readFile(file); a.writeHead(200, { "content-type": TYPE[extname(file)] || "application/octet-stream" }); a.end(body); } catch { a.writeHead(404); a.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/staff/?lang=en`, browser = await chromium.launch(), PASSWORD = "a long password";
let done = 0;
async function test(what, f, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.on("request", (r) => { if (/^http/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:")) errors.push(`left the page: ${r.url()}`); if (r.method() !== "GET") errors.push(r.method()); });
  try { await f(page); assert.deepEqual(errors, []); done++; } catch (e) { process.exitCode = 1; console.error(`✗ ${what}\n${e.stack}`); }
  await context.close();
}
const stops = async (page) => Object.fromEntries(await page.locator("[data-stop]").evaluateAll((xs) => xs.map((x) => [x.dataset.stop, x.querySelector("b")?.textContent ?? x.querySelector(".no,.wait").textContent])));
const sample = async (page) => { await page.goto(base); await page.click("#sample"); await page.waitForSelector(".side"); };
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

await test("the sample company at a glance: the four tools answer about the same people", async (page) => {
  await sample(page);
  const said = await page.evaluate(async () => {
    const { parseCsv } = await import("../design/table.js"), { FIELDS, columns } = await import("../shelf/shelf.js"), { ask, listOf, people } = await import("./company.js");
    const table = parseCsv(await (await fetch("sample_staff.csv")).text(), FIELDS), mapping = Object.fromEntries(columns(table).filter((c) => c.key).map((c) => [c.key, c.header]));
    const list = listOf({ table, mapping, answers: { multiplier: 1, paid: false, country: "IT", pln: false, eurPln: 4.2568, snapshot: "2026-06-30" } }), url = { budget: "workforce-cost-model/simulator", pay: "pay-transparency-readiness-kit/tool", retention: "hr-people-analytics/tool", plan: "strategic-workforce-plan/tool" };
    return { who: people(list), ...(await ask(list, (tool) => import(`/${url[tool]}/summary.js`))) };
  });
  const { who, cost, gap, exits, ahead } = said;
  assert.equal(who.people, 3443);
  assert.deepEqual([cost.ok.today, ahead.ok.today, gap.ok.women + gap.ok.men + gap.ok.noGender + gap.ok.leftOut, gap.ok.women, exits.ok.exits], [who.people, who.people, who.people, who.women, who.left]);
  assert.deepEqual(cost.ok.departments.map((d) => d.name).sort(), who.departments.map((d) => d.name).sort());
  const shown = await stops(page);
  assert.equal(shown.people, "3,443");
  assert.equal(shown.cost, `€${Math.round(cost.ok.cost / 1e6)}M`);
  assert.equal(shown.gap, `${(gap.ok.mean * 100).toFixed(1)}%`);
  assert.equal(shown.exits, `${(exits.ok.rate * 100).toFixed(1)}%`);
  assert.equal(await page.locator(".side").nth(0).locator("tbody tr").count(), 6);
  assert.equal(await page.locator(".side").nth(1).locator("tbody tr").count(), 4);
  assert.equal(await wide(page), 0);
});
await test("kept, found again after a reload, and opened with the password", async (page) => {
  await sample(page);
  await page.click("#keep");
  await page.fill("#shelf-pass", PASSWORD); await page.fill("#shelf-pass-2", PASSWORD); await page.click("#shelf-ok");
  await page.waitForSelector("#stops .is-lit");
  assert.equal(await page.locator(".side").count(), 2, "the figures stay after the list is kept");
  await page.reload();
  assert.equal(await page.locator(".glance").count(), 0, "nothing shows without the password");
  await page.click("#see"); await page.fill("#shelf-pass", PASSWORD); await page.click("#shelf-ok");
  await page.waitForSelector(".side");
  assert.equal((await stops(page)).people, "3,443");
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-glance=save]")]);
  assert.equal(file.suggestedFilename(), "company_at_a_glance.xlsx");
  await page.click("#forget");
  await page.waitForSelector("#sample");
  assert.equal(await page.locator(".glance").count(), 0);
});
await test("one tool out of reach, and a list without pay: the rest still shows, on a phone", async (page) => {
  await page.route("**/strategic-workforce-plan/**", (r) => r.abort());
  await page.goto(base);
  const lines = Array.from({ length: 60 }, (_, i) => `${i};${i % 2 ? "Sales" : "Care"};2019-03-01;${i % 6 ? "" : "2026-02-01"}`);
  await page.setInputFiles("#file", { name: "staff.csv", mimeType: "text/csv", buffer: Buffer.from(["Employee ID;Department;Hire date;Exit date", ...lines].join("\n")) });
  await page.waitForSelector(".side");
  const shown = await stops(page);
  assert.equal(shown.people, "50");
  assert.match(shown.cost, /no base pay|no .*pay/i);
  assert.match(shown.gap, /gender/);
  assert.match(shown.exits, /%$/);
  assert.match(shown.ahead, /did not answer/);
  assert.equal(await wide(page), 0);
}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await test("a newer list against the one kept here, then against a file, then in Excel", async (page) => {
  const csv = (rows) => ({ name: "staff.csv", mimeType: "text/csv", buffer: Buffer.from(["Employee ID;Surname;Department;Hire date;Exit date;Salary", ...rows].join("\n")) });
  const may = Array.from({ length: 20 }, (_, i) => `${i};Rossi;Care;2019-03-01;;30000`), june = [...may.slice(2), "1;Rossi;Sales;2019-03-01;;33000", "0;Rossi;Care;2019-03-01;2026-06-10;30000", "99;Bianchi;Care;2026-06-15;;28000"];
  await page.goto(base);
  await page.setInputFiles("#file", csv([...may, "98;Verdi;Care;2026-05-04;;30000"]));
  await page.click("#keep"); await page.fill("#shelf-pass", PASSWORD); await page.fill("#shelf-pass-2", PASSWORD); await page.click("#shelf-ok");
  await page.waitForSelector("#stops .is-lit");
  await page.setInputFiles("#file", csv(june));
  await page.click("[data-changes=kept]"); await page.fill("#shelf-pass", PASSWORD); await page.click("#shelf-ok");
  await page.waitForSelector(".flow");
  const flow = async () => (await page.locator(".flow b").allTextContents()).join(" ");
  assert.equal(await flow(), "21 −2 +1 1 20");
  assert.match(await page.locator(".odd").innerText(), /without a leaving date\.\s+98/);
  assert.doesNotMatch(await page.locator("#compare").innerText(), /Rossi|Bianchi|Verdi/, "no name, even while the file is open");
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-changes=save]")]);
  assert.equal(file.suggestedFilename(), "staff_changes_2026-06-30.xlsx");
  await page.click("[data-changes=close]");
  await page.setInputFiles("#earlier", csv(may));
  await page.waitForSelector(".flow");
  assert.equal((await flow()).split(" ").at(-1), "20");
});
await test("the sample company a month apart, on a phone", async (page) => {
  await sample(page);
  await page.click("[data-changes=sample]");
  await page.waitForSelector(".flow");
  assert.equal(await page.locator(".odd li").count(), 3, "two vanished, one cut, one very large raise");
  for (const x of await page.locator("#compare summary").all()) await x.click();
  assert.equal(await wide(page), 0);
}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await test("corrected on the page: the check and the figures follow, undo brings it back, the Excel file is the list itself", async (page) => {
  const HEAD = "Employee ID;Surname;Department;Country;Gender;Hire date;Salary", good = (n) => `${n};Rossi;Care;IT;${n % 2 ? "F" : "M"};15/03/2019;30.000,00`;
  const csv = [HEAD, ...Array.from({ length: 12 }, (_, i) => good(i + 1)), "13;Bianchi;Care;Atlantis;F;31/02/2020;30.000,00", "14;Verdi;Care;Atlantis;M;15/03/2019;abc", "Total;;;;;;420.000,00"].join("\n");
  await page.goto(base);
  await page.setInputFiles("#file", { name: "staff.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.waitForSelector(".side, .board b");
  const marks = () => page.locator("#check .check tbody tr:not(.form)").count(), form = (key) => page.locator(`[data-fold="${key}"]`);
  assert.equal(await marks(), 4);
  await form("total|employee_id").locator("summary").click();
  await form("total|employee_id").locator("[data-mend=gone]").click();
  assert.equal(await marks(), 3);
  for (const k of ["date|hire_date", "number|base_salary", "land|country"]) await form(k).locator("summary").click();
  await form("number|base_salary").locator("input").fill("a lot");
  await form("number|base_salary").locator("[data-mend=apply]").click();
  assert.match(await form("number|base_salary").locator(".wrong").innerText(), /Nothing was corrected/);
  await form("number|base_salary").locator("input").fill("32,000");
  await form("date|hire_date").locator("input").fill("2020-02-29");
  await form("land|country").locator(".many input").fill("ES");
  await form("date|hire_date").locator("[data-mend=apply]").click();                       // fields filled elsewhere count too
  assert.equal(await marks(), 0);
  assert.match(await page.locator("#check .said").innerText(), /3 corrections made/);
  assert.equal(await page.locator(".made li").count(), 4);
  assert.equal((await stops(page)).people, "14");
  assert.doesNotMatch(await page.locator("#check").innerText(), /Rossi|Bianchi|Verdi/);
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-mend=save]")]);
  assert.equal(file.suggestedFilename(), "staff_corrected.xlsx");
  await page.locator("[data-mend=undo]").first().click();
  assert.equal(await page.locator(".made li").count(), 3);
  assert.equal(await marks(), 1);
  await page.setInputFiles("#file", await file.path().then(async (p) => ({ name: "back.xlsx", mimeType: "application/octet-stream", buffer: await readFile(p) })));
  await page.waitForFunction(() => document.querySelector("#origin p").textContent.includes("back.xlsx"));
  assert.deepEqual([await marks(), await page.locator(".made").count()], [0, 0], "loaded again, nothing is left to correct");
});
await test("codes for women and men that nobody can guess, said once, on a phone", async (page) => {
  await page.goto(base);
  await page.setInputFiles("#file", { name: "staff.csv", mimeType: "text/csv", buffer: Buffer.from(["Employee ID;Department;Role;Gender;Hire date;Salary", ...Array.from({ length: 30 }, (_, i) => `${i};Care;Nurse;${1 + (i % 2)};2019-03-01;30000`)].join("\n")) });
  const codes = page.locator('[data-fold="codes|gender"]');
  await codes.locator("summary").click();
  await codes.locator("select").nth(0).selectOption({ label: "Woman" }); await codes.locator("select").nth(1).selectOption({ label: "Man" });
  await codes.locator("[data-mend=apply]").click();
  assert.equal(await page.locator("#check .check").count(), 0);
  assert.equal(await wide(page), 0);
}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await test("a decision tried: the tools answer about the new list, step by step, and the list itself stays", async (page) => {
  await sample(page);
  await page.click("[data-trial=add]");
  assert.match(await page.locator("#t-wrong").innerText(), /Write the raise/);
  await page.fill("#t-below", "25,000"); await page.fill("#t-by", "5"); await page.click("[data-trial=add]");
  await page.waitForSelector(".shift");
  const cells = async (i) => page.locator(".shift tbody tr").nth(i).locator("td").allInnerTexts();
  assert.deepEqual((await cells(0)).map((x) => x.trim()), ["3,443", "3,443", "the same"]);
  await page.click("[data-kind=hire]");
  await page.selectOption("#t-department", "Tech"); await page.selectOption("#t-country", "IT"); await page.selectOption("#t-level", "L3");
  await page.fill("#t-women", "12"); await page.fill("#t-men", "8"); await page.click("[data-trial=add]");
  await page.waitForFunction(() => document.querySelectorAll(".taken li").length === 2 && document.querySelector(".shift"));
  assert.deepEqual((await cells(0)).map((x) => x.trim()), ["3,443", "3,463", "+20"]);
  assert.match(await page.locator("#trial .finding").innerText(), /^It costs €[\d.]+M more a year \(\+[\d.]+%\)\. The pay gap goes/);
  assert.equal((await stops(page)).people, "3,443", "the company at a glance is today's");
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-trial=save]")]);
  assert.equal(file.suggestedFilename(), "decision.xlsx");
  await page.locator("[data-trial=drop]").first().click();
  await page.waitForFunction(() => document.querySelectorAll(".taken li").length === 1 && document.querySelector(".shift"));
  assert.deepEqual((await cells(0)).map((x) => x.trim()), ["3,443", "3,463", "+20"]);
  await page.click("[data-trial=none]");
  assert.equal(await page.locator(".shift").count(), 0);
});
await test("the report in Word follows the page: the decision and the comparison are in it only while they are there", async (page) => {
  await page.goto(base);
  assert.equal(await page.locator("#report").count(), 0);
  await sample(page);
  await page.waitForSelector(".dates");
  await page.click("#report summary"); await page.waitForSelector("#r-paper h4");
  const paper = page.locator("#r-paper"), heads = () => paper.locator("h4").allInnerTexts();
  assert.deepEqual(await heads(), ["In short", "What the company owes, and by when", "Departments side by side", "Countries side by side", "How to read the figures"]);
  assert.match(await paper.innerText(), /3,443 people/);
  await page.fill("#r-words", "Our words <b>first</b>.");
  assert.match(await paper.innerText(), /Our words <b>first<\/b>\./);
  await page.fill("#t-by", "2"); await page.click("[data-trial=add]"); await page.waitForSelector(".shift");
  await page.click("[data-changes=sample]"); await page.waitForSelector(".flow");
  assert.deepEqual((await heads()).slice(1, 3), ["The decision being considered", "What changed since 31 May 2026"]);
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("#r-save")]), xml = (await readFile(await file.path())).toString("utf8");
  assert.equal(file.suggestedFilename(), "staff_report_2026-06-30.docx");
  assert.match(xml, /The decision being considered/);
  await page.click("[data-trial=none]"); await page.click("[data-changes=close]");
  assert.equal((await heads()).length, 5);
});
await test("what the company owes: dates from the two kits, without AI, in Italian, and in a calendar file", async (page) => {
  await sample(page);
  await page.waitForSelector(".dates");
  const kinds = () => page.locator("[data-duty]").evaluateAll((xs) => xs.map((x) => x.dataset.duty));
  assert.deepEqual(await kinds(), ["report", "ai", "remedy"]);
  assert.deepEqual(await page.locator(".where b").allInnerTexts(), ["Poland", "Italy", "Germany", "Spain"]);
  assert.equal(await page.locator(".where .is-national").count(), 2);
  await page.uncheck("#o-ai");
  assert.deepEqual(await kinds(), ["report", "remedy"]);
  await page.check("#o-ai");
  await page.click("[data-lang=it]");
  await page.waitForFunction(() => /Uso secondo le istruzioni/.test(document.querySelector("#duties")?.textContent));
  assert.doesNotMatch(await page.locator("#duties").innerText(), /every year|people|undefined|\{\w+\}/);
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-duties=save]")]), ics = (await readFile(await file.path(), "utf8")).replace(/\r\n /g, "");
  assert.equal(file.suggestedFilename(), "scadenze_hr.ics");
  assert.match(ics, /SUMMARY:Rapporto sul divario retributivo: Italia\r\n/);
  assert.match(ics, /SUMMARY:Rapporto sul divario retributivo: Polonia \(da confermare\)/);
  assert.equal(await wide(page), 0);
});
await test("one of the two kits out of reach, a small employer, on a phone", async (page) => {
  await page.route("**/ai-act-hr-readiness-kit/**", (r) => r.abort());
  await page.goto(base);
  await page.setInputFiles("#file", { name: "staff.csv", mimeType: "text/csv", buffer: Buffer.from(["Employee ID;Department;Country", ...Array.from({ length: 148 }, (_, i) => `${i};Care;${i < 95 ? "Italy" : "Spain"}`)].join("\n")) });
  await page.waitForSelector("#duties .held");
  const text = await page.locator("#duties").innerText();
  assert.match(text, /did not answer/);
  assert.match(text, /No report owed for the number of people: Italy \(95\)/);
  assert.match(text, /Italy: 95 people\. At 100 a report is owed, the first by 7 June 2031/);
  assert.deepEqual(await page.locator(".dates time").allInnerTexts(), ["7 June 2031", "7 December 2031"]);
  assert.equal(await wide(page), 0);
}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await test("a decision on a phone, with one tool out of reach", async (page) => {
  await page.route("**/pay-transparency-readiness-kit/**", (r) => r.abort());
  await sample(page);
  await page.fill("#t-by", "3"); await page.click("[data-trial=add]");
  await page.waitForSelector(".shift");
  assert.equal(await page.locator(".shift tbody tr").count(), 3);
  assert.match(await page.locator("#trial").innerText(), /did not answer/);
  assert.equal(await wide(page), 0);
}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await browser.close();
server.close();
if (!process.exitCode) console.log(`staff page: ${done} checks pass`);
