"""
The tools page: every tool of the portfolio in one place, each opened on its example in one click.

    python3 tools/try.py            # try/index.html and try/it.html
    python3 tools/try.py --check    # fails if the pages are not what try/tools.json and map/portfolio.json give

try/tools.json lists the tools (where each is published, what it does in English and Italian, how its picture is
taken); map/portfolio.json gives the stage of the HR year each belongs to and the question its project answers, so
the page and the map never disagree. The pictures in try/img come from tools/try_shots.py. Standard library only.
"""
import argparse
import html
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TRY = ROOT / "try"
SITE = "https://d0m3n1c0x.github.io"

TEXT = {
    "en": {
        "file": "index.html", "other": "it.html", "other_lang": "it", "lang": "Italiano",
        "title": "Try the tools · Domenico Perroni",
        "desc": "Every tool of the portfolio in one place: open it, load the example in one click, then try it on your own file. Nothing to install, nothing leaves the browser.",
        "nav": [("../", "Portfolio"), ("../cases/", "Case studies"), ("../map/", "The portfolio as one system")],
        "eyebrow": "Try the tools",
        "h1": "Fourteen tools. Open one, load the example, see the answer.",
        "lede": "Each tool runs a project's analysis in the browser: the same calculations as its repository, on an example "
                "that loads in one click, or on your own Excel or CSV file. Nothing to install, no account, and your file is "
                "never uploaded.",
        "facts": [("{n}", "tools, each opened on an example in one click"), ("0", "files uploaded: every calculation runs in the page"),
                  ("2", "languages, English and Italian, in every tool"), ("CI", "checks each tool's numbers against its repository's code")],
        "stages": {"beyond": "Beyond HR"},
        "open": "Open the tool", "example": "Example: {x}", "project": "The project", "question": "The question",
        "pic": "{name}, on its example",
        "foot": "Synthetic organisation and public data, real methods. The page is built from "
                "<a href=\"https://github.com/D0M3N1C0X/d0m3n1c0x.github.io/blob/main/try/tools.json\">tools.json</a> and the "
                "<a href=\"../map/\">portfolio map</a>; each picture is the tool running on its example.",
    },
    "it": {
        "file": "it.html", "other": "index.html", "other_lang": "en", "lang": "English",
        "title": "Prova gli strumenti · Domenico Perroni",
        "desc": "Tutti gli strumenti del portfolio in un posto: aprili, carica l'esempio con un clic, poi provali sul tuo file. Niente da installare, niente esce dal browser.",
        "nav": [("../", "Portfolio"), ("../cases/", "Casi di studio"), ("../map/it.html", "Il portfolio come un sistema")],
        "eyebrow": "Prova gli strumenti",
        "h1": "Quattordici strumenti. Aprine uno, carica l'esempio, leggi la risposta.",
        "lede": "Ogni strumento fa girare nel browser l'analisi di un progetto: gli stessi calcoli del suo repo, su un esempio "
                "che si carica con un clic, o sul tuo file Excel o CSV. Niente da installare, nessun account, e il tuo file non "
                "viene mai caricato online.",
        "facts": [("{n}", "strumenti, ognuno con un esempio a un clic"), ("0", "file caricati online: ogni calcolo avviene nella pagina"),
                  ("2", "lingue, italiano e inglese, in ogni strumento"), ("CI", "verifica i numeri di ogni strumento contro il codice del suo repo")],
        "stages": {"beyond": "Oltre l'HR"},
        "open": "Apri lo strumento", "example": "Esempio: {x}", "project": "Il progetto", "question": "La domanda",
        "pic": "{name}, sul suo esempio",
        "foot": "Organizzazione sintetica e dati pubblici, metodi reali. La pagina è costruita da "
                "<a href=\"https://github.com/D0M3N1C0X/d0m3n1c0x.github.io/blob/main/try/tools.json\">tools.json</a> e dalla "
                "<a href=\"../map/it.html\">mappa del portfolio</a>; ogni immagine è lo strumento al lavoro sul suo esempio.",
    },
}

