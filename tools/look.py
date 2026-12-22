"""
The look shared by the pages built here (map/, try/, cases/): the metro network of brand/metro. Cabin for the words,
one colour per line, the night colour on top of every page. index.html is written by hand with the same values.
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://d0m3n1c0x.github.io"
_NET = json.loads((ROOT / "brand" / "metro" / "network.json").read_text(encoding="utf-8"))
LINES = _NET["lines"]
NIGHT = "#141a46"
FONT = 'Cabin,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'
ICON = ('<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E'
        '%3Crect width=\'32\' height=\'32\' rx=\'8\' fill=\'%23141a46\'/%3E%3Ccircle cx=\'16\' cy=\'16\' r=\'8\' '
        'fill=\'none\' stroke=\'%23ffc22e\' stroke-width=\'5\'/%3E%3C/svg%3E">')


def line_of(repo: str) -> str:
    """The metro line a project's stop is drawn on."""
    return _NET["stations"][repo]["line"]


def line_colours(theme: str) -> dict[str, str]:
    """A line is drawn in its cover's colour on white, and in the brighter track colour at night."""
    return {k: v["background" if theme == "light" else "track"].lower() for k, v in LINES.items()}


def _vars(theme: str) -> str:
    return "".join(f"--l-{k}:{v};" for k, v in line_colours(theme).items())


_LIGHT = ("--paper:#ffffff;--paper-2:#f3f5fb;--surface:#ffffff;--ink:#14181d;--ink-soft:#3c444d;--muted:#5d6670;"
          "--line:#e2e5e9;--line-strong:#b9c0c8;--accent:#2440c8;--on-accent:#ffffff;" + _vars("light") + "color-scheme:light")
_DARK = ("--paper:#0b0e24;--paper-2:#12173a;--surface:#151a3c;--ink:#f4f5fb;--ink-soft:#ccd1ea;--muted:#a2a9cc;"
         "--line:#262c55;--line-strong:#4a5288;--accent:#9db0ff;--on-accent:#0b0e24;" + _vars("dark") + "color-scheme:dark")

BASE = (f"""
@font-face{{font-family:Cabin;src:url(../brand/metro/fonts/cabin-web.woff2) format("woff2");font-weight:400 700;font-display:swap}}
:root{{{_LIGHT};--font:{FONT}}}
@media screen and (prefers-color-scheme:dark){{:root{{{_DARK}}}}}
"""
        + "".join(f".l-{k}{{--c:var(--l-{k})}}" for k in LINES)
        + f"""
*,*::before{{box-sizing:border-box}}
body{{margin:0;background:var(--paper);color:var(--ink);font:400 17px/1.55 var(--font);-webkit-font-smoothing:antialiased}}
a{{color:var(--accent);text-decoration:none}}a:hover{{text-decoration:underline;text-underline-offset:3px}}
a:focus-visible,[tabindex]:focus-visible{{outline:3px solid var(--accent);outline-offset:3px;border-radius:6px}}
h1,h2,h3,h4{{font-weight:700;letter-spacing:-.012em;line-height:1.14;margin:0;text-wrap:balance}}
.wrap{{max-width:1160px;margin:0 auto;padding:0 20px}}
.band{{background:var(--band,{NIGHT});color:var(--on-band,#fff)}}
.band a{{color:inherit}}.band a:focus-visible{{outline-color:currentColor}}
.top{{display:flex;justify-content:space-between;gap:6px 20px;flex-wrap:wrap;padding-top:14px;font-size:16px;font-weight:600}}
.top nav{{display:flex;gap:0 20px;flex-wrap:wrap}}.top a{{display:inline-flex;align-items:center;min-height:36px}}
.band h1{{font-size:clamp(34px,5vw,56px);line-height:1.06;margin:44px 0 16px;max-width:18em}}
.band .lede{{font-size:20px;line-height:1.5;color:#c3cbf0;max-width:44em;margin:0}}
.facts{{display:grid;grid-template-columns:repeat(4,1fr);gap:20px 32px;margin:36px 0 0;padding:0 0 44px;list-style:none}}
.facts b{{display:block;font-size:36px;line-height:1.1}}
.facts span{{display:block;margin-top:4px;color:#c3cbf0;font-size:16px;line-height:1.35;max-width:15em}}
@media (max-width:760px){{.facts{{grid-template-columns:1fr 1fr;padding-bottom:32px}}.facts b{{font-size:30px}}
.band h1{{margin-top:28px}}.band .lede{{font-size:18px}}}}
footer{{margin-top:64px;border-top:1px solid var(--line);padding:22px 0 44px;color:var(--muted);font-size:15px}}
footer a{{text-decoration:underline;text-underline-offset:3px}}
@media (prefers-reduced-motion:reduce){{*{{transition:none!important}}}}
""")


def og(prefix: str = "og") -> str:
    """The link preview: the metro map, drawn by tools/covers.py."""
    size = {"og": (1200, 630), "og-cases": (1280, 640)}[prefix]
    return (f'<meta property="og:image" content="{SITE}/media/{prefix}.png">\n<meta property="og:image:width" content="{size[0]}">'
            f'<meta property="og:image:height" content="{size[1]}">\n<meta property="og:image:alt" content="A metro map of '
            f'eighteen projects on seven lines, from pay and people to hiring and history.">')


def band_style(repo: str) -> str:
    """The header of a page about one project, in the colours of its line."""
    c = LINES[line_of(repo)]
    return f'--band:{c["background"].lower()};--on-band:{c["ink"]}'


def cover(repo: str, up: str = "../") -> str:
    return f'<img src="{up}media/covers/{html.escape(repo)}.png" width="800" height="400" loading="lazy" alt="">'
