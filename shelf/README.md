# The staff shelf

One staff list for every HR tool of the portfolio, kept in the browser and locked with a password.

All the tools live on `d0m3n1c0x.github.io`, so they share the browser's storage. A list kept by one can be opened by
another, and nothing is sent anywhere.

| File | What it does |
|---|---|
| `peek.js` | Reads what is not secret: the date, how many people, which kinds of column. It cannot open the list |
| `shelf.js` | Reads the columns, locks the list, opens it, and gives each tool the view it needs |
| `strip.js` | The strip under a tool's file box, and the dialogs to keep, open and delete, in English and Italian |
| `shelf.css` | Their look; each tool gives its own accent colour |

## What is kept

One record in IndexedDB (`staff-shelf`), for 90 days, deleted at the next visit after that. The rows are encrypted with
AES-256-GCM; the key comes from the password through PBKDF2-SHA-256, 600,000 rounds. The password is never stored, so each
tool asks for it, and a lost password means loading the file again. The part anyone can read is bound to the locked part:
change it and the list no longer opens.

It is locked, not only stored, because every page of the site shares the same storage, and some of them load a visit counter
from another site.

Columns with names, emails, tax codes, phone numbers or bank accounts never stay, whether the header or the content
gives them away. Columns the tools do not know are left out unless the user ticks them.

Figures, dates and the codes for women and men are read when a tool asks for its view, from the whole list, with
[design/values.js](../design/README.md#reading-a-cell). Every tool gets the same person with the same pay.

Before the list is kept, [its page](../staff/) checks it ([check.js](../staff/check.js)): totals counted as people, repeated
employee numbers, impossible dates, monthly pay among yearly pay. It names the lines, and writes them to an Excel file.

## Corrections on the page

What the check finds can be corrected there, line by line or for every line with the same wrong word
([repair.js](../staff/repair.js)). The file on the computer never changes: each correction is a step laid over it
([mend.js](../staff/mend.js)), so it can be undone, and the check and the figures follow at once. A corrected column keeps the
reading it had: fixing the one cell that showed the month first does not turn the other dates round. The corrected list can
be kept like any other, or downloaded in Excel with every column of the original, names included, and a second sheet
that says what was corrected.

## The company at a glance

As soon as a list is loaded, or a kept one is opened, the page shows people, cost, pay gap, exits and who may still be here
in three years, then departments and countries side by side, and writes them to Excel. The page works out only what the list
says by itself ([company.js](../staff/company.js)). Every other figure comes from its tool: each of the four publishes a
`summary.js`, `summary(list) -> figures`, which the tool also uses to read the same list, and a browser test in its
repository checks that both say the same. If a tool does not answer, its figure is missing and the others stay.

## A decision tried

A raise (a share or an amount, for a department, a country, a level, or only below a given pay) or new people, up to six
decisions one on top of the other ([trial.js](../staff/trial.js)). Each decision turns the list into another list
([decide.js](../staff/decide.js)) and the same tools are asked again, so the page prices nothing itself: cost, pay gap,
groups of equal work that differ and people still here in three years are theirs. Figures are for a full year. New people are
full time, start on the day of the list, and get the bonus, title and hours usual for those like them.

## The report

A Word document for the management ([report.js](../staff/report.js)): the figures, the decision being tried, what changed
since the earlier list, the deadlines ahead, departments and countries, and how to read it all. It works nothing out: each part of the page hands
over what it shows, already in words. It names nobody, and can be read on the page before it is downloaded.

## What the company owes

The dates by which the employer of each country owes a pay gap report, the day to close a gap by, and what the AI Act asks
of an employer that uses AI on its people ([duties.js](../staff/duties.js), [calendar.js](../staff/calendar.js)), with a
calendar file for Outlook, Google and Apple. The law is not written here: the pay transparency kit and the AI Act kit hold
it, with its sources and the day it was last checked, and hand it over through their `calendar.js`. A date that rests on the
directive, because the country has no act yet, says so. The file names nobody.

## Two lists compared

With a new list on the page, the one already kept (or an earlier file) can be set beside it: who joined, who left, what
changed for those who stayed, and a yearly pay bill that adds up from one list to the other
([compare.js](../staff/compare.js)). People are matched by employee number, with or without leading zeros. Pay is compared as
yearly full-time pay in euro at the newer list's rate, so hours, monthly pay and exchange rates never look like raises. What
may be a mistake is listed apart: people gone without a leaving date, a number that now belongs to somebody else, a cut.
`sample_staff_before.csv` is the sample company a month earlier, written by [sample_before.py](../tools/sample_before.py).

## What each tool gets

| Tool | Gets |
|---|---|
| People budget | people in the company on the day of the list; someone due to leave becomes a contract end |
| Workforce plan | the same, plus the people who left, because it learns turnover from them |
| Pay transparency | pay multiplied by the part-time share, zloty turned into euro when the list mixes currencies |
| Pay range builder | the same pay, with Polish pay in zloty |
| Job evaluation committee | one line per job title and level, with how many women and men hold it; no person |
| Interview check | employee number, start and leaving date, and a performance rating if one was kept; never gender or age |
| Retention check | people in the company and people who left, with dates, department, country, level, sex, pay and bonus, and the columns the user chose to keep; Polish pay in euro |
| Employee survey | the date and the number of people, to estimate a response rate |

**The survey is kept apart on purpose.** Its answers are anonymous, and a staff list next to them, even by department, could
point to a person. It carries `peek.js` only, never writes to the shelf, and a test in its repository fails if that changes.

## Limits

- One device and one browser: a list kept in Chrome is not found by Safari, or by a private window.
- A browser may clear its storage by itself. Safari does after seven days of use without a visit to the site.
- One list at a time is kept; a second one is only compared, never stored.
- Tried on the sample company and on invented files, not yet on a real company's.
