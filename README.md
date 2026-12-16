# d0m3n1c0x.github.io

The front page of my portfolio: three projects readable in two minutes, then the rest.
Live at **https://d0m3n1c0x.github.io/**.

One HTML file, no build step. The short loops in `media/` are recorded from the live project pages with
the Chrome already installed, so they show the tools as they are today:

```bash
python3 -m venv .venv && .venv/bin/pip install playwright pillow
.venv/bin/python tools/record.py          # all loops and the link preview
.venv/bin/python tools/record.py vimeo    # one loop
```

Each loop also has a still (`media/*.png`), shown instead of the animation to anyone who asks their
system for reduced motion.

## The tools page

`try/` ([live](https://d0m3n1c0x.github.io/try/), [italiano](https://d0m3n1c0x.github.io/try/it.html)) gathers
every tool of the portfolio, grouped like the map, each with a picture of it running on its example. The list
and the text in both languages live in `try/tools.json`; the pages are built from it, and CI checks they are current:

```bash
python3 tools/try.py            # build try/index.html and try/it.html
python3 tools/try.py --check    # what CI runs
.venv/bin/python tools/try_shots.py   # retake the pictures from the sibling clones (needs playwright)
```