CSS = """
:root{--paper:#ffffff;--paper-2:#f5f5f7;--surface:#ffffff;--ink:#1d1d1f;--ink-soft:#424245;--muted:#6e6e73;--line:#e8e8ed;
--line-strong:#d2d2d7;--accent:#0066cc;--accent-wash:#eef5fd;--glow:none;--shadow:0 1px 2px rgba(0,0,0,.04),0 12px 32px rgba(0,0,0,.07);
--font:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
--display:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--paper:#000000;--paper-2:#0b0c0f;--surface:#15171c;--ink:#f5f5f7;
--ink-soft:#c7c9d1;--muted:#8b8f9a;--line:#23262e;--line-strong:#343844;--accent:#4f8cff;--accent-wash:#101b33;--shadow:none;color-scheme:dark;
--glow:radial-gradient(55% 70% at 90% 0%,rgba(79,140,255,.25),transparent 70%),radial-gradient(40% 60% at 100% 35%,rgba(139,92,246,.2),transparent 70%)}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);background-image:var(--glow);background-repeat:no-repeat;color:var(--ink);
font:400 17px/1.55 var(--font);-webkit-font-smoothing:antialiased;letter-spacing:-.003em}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:3px}
a:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:10px}
.wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.top{display:flex;justify-content:space-between;gap:16px;padding:22px 0 0;font-size:14px;color:var(--muted)}
.top nav{display:flex;gap:18px;flex-wrap:wrap}.top a{color:var(--muted)}
header{padding:56px 0 18px}
.eyebrow{font:600 13px/1.4 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--accent);margin:0}
h1,h2,h3{font-family:var(--display);font-weight:700;letter-spacing:-.02em;margin:0}
h1{font-size:clamp(34px,5.6vw,58px);line-height:1.05;letter-spacing:-.035em;margin:12px 0 18px;max-width:17em}
.lede{font-size:20px;line-height:1.5;color:var(--ink-soft);max-width:46em;margin:0}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:34px 0 0;padding:0;list-style:none}
.facts li{background:var(--paper-2);border-radius:18px;padding:18px 20px}
.facts b{display:block;font:700 34px/1.1 var(--display);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
@media (prefers-color-scheme:dark){.facts b{background:linear-gradient(100deg,#fff 0%,#9cc0ff 60%,#b79cff 100%);
-webkit-background-clip:text;background-clip:text;color:transparent}}
.facts span{display:block;margin-top:6px;color:var(--muted);font-size:14px;line-height:1.4}
section{padding:48px 0 0}
h2{font-size:28px;margin:0 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px;margin:0;padding:0;list-style:none}
.tool{display:flex;flex-direction:column;background:var(--paper-2);border:1px solid var(--line);border-radius:24px;overflow:hidden;
box-shadow:var(--shadow);transition:transform .15s,border-color .15s}
.tool:hover{transform:translateY(-2px);border-color:var(--line-strong)}
.shot{display:block;aspect-ratio:16/10;background:var(--surface);border-bottom:1px solid var(--line);overflow:hidden}
.shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top left}
.body{display:flex;flex-direction:column;gap:10px;padding:20px 22px 22px;flex:1}
.q{font:600 13px/1.4 var(--font);color:var(--muted);margin:0}
h3{font-size:21px;line-height:1.2}
h3 a{color:var(--ink)}
.what{color:var(--ink-soft);font-size:16px;line-height:1.5;margin:0}
.foot-row{display:flex;flex-direction:column;align-items:flex-start;gap:12px;margin-top:auto;padding-top:6px}
.ex{font-size:14px;color:var(--muted)}
.go{display:inline-flex;align-items:center;min-height:44px;padding:10px 18px;border-radius:999px;background:var(--accent);color:#fff;
font:600 15px var(--font)}
@media (prefers-color-scheme:dark){.go{color:#00152b}}
.go:hover{text-decoration:none;filter:brightness(1.08)}
.proj{font-size:14px}
footer{color:var(--muted);font-size:14px;padding:56px 0 48px}
@media (max-width:520px){.grid{grid-template-columns:1fr}.lede{font-size:18px}.facts{grid-template-columns:1fr 1fr;gap:10px}.facts li{padding:14px 16px}.facts b{font-size:28px}.facts span{font-size:13px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
"""

STAGE_ORDER = ["people", "pay", "plan", "hire", "beyond"]


def load() -> tuple[dict, dict]:
    tools = json.loads((TRY / "tools.json").read_text(encoding="utf-8"))
    portfolio = json.loads((ROOT / "map" / "portfolio.json").read_text(encoding="utf-8"))
    return tools, portfolio


def check_data(tools: dict, portfolio: dict) -> list[str]:
    """What would make the page wrong: unknown projects, URLs outside the project's site, missing pictures or text."""
    nodes = {n["id"]: n for n in portfolio["nodes"]}
    errors = []
    for t in tools["tools"]:
        n = nodes.get(t["node"])
        if not n:
            errors.append(f"{t['id']}: {t['node']} is not in map/portfolio.json")
            continue
        if not t["url"].startswith(f"{SITE}/{t['repo']}/"):
            errors.append(f"{t['id']}: {t['url']} is not under {SITE}/{t['repo']}/")
        for lang in ("en", "it"):
            if not all(t[lang].get(k) for k in ("name", "what", "example")):
                errors.append(f"{t['id']}: {lang} text incomplete")
        for scheme in ("light", "dark"):
            if not (TRY / "img" / f"{t['id']}-{scheme}.webp").exists():
                errors.append(f"{t['id']}: try/img/{t['id']}-{scheme}.webp missing (run tools/try_shots.py)")
    if len({t["id"] for t in tools["tools"]}) != len(tools["tools"]):
        errors.append("tool ids are not unique")
    return errors


