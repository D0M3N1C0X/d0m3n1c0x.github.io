# d0m3n1c0x.github.io

The front page of my portfolio: three projects readable in two minutes, then the rest.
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

## The tools page

`try/` ([live](https://d0m3n1c0x.github.io/try/), [italiano](https://d0m3n1c0x.github.io/try/it.html)) gathers
every tool of the portfolio, grouped like the map, each with a picture of it running on its example. The list
and the text in both languages live in `try/tools.json`; the pages are built from it, and CI checks they are current:

```bash
python3 tools/try.py            # build try/index.html and try/it.html
python3 tools/try.py --check    # what CI runs
.venv/bin/python tools/try_shots.py   # retake the pictures from the sibling clones (needs playwright)
```
