// The text a tester sends: every question once, in both languages, and nothing invented for a blank answer.
import assert from "node:assert/strict";
import { TESTS, TEXT, isEmpty, report, taskDone } from "../prove.js";

const shape = (o) => (Array.isArray(o) ? o.map(shape) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o);

assert.deepEqual(shape(TEXT.it), shape(TEXT.en), "the page has the same text in both languages");
for (const [id, test] of Object.entries(TESTS)) {
  assert.equal(test.it.tasks.length, 3, `${id}: three tasks`);
  assert.deepEqual(shape(test.it.tasks), shape(test.en.tasks), `${id}: the same tasks in both languages`);
  for (const lang of ["it", "en"]) {
    assert.match(test.url[lang], /^https:\/\/d0m3n1c0x\.github\.io\//);
    const text = report(id, lang, { r1: 0, t1: "  B7 & <b>x</b> ", device: 1 }, "1/1/2027");
    for (const task of test[lang].tasks) assert.ok(text.includes(task.goal) && text.includes(task.ask), `${id} ${lang}: every question is in the report`);
    assert.ok(text.includes("> B7 & <b>x</b>\n"), "answers are trimmed and otherwise untouched");
    assert.ok(text.includes(TEXT[lang].rate[0]) && text.includes(TEXT[lang].device[1]), "the first choice counts, though its number is zero");
    assert.ok(text.includes(TEXT[lang].none), "a blank answer is reported as blank");
    assert.ok(!text.includes("undefined"));
  }
}
assert.ok(isEmpty({}) && isEmpty({ t0: " " }) && !isEmpty({ r1: 0 }));
assert.ok(taskDone({ rate: true }, { r0: 0 }, 0) && !taskDone({}, { r0: 0 }, 0) && !taskDone({ rate: true }, {}, 0));
console.log("prova: ok");