def stage_of(node: dict) -> str:
    return node.get("stage") or "beyond"


def page(lang: str, tools: dict, portfolio: dict) -> str:
    t = TEXT[lang]
    nodes = {n["id"]: n for n in portfolio["nodes"]}
    names = {s["id"]: s[lang] for s in portfolio["stages"]} | t["stages"]
    e = html.escape
    n = len(tools["tools"])
    canonical = f"{SITE}/try/" + ("" if lang == "en" else "it.html")
    out = [f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(t['title'])}</title>
<meta name="description" content="{e(t['desc'])}">
<link rel="canonical" href="{canonical}">
<link rel="alternate" hreflang="en" href="{SITE}/try/"><link rel="alternate" hreflang="it" href="{SITE}/try/it.html">
<meta property="og:title" content="{e(t['title'])}">
<meta property="og:description" content="{e(t['desc'])}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE}/try/img/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230071e3'/%3E%3C/svg%3E">
<style>{CSS}</style>
<!-- Visits counted with GoatCounter: no cookies, no personal data (https://www.goatcounter.com) -->
<script data-goatcounter="https://domenicoperroni.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<div class="wrap">
<div class="top"><nav>{''.join(f'<a href="{h}">{e(x)}</a>' for h, x in t['nav'])}</nav>
<a href="{t['other']}" hreflang="{t['other_lang']}">{t['lang']}</a></div>
<header>
<p class="eyebrow">{e(t['eyebrow'])}</p>
<h1>{e(t['h1'])}</h1>
<p class="lede">{e(t['lede'])}</p>
<ul class="facts">{''.join(f'<li><b>{e(v.format(n=n))}</b><span>{e(s)}</span></li>' for v, s in t['facts'])}</ul>
</header>"""]
    for stage in STAGE_ORDER:
        group = [x for x in tools["tools"] if stage_of(nodes[x["node"]]) == stage]
        if not group:
            continue
        out.append(f'<section aria-labelledby="s-{stage}">\n<h2 id="s-{stage}">{e(names[stage])}</h2>\n<ul class="grid">')
        for x in group:
            node, txt = nodes[x["node"]], x[lang]
            url = x["url"] + ("?lang=it" if lang == "it" else "")
            out.append(f"""<li class="tool">
<a class="shot" href="{e(url)}" tabindex="-1" aria-hidden="true"><picture>
<source media="(prefers-color-scheme: dark)" srcset="img/{x['id']}-dark.webp">
<img src="img/{x['id']}-light.webp" width="1200" height="750" loading="lazy" decoding="async" alt="{e(t['pic'].format(name=txt['name']))}">
</picture></a>
<div class="body">
<p class="q">{e(node['question'][lang])}</p>
<h3><a href="{e(url)}">{e(txt['name'])}</a></h3>
<p class="what">{e(txt['what'])}</p>
<div class="foot-row"><span class="ex">{e(t['example'].format(x=txt['example']))}</span><a class="go" href="{e(url)}">{e(t['open'])}</a></div>
<a class="proj" href="https://github.com/D0M3N1C0X/{x['repo']}">{e(t['project'])}: {e(x['repo'])}</a>
</div>
</li>""")
        out.append("</ul>\n</section>")
    out.append(f"<footer>{t['foot']}</footer>\n</div>\n</body>\n</html>\n")
    return "\n".join(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[1])
    ap.add_argument("--check", action="store_true", help="fail if the pages are out of date or the data is wrong")
    args = ap.parse_args()
    tools, portfolio = load()
    errors = check_data(tools, portfolio)
    for lang in ("en", "it"):
        target = TRY / TEXT[lang]["file"]
        built = page(lang, tools, portfolio)
        if args.check:
            if not target.exists() or target.read_text(encoding="utf-8") != built:
                errors.append(f"{target.relative_to(ROOT)} is out of date: run python3 tools/try.py")
        else:
            target.write_text(built, encoding="utf-8")
    for err in errors:
        print("error:", err, file=sys.stderr)
    if not errors:
        print(f"try/: {len(tools['tools'])} tools, English and Italian")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
