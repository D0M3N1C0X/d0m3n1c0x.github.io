# d0m3n1c0x.github.io

The front page of my portfolio: who I am and three projects to look at first, in a minute, then the rest.
Live at **https://d0m3n1c0x.github.io/**.

One HTML file. The map and the covers in it are drawn by `brand/metro` (below); the rest is written by hand. The short loops in `media/` are recorded from the live project pages with
the Chrome already installed, so they show the tools as they are today:

```bash
python3 -m venv .venv && .venv/bin/pip install playwright pillow
.venv/bin/python tools/record.py          # all loops
.venv/bin/python tools/record.py vimeo    # one loop
```

Each loop also has a still (`media/*.png`), shown instead of the animation to anyone who asks their
system for reduced motion.

## The metro map and the covers

Every project is a stop on one metro network: a line for each subject, a colour for each line. The same network
draws the map at the top of the page and of my profile, the cover that opens each repository's README, and the
link previews.

| File | What it holds |
|---|---|
| `brand/metro/network.json` | lines, stops, and the words on every cover |
| `brand/metro/data.json` | the numbers behind the drawings, read from the repositories |
| `brand/metro/figures.mjs` | the drawing for each project |
| `brand/metro/metro.mjs` | the covers and the map, as SVG |

```bash
python3 tools/metro_data.py          # read the numbers again from the sibling clones, and check the words against them
.venv/bin/python tools/covers.py     # redraw everything: covers and previews in each clone, map and cards here
```

The covers move a little: the line draws itself once, then a train runs along it. Anyone who asks their system for
less motion gets a still picture. Type is [Cabin](https://github.com/impallari/Cabin) and
[Archivo](https://github.com/Omnibus-Type/Archivo), both under the SIL Open Font License, cut down to the characters
in use. Florence's streets and river are © OpenStreetMap contributors (ODbL).

The pages built here (`map/`, `try/`, `cases/`) share the same look through `tools/look.py`: each project keeps the
colour of its line. Each card on the home page also carries a label, *synthetic demo*, *public-data study* or
*prototype*, which has to match the status in `map/portfolio.json` and at the top of the project's README.

## Figures that stay true

The figures on this site and on my profile are copied from the projects, and a project can change after the copy.
`tools/figures.py` compares the two: the figures people read first against the sentence each one comes from
(`tools/figures.json`), and every other number about a project against that project's own documents. A workflow runs it
every Monday and opens an issue with whatever no longer matches; the issue closes itself once the text is corrected.

```bash
python3 tools/figures.py                     # needs the sibling clones and the profile (folder D0M3N1C0X)
python3 -m unittest tools/test_figures.py
```

It finds a number that a project has dropped or replaced. It does not prove that the number is right, or that the
sentence around it is: the video in `media/` is outside it too.

## The tools page

`try/` ([live](https://d0m3n1c0x.github.io/try/), [italiano](https://d0m3n1c0x.github.io/try/it.html)) gathers
every tool of the portfolio, grouped like the map, each with a picture of it running on its example. The list
and the text in both languages live in `try/tools.json`; the pages are built from it, and CI checks they are current:

```bash
python3 tools/try.py            # build try/index.html and try/it.html
python3 tools/try.py --check    # what CI runs
.venv/bin/python tools/try_shots.py   # retake the pictures from the sibling clones (needs playwright)
```

## One staff list for the HR tools

`staff/` ([live](https://d0m3n1c0x.github.io/staff/)) is where a company loads its staff list once. The People budget, the
workforce plan, the pay transparency tool, the pay range builder, the job evaluation committee and the interview check find it, on that device only and locked with a password; the employee survey
learns only how many people there are. The page also shows the company at a glance: people, cost, pay gap and exits, each
figure from its own tool. The code is in [`shelf/`](shelf/README.md), copied unchanged into each tool:

```bash
python3 tools/shelf.py --apply ..    # copy it into the sibling clones
python3 tools/shelf.py               # what CI runs: the copies on GitHub are the same
node shelf/tests/shelf.test.mjs
node staff/tests/page.test.mjs ..    # the page in a browser, with the tools beside it (needs Playwright)
```

## The testers' page

`prova/` is for people Domenico asks to try a tool: three tasks and a few questions for each of four tools, in Italian and
English. It has no server and may not connect to anything: the answers stay on the tester's device, and the tester sends
them as a chat message. It is left out of the menus and of search engines. The tasks are in `prova/prove.js`:

```bash
node prova/tests/prova.test.mjs
```

## The Orditura demo

`orditura/` ([live](https://d0m3n1c0x.github.io/orditura/)) is a demo of Orditura, an HR app for very small Italian companies.
It is made of recorded pages with invented people, company and amounts, and has no server. The files are generated by the
app's own repository, which is private, so do not edit them here.
`orditura/controllo/` is a free check of workplace-safety dates for small Italian workshops: no server, data stays in the browser.
`orditura/ora/` works out what an hour of work costs a small Italian workshop, and what to charge for it: same rules, no server.
