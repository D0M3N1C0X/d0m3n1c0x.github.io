# strumenti-design

The shared base of the portfolio's browser tools: one look, two languages, and the plumbing every tool needs to
work on the user's own files without sending them anywhere.

| File | What it gives a tool |
|---|---|
| `strumenti.css` | The look: system font, spacing, cards, a drop zone for files, buttons at least 44px tall, tables, light and dark from the system setting, print styles |
| `i18n.js` | Italian and English in the same page, remembered on the device; numbers, money and percentages in the right format |
| `table.js` | A CSV or Excel file turned into rows; its columns matched to the ones the tool needs, by name or alias, with the user's choices remembered |
| `values.js` | What a cell means: figures, dates, women and men, countries |
| `docx.js` | Word documents, in each tool's colours |
| `workfile.js` | The working file, locked with a password |
| `xlsx.js` | Excel files read and written in the page, with no library: an .xlsx is a zip of XML, and the browser can inflate zip entries itself |

## Rules every tool follows

1. **The user's file never leaves the computer.** No upload, no server, no script from another site on the tool
   page. Each tool says so on screen, and it can be checked by going offline after the page has loaded.
2. **Plain words.** Every screen explains what to do next in a sentence; technical terms only where the user's own
   job uses them.
3. **Both languages, everywhere**: interface, messages, downloaded files.
4. **Large, visible, reachable**: targets of at least 44px, a visible focus ring, works with the keyboard alone and
   at 200% zoom.

## Reading a cell

Eleven tools read companies' files. When each had its own way of doing it, the same file gave different numbers: `0.8` in
a file with decimal commas was a part-time share of 0.8 in one tool and 8 in another. Now `values.js` is the only place.

- **It reads a whole column, not a cell.** `1.234` can be a thousand or little more than one, `03/04/2026` March or April,
  `M` *mujer* or *male*. Only the other cells tell.
- **It never guesses in silence.** An empty cell is `null`; what it cannot read is `undefined`, and the tool must say so.

`table.js` is strict: two columns with the same name, or two sheets that both fit, stop the reading and ask. A tool whose
files repeat a header on purpose (survey comments, payslip items) passes `loose: true`, and the second becomes `name (2)`.

## Using it in a tool

Each tool keeps its own copy in `web/design/`, so its page works on its own and offline. Never change a copy: change the file
here, then

```sh
python3 tools/shelf.py --apply ~/code     # copy it into the local clones, with tests/shared.sha256
```

Each tool's CI checks its copies against that list, and CI here compares them with the originals. Merge the tools first and
this repository last.

```html
<link rel="stylesheet" href="design/strumenti.css">
<script type="module">
  import { createI18n } from "./design/i18n.js";
  import { readTable, matchColumns } from "./design/table.js";
</script>
```

## Tests

`node design/tests/<name>.test.mjs`, for `table`, `xlsx`, `values` and `files` (`xlsx` also round-trips a workbook and reads
real ones passed as arguments; `files` reads the damaged and unusual ones). CI runs them all and opens the written workbook with openpyxl.
