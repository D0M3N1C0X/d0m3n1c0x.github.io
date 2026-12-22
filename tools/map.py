"""
The portfolio as one system: the map page, the per-repository images and the README blocks, all from one file.

    python3 tools/map.py                    # map/index.html, map/it.html, map/img/*.svg, map/readme/*.md
    python3 tools/map.py --apply ~/code     # also writes each README block into the clones under ~/code

map/portfolio.json says, for every public repository, the question it answers, what it is worth alone and what it
gives the others, and, for every edge, what one repository takes from another and where in the consumer's code
that can be seen. tools/map_check.py proves those edges against the code; this script only draws them. Standard
library only, so it runs anywhere the site is built.
"""
import argparse
import base64
import html
import json
import re
import sys
from pathlib import Path

import look

ROOT = Path(__file__).resolve().parent.parent
MAP = ROOT / "map"
SITE = "https://d0m3n1c0x.github.io"
REPO = "https://github.com/D0M3N1C0X"
START = "<!-- portfolio-map:start"
DASH = ' stroke-dasharray="4 4"'
END = "<!-- portfolio-map:end -->"
STATUS_START = "<!-- portfolio-status:start"
STATUS_END = "<!-- portfolio-status:end -->"

# Layout of the drawing, in SVG units: five columns (pay takes two), three rows, the engine underneath.
X0, COLW, NODE_W, NODE_H = 28, 240, 208, 62
W = 2 * X0 + 4 * COLW + NODE_W
Y0, ROWH = 84, 92
BEYOND_Y = Y0 + 3 * ROWH + 26
ENGINE_Y = BEYOND_Y + NODE_H + 46
H = ENGINE_Y + 56 + 24
FONT = look.FONT

THEMES = {
    "light": {"bg": "#ffffff", "surface": "#ffffff", "ink": "#14181d", "muted": "#5d6670", "line": "#b9c0c8",
              "edge": "#7d8791", "accent": "#2440c8"},
    "dark": {"bg": "#0b0e24", "surface": "#151a3c", "ink": "#f4f5fb", "muted": "#a2a9cc", "line": "#4a5288",
             "edge": "#7f88b8", "accent": "#9db0ff"},
}

T = {
    "en": {
        "title": "One portfolio, one system · Domenico Perroni",
        "desc": "How each repository stands on its own and what it gives the others: one synthetic organisation, real European data, one engine that checks every spreadsheet.",
        "h1": "Every project stands alone. Together they run an HR year.",
        "lede": "Each repository answers one question a team would ask, and can be opened, run and checked on its own. "
                "Most of them also work on the same organisation and hand their results to the next, the way an HR "
                "function does across a year: who leaves, what pay should be, what people will cost, whom to hire.",
        "facts": ["projects in the system", "data links, each checked against the code", "repositories whose Excel model the same engine checks", "organisation of 4,000 people, shared by"],
        "facts_tail": "repositories",
        "how": "How to read the map",
        "how_items": ["Columns follow the HR year, left to right. Colours are the lines of the metro map.", "An arrow is a file one repository copies from another, at a fixed commit or checksum."],
        "stage_engine": "Underneath everything",
        "engine_line": "the engine under {n} repositories: every Excel model reconciled with Python on every change",
        "beyond": "Same method, outside HR",
        "legend": {"org": "the shared organisation", "europe": "real European data", "own": "its own data", "coming": "link being added"},
        "panel_hint": "Select a project on the map to see why it matters on its own and what it gives the others.",
        "alone": "On its own", "together": "In the system", "takes": "Takes from", "gives": "Gives to",
        "nothing_in": "nothing: it is a starting point", "nothing_out": "the reader: it is where the chain ends",
        "repo": "Repository", "live": "Open it", "case": "One-page case",
        "why": "Why it is built like this",
        "why_items": [
            ("Alone", "Every repository builds, tests and publishes on its own. Its inputs are copies, so it never breaks because another one changed."),
            ("Together", "The copies are pinned by commit or checksum: a changed copy stops the build, so a figure in one project and the same figure in the next cannot drift apart."),
            ("Checked", "One engine, excel-twin, proves each Excel model says what the Python says. A script proves every arrow on this page against the code."),
        ],
        "list": "Every project, alone and in the system",
        "mobile": "On a small screen the map is listed below, project by project.",
        "foot": "Synthetic data, real methods. Figures as published on {d}. The map is built from",
        "foot2": "and every arrow is checked against the code.",
        "lang": "Italiano", "lang_href": "it.html", "home": "Portfolio", "cases": "Case studies", "story": "One organisation, as one story",
        "readme_h": "Part of one system",
        "readme_see": "See the whole map",
        "readme_check": "every arrow checked against the code",
        "alt": "Map of the portfolio with {name} highlighted: takes from {ins}; gives to {outs}.",
    },
    "it": {
        "title": "Un portfolio, un sistema · Domenico Perroni",
        "desc": "Come ogni repo sta in piedi da solo e cosa dà agli altri: un'organizzazione sintetica, dati europei reali, un solo motore che controlla ogni foglio di calcolo.",
        "h1": "Ogni progetto sta in piedi da solo. Insieme fanno un anno di HR.",
        "lede": "Ogni repo risponde a una domanda che un team si farebbe, e si può aprire, eseguire e verificare da solo. "
                "Quasi tutti lavorano anche sulla stessa organizzazione e passano i loro risultati al successivo, come "
                "fa una funzione HR nel corso dell'anno: chi se ne va, quanto deve valere la paga, quanto costeranno "
                "le persone, chi assumere.",
        "facts": ["progetti nel sistema", "collegamenti di dati, ognuno verificato sul codice", "repo il cui Excel è controllato dallo stesso motore", "organizzazione di 4.000 persone, condivisa da"],
        "facts_tail": "repo",
        "how": "Come leggere la mappa",
        "how_items": ["Le colonne seguono l'anno HR, da sinistra a destra. I colori sono le linee della mappa.", "Una freccia è un file che un repo copia da un altro, a un commit o checksum fissato."],
        "stage_engine": "Sotto tutto",
        "engine_line": "il motore sotto {n} repo: ogni modello Excel riconciliato con Python a ogni modifica",
        "beyond": "Stesso metodo, fuori dall'HR",
        "legend": {"org": "l'organizzazione comune", "europe": "dati europei reali", "own": "dati propri", "coming": "collegamento in arrivo"},
        "panel_hint": "Seleziona un progetto sulla mappa per vedere perché conta da solo e cosa dà agli altri.",
        "alone": "Da solo", "together": "Nel sistema", "takes": "Prende da", "gives": "Dà a",
        "nothing_in": "niente: è un punto di partenza", "nothing_out": "chi legge: qui la catena finisce",
        "repo": "Repository", "live": "Aprilo", "case": "Caso in una pagina",
        "why": "Perché è costruito così",
        "why_items": [
            ("Da solo", "Ogni repo si costruisce, si verifica e si pubblica da solo. I suoi dati in ingresso sono copie, quindi non si rompe se un altro cambia."),
            ("Insieme", "Le copie sono fissate a commit o checksum: una copia cambiata ferma la build, così una cifra in un progetto e la stessa cifra nel successivo non possono divergere."),
            ("Verificato", "Un solo motore, excel-twin, prova che ogni Excel dice quello che dice Python. Uno script verifica ogni freccia di questa pagina sul codice."),
        ],
        "list": "Ogni progetto, da solo e nel sistema",
        "mobile": "Su uno schermo piccolo la mappa è qui sotto, progetto per progetto.",
        "foot": "Dati sintetici, metodi reali. Cifre come pubblicate il {d}. La mappa è costruita da",
        "foot2": "e ogni freccia è verificata sul codice.",
        "lang": "English", "lang_href": "./", "home": "Portfolio", "cases": "Casi", "story": "Un'organizzazione, una storia",
    },
}


def load():
    data = json.loads((MAP / "portfolio.json").read_text(encoding="utf-8"))
    nodes = {n["id"]: n for n in data["nodes"]}
    for e in data["edges"]:
        for end in (e["from"], e["to"]):
            if end not in nodes:
                sys.exit(f"edge names an unknown repository: {end}")
    for u in data["engine"]["users"]:
        if u not in nodes:
            sys.exit(f"engine user is not on the map: {u}")
    for nid, n in nodes.items():
        if n.get("status", {}).get("level") not in data["statuses"]:
            sys.exit(f"{nid}: status level missing or not one of {', '.join(data['statuses'])}")
    return data, nodes


def font_data():
    """An SVG used as an image cannot load files, so it carries the covers' own subset of Cabin."""
    return base64.b64encode((ROOT / "brand/metro/fonts/cabin.woff2").read_bytes()).decode()


# The stop in front of a name: its colour is the metro line, its shape says whose data the project runs on.
STOP_CSS = ".stopm .disc{fill:var(--c)}"


def stop(x, y, group):
    """Full: the shared company. A ring: data of its own. A ring with a centre: real European data."""
    body = f'<circle class="disc" cx="{x}" cy="{y}" r="8"/>'
    if group not in ("org", "engine"):
        body += f'<circle class="hole" cx="{x}" cy="{y}" r="5"/>'
    if group == "europe":
        body += f'<circle class="disc" cx="{x}" cy="{y}" r="2.6"/>'
    return f'<g class="stopm">{body}</g>'


def key(group, colour="var(--muted)"):
    return (f'<svg class="key" viewBox="-10 -10 20 20" width="18" height="18" aria-hidden="true" style="--c:{colour}">'
            f'{stop(0, 0, group)}</svg>')


def box(n):
    if n.get("engine"):
        return X0, ENGINE_Y, W - 2 * X0, 56
    if n.get("group") == "beyond":
        return X0 + n["col"] * COLW, BEYOND_Y, NODE_W, NODE_H
    return X0 + n["col"] * COLW, Y0 + n["row"] * ROWH, NODE_W, NODE_H


def col_of(n):
    return n.get("col", 0)


def vertical(a, b):
    return col_of(a) == col_of(b) and abs(a.get("row", 0) - b.get("row", 0)) == 1


def ports(data, nodes):
    """Spread the arrows leaving or reaching the same side of a box, so a fan reads as a fan."""
    sides = {}
    for i, e in enumerate(data["edges"]):
        a, b = nodes[e["from"]], nodes[e["to"]]
        ca, cb = col_of(a), col_of(b)
        if vertical(a, b):
            continue
        out_side = "R" if cb >= ca else "L"
        in_side = "L" if cb > ca else "R"
        sides.setdefault((e["from"], out_side), []).append((box(b)[1], i, "out"))
        sides.setdefault((e["to"], in_side), []).append((box(a)[1], i, "in"))
    off = {}
    for (_, side), items in sides.items():
        items.sort()
        k = len(items)
        for j, (_, i, d) in enumerate(items):
            off[(i, d)] = (side, (j - (k - 1) / 2) * min(9, 40 / max(k, 1)))
    return off


def bezier(p0, p1, p2, p3, t=0.5):
    return tuple((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t ** 2 * p2[k] + t ** 3 * p3[k]
                 for k in (0, 1))


def edge_path(e, i, nodes, off):
    a, b = nodes[e["from"]], nodes[e["to"]]
    ax, ay, aw, ah = box(a)
    bx, by, bw, bh = box(b)
    if vertical(a, b):
        x = ax + aw / 2
        sy, ty = (ay + ah, by - 6) if by > ay else (ay, by + bh + 6)
        return f"M{x:.1f},{sy:.1f} L{x:.1f},{ty:.1f}", (x, (sy + ty) / 2), "side"
    s_side, s_off = off[(i, "out")]
    t_side, t_off = off[(i, "in")]
    sy, ty = ay + ah / 2 + s_off, by + bh / 2 + t_off
    sx = ax + aw if s_side == "R" else ax
    tx = bx if t_side == "L" else bx + bw
    if col_of(b) > col_of(a):
        d = (tx - sx) / 2
        c1, c2 = (sx + d, sy), (tx - d, ty)
    elif col_of(b) < col_of(a):
        c1, c2 = (sx - 60, sy), (tx + 60, ty)
    else:
        reach = 22 + 9 * abs(b["row"] - a["row"])
        c1, c2 = (sx + reach, sy), (tx + reach, ty)
        tx += 4
    tx_end = tx - 6 if t_side == "L" else tx + 6
    p = ((sx, sy), c1, c2, (tx_end, ty))
    mid = bezier(*p)
    d = f"M{sx:.1f},{sy:.1f} C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {tx_end:.1f},{ty:.1f}"
    return d, mid, abs(tx_end - sx)


def svg(data, nodes, lang, focus=None, theme=None):
    """The map. With theme=None it uses the page's CSS variables; with a theme it carries its own colours."""
    t = T[lang]
    off = ports(data, nodes)
    users = set(data["engine"]["users"])
    near = set()
    if focus:
        near.add(focus)
        for e in data["edges"]:
            if focus in (e["from"], e["to"]):
                near.update((e["from"], e["to"]))
        if focus == data["engine"]["id"]:
            near.update(users)
    out = []
    style = ""
    if theme:
        c = THEMES[theme]
        colours = "".join(f".l-{k}{{--c:{v}}}" for k, v in look.line_colours(theme).items())
        style = (f"<style>@font-face{{font-family:Cabin;src:url(data:font/woff2;base64,{font_data()}) format('woff2');"
                 f"font-weight:400 700}}{colours}"
                 f".bg{{fill:{c['bg']}}}.node rect.card{{fill:{c['surface']};stroke:{c['line']}}}"
                 f".node.on rect.card{{stroke:var(--c);stroke-width:4}}.t1{{fill:{c['ink']}}}.t2,.stage{{fill:{c['muted']}}}"
                 f".edge path{{stroke:{c['edge']}}}.edge.on path{{stroke:{c['accent']};stroke-width:2.4}}.lbl rect{{fill:{c['bg']}}}"
                 f".lbl text{{fill:{c['ink']}}}#ah path{{fill:{c['edge']}}}#ah-on path{{fill:{c['accent']}}}{STOP_CSS}"
                 f".stopm .hole{{fill:{c['surface']}}}.dot{{fill:{c['muted']}}}"
                 f".dim{{opacity:.22}}.lbl{{display:none}}.edge.on .lbl{{display:inline}}.bundle{{display:none}}"
                 f".bundle.on{{display:inline}}</style>")
    out.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
               f'font-family=\'{FONT}\' role="img" class="map{" focused" if focus else ""}" '
               f'aria-labelledby="map-title"><title id="map-title">{html.escape(t["title"].split(" · ")[0])}</title>{style}')
    out.append('<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" '
               'orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z"/></marker>'
               '<marker id="ah-on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" '
               'orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z"/></marker></defs>')
    if theme:
        out.append(f'<rect class="bg" width="{W}" height="{H}" rx="24"/>')
    for s in data["stages"]:
        x = X0 + s["col"] * COLW
        out.append(f'<text class="stage" x="{x + 2}" y="{Y0 - 30}" font-size="15" font-weight="700">'
                   f'{html.escape(s[lang])}</text>')
    out.append(f'<text class="stage" x="{X0 + 2}" y="{ENGINE_Y - 12}" font-size="15" font-weight="700">'
               f'{html.escape(t["stage_engine"])}</text>')
    bx, by, _, _ = box(nodes["vimeo-growth-case"])
    out.append(f'<text class="stage" x="{bx + 2}" y="{by - 10}" font-size="15" font-weight="700">'
               f'{html.escape(t["beyond"])}</text>')
    # edges first, so the boxes sit on top
    labels = []
    for i, e in enumerate(data["edges"]):
        d, mid, room = edge_path(e, i, nodes, off)
        on = focus and focus in (e["from"], e["to"])
        cls = "edge" + (" bundle" if e.get("bundle") else "") + (" on" if on else "") + \
            (" dim" if focus and not on else "")
        dash = ' stroke-dasharray="5 5"' if e["status"] != "live" else ""
        marker = "ah-on" if on else "ah"
        what = e["what"][lang]
        lw = len(what) * 6.6 + 16
        if room == "side":  # a short vertical arrow: the label sits beside it
            lx = mid[0] + 8
            lbl = (f'<g class="lbl"><rect x="{lx:.1f}" y="{mid[1] - 10:.1f}" width="{lw:.1f}" height="20" rx="10"/>'
                   f'<text x="{lx + lw / 2:.1f}" y="{mid[1] + 4:.1f}" text-anchor="middle" font-size="13" '
                   f'font-weight="600">{html.escape(what)}</text></g>')
        elif room < lw + 8:  # no room between the boxes: the panel and the cards name it instead
            lbl = ""
        else:
            lbl = (f'<g class="lbl"><rect x="{mid[0] - lw / 2:.1f}" y="{mid[1] - 10:.1f}" width="{lw:.1f}" '
                   f'height="20" rx="10"/><text x="{mid[0]:.1f}" y="{mid[1] + 4:.1f}" text-anchor="middle" '
                   f'font-size="13" font-weight="600">{html.escape(what)}</text></g>')
        out.append(f'<g class="{cls}" data-from="{e["from"]}" data-to="{e["to"]}" data-status="{e["status"]}">'
                   f'<path d="{d}" fill="none" stroke-width="1.6"{dash} marker-end="url(#{marker})"/></g>')
        labels.append((cls, e, lbl))
    for nid, n in nodes.items():
        x, y, w, h = box(n)
        on = focus and nid in near
        cls = f"node l-{look.line_of(nid)}" + (" eng" if n.get("engine") else "") + (" on" if focus == nid else "") + \
            (" dim" if focus and not on else "")
        g = n.get("group", "own")
        name = html.escape(n["short"])
        if n.get("engine"):
            line = html.escape(t["engine_line"].format(n=len(users)))
            body = (f'<rect class="card" x="{x}" y="{y}" width="{w}" height="{h}" rx="8" stroke-width="1.5"/>'
                    f'{stop(x + 22, y + h / 2, "engine")}'
                    f'<text class="t1" x="{x + 40}" y="{y + 34}" font-size="17" font-weight="700">{name}</text>'
                    f'<text class="t2" x="{x + 134}" y="{y + 34}" font-size="15">{line}</text>')
        else:
            body = (f'<rect class="card" x="{x}" y="{y}" width="{w}" height="{h}" rx="8" stroke-width="1.5"'
                    f'{DASH if g == "beyond" else ""}/>'
                    f'{stop(x + 19, y + 22, g)}'
                    f'<text class="t1" x="{x + 34}" y="{y + 27}" font-size="15" font-weight="700">{name}</text>'
                    f'<text class="t2" x="{x + 12}" y="{y + 49}" font-size="13">{html.escape(nid)}</text>')
            if nid in users:
                body += (f'<circle class="dot" cx="{x + w - 14}" cy="{y + h - 13}" r="3.5">'
                         f'<title>excel-twin</title></circle>')
        tab = '' if theme else ' tabindex="0" role="button"'
        out.append(f'<g class="{cls}" data-id="{nid}"{tab} aria-label="{name}: {html.escape(n["question"][lang])}">'
                   f'{body}</g>')
    for cls, e, lbl in labels:  # labels last, above every box
        out.append(f'<g class="{cls}" data-from="{e["from"]}" data-to="{e["to"]}">{lbl}</g>')
    out.append("</svg>")
    return "".join(out)


def links_of(data, nid):
    ins = [e for e in data["edges"] if e["to"] == nid]
    outs = [e for e in data["edges"] if e["from"] == nid]
    return ins, outs


def card(data, nodes, n, lang):
    t = T[lang]
    nid = n["id"]
    ins, outs = links_of(data, nid)
    users = data["engine"]["users"]

    def chips(edges, key):
        if not edges:
            return ""
        return "".join(
            f'<a class="chip{" coming" if e["status"] != "live" else ""}" href="#{e[key]}">'
            f'{html.escape(nodes[e[key]]["short"])}<small>{html.escape(e["what"][lang])}</small></a>'
            for e in edges)

    if n.get("engine"):
        ins_html = f'<span class="none">{t["nothing_in"]}</span>'
        outs_html = "".join(f'<a class="chip" href="#{u}">{html.escape(nodes[u]["short"])}</a>' for u in users)
    else:
        ins_html = chips(ins, "from") or f'<span class="none">{t["nothing_in"]}</span>'
        outs_html = chips(outs, "to") or f'<span class="none">{t["nothing_out"]}</span>'
    stage = next((s[lang] for s in data["stages"] if s["id"] == n.get("stage")), None)
    if n.get("engine"):
        stage = t["stage_engine"]
    elif n.get("group") == "beyond":
        stage = t["beyond"]
    status = data["statuses"][n["status"]["level"]][lang]
    links = [f'<a href="{REPO}/{nid}">{t["repo"]}</a>']
    if n.get("site"):
        links.append(f'<a href="{n["site"]}">{t["live"]}</a>')
    if n.get("case"):
        c = n["case"]
        if lang == "it" and (ROOT / c.replace(".html", "-it.html")).exists():
            c = c.replace(".html", "-it.html")
        links.append(f'<a href="../{c}">{t["case"]}</a>')
    return (f'<article class="card l-{look.line_of(nid)}" id="{nid}" data-id="{nid}">{look.cover(nid)}'
            f'<h3>{html.escape(n["short"])}</h3>'
            f'<p class="tag">{html.escape(stage)}<span class="status" title="{html.escape(n["status"][lang])}">{html.escape(status)}</span></p>'
            f'<p class="q">{html.escape(n["question"][lang])}</p>'
            f'<p class="fig">{html.escape(n["figure"][lang])}</p>'
            f'<div class="two"><div><h4>{t["alone"]}</h4><p>{html.escape(n["alone"][lang])}</p></div>'
            f'<div><h4>{t["together"]}</h4><p>{html.escape(n["together"][lang])}</p></div></div>'
            f'<div class="flows"><div><h4>{t["takes"]}</h4><div class="chips">{ins_html}</div></div>'
            f'<div><h4>{t["gives"]}</h4><div class="chips">{outs_html}</div></div></div>'
            f'<p class="links">{" · ".join(links)}</p></article>')


CSS = look.BASE + """
section{padding:56px 0 0}
h2{font-size:32px;margin:0 0 18px}
.key{flex:none;vertical-align:-3px}.key .hole{fill:var(--paper)}
"""+ STOP_CSS + """
.legend{display:flex;flex-wrap:wrap;gap:8px 22px;margin:0 0 14px;padding:0;list-style:none;color:var(--ink-soft)}
.legend li{display:flex;align-items:center;gap:8px}
.legend .dotk{width:9px;height:9px;border-radius:50%;background:var(--muted)}
svg.map{display:block;width:100%;height:auto}
svg.map .stage{fill:var(--muted)}
svg.map .node rect.card{fill:var(--surface);stroke:var(--line-strong);transition:stroke .15s}
svg.map .hole{fill:var(--surface)}
svg.map .t1{fill:var(--ink)}svg.map .t2,svg.map .dot{fill:var(--muted)}
svg.map .edge path{stroke:var(--muted);transition:opacity .15s}
svg.map #ah path{fill:var(--muted)}svg.map #ah-on path{fill:var(--accent)}
svg.map .bundle{display:none}svg.map .bundle.on{display:inline}svg.map .lbl{display:none}svg.map .lbl rect{fill:var(--paper)}svg.map .lbl text{fill:var(--ink)}
svg.map .node{cursor:pointer;transition:opacity .15s}
svg.map .node:hover rect.card,svg.map .node:focus rect.card,svg.map .node.sel rect.card{stroke:var(--c);stroke-width:4}
svg.map .node:focus{outline:none}svg.map .node:focus-visible rect.card{stroke:var(--accent)}
svg.map.focused .node:not(.near){opacity:.25}svg.map.focused .edge:not(.on){opacity:.1}
svg.map .edge.on path{stroke:var(--accent);stroke-width:2.4}svg.map .edge.on .lbl{display:inline}
.how{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px 28px;margin:18px 0 0;padding:0;list-style:none;font-size:16px;color:var(--muted)}
#panel{margin-top:24px}#panel .hint{color:var(--ink-soft);font-weight:600;margin:0}
#panel .card{max-width:760px}#panel .card>img{display:none}
.mobile{display:none;margin:0;color:var(--ink-soft)}
@media (max-width:760px){.board svg.map,.board .legend,.board .how,#panel{display:none}.mobile{display:block}}
.why{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
.why b{display:block;font-size:21px;margin-bottom:6px}
.why p{margin:0;color:var(--ink-soft)}
@media (max-width:760px){.why{grid-template-columns:1fr;gap:18px}}
.groups{list-style:none;padding:0;margin:24px 0 0;display:grid;gap:10px;color:var(--ink-soft)}
.groups li{display:grid;grid-template-columns:18px 1fr;gap:10px;align-items:start}.groups .key{margin-top:4px}.groups b{color:var(--ink)}
.statuses{margin:0;display:grid;grid-template-columns:max-content 1fr;gap:10px 18px;align-items:baseline}
.statuses dd{margin:0;color:var(--ink-soft)}
@media (max-width:760px){.statuses{grid-template-columns:1fr;gap:4px}.statuses dd{margin-bottom:12px}}
.status{display:inline-block;border:1.5px solid var(--line-strong);border-radius:999px;padding:1px 10px;font-size:15px;font-weight:600;line-height:1.5;color:var(--ink)}
.stage-h{font-size:24px;margin:36px 0 16px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:40px 28px}
.card{scroll-margin-top:20px}
.card>img{display:block;width:100%;height:auto;border-radius:6px;margin-bottom:14px}
.card:target>img{outline:5px solid var(--c);outline-offset:4px}
.card h3{font-size:23px;position:relative;padding-left:30px}
.card h3::before{content:"";position:absolute;left:0;top:2px;width:21px;height:21px;border-radius:50%;border:5px solid var(--c)}
.card .tag{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:8px 0 0;color:var(--muted);font-size:16px}
.card .q{margin:12px 0 4px;font-weight:600;font-size:18px;line-height:1.35}
.card .fig{margin:0 0 14px;color:var(--ink-soft)}
.card h4{margin:0 0 4px;font-size:16px}
.card .two,.card .flows{display:grid;gap:12px;margin-bottom:14px}
.card .two p{margin:0;font-size:16px;color:var(--ink-soft)}
#panel .card .two,#panel .card .flows{grid-template-columns:1fr 1fr;gap:24px}
.chips{display:flex;flex-wrap:wrap;gap:4px 14px}
.chip{font-weight:600;font-size:16px}.chip small{font-weight:400;color:var(--muted);font-size:15px;margin-left:5px}
.none{font-size:16px;color:var(--muted)}
.card .links{margin:4px 0 0;font-weight:600}
@media (max-width:400px){.cards{grid-template-columns:1fr}}
@media print{#panel{display:none}}
"""

JS = """
const data = JSON.parse(document.getElementById('portfolio').textContent);
const svg = document.querySelector('svg.map');
const panel = document.getElementById('panel');
const users = new Set(data.engine.users);
function neighbours(id){
  const s = new Set([id]);
  data.edges.forEach(e => { if (e.from === id || e.to === id) { s.add(e.from); s.add(e.to); } });
  if (id === data.engine.id) users.forEach(u => s.add(u));
  return s;
}
function show(id, pin){
  svg.classList.toggle('focused', !!id);
  const near = id ? neighbours(id) : new Set();
  svg.querySelectorAll('.node').forEach(n => { n.classList.toggle('near', near.has(n.dataset.id));
    n.classList.toggle('sel', n.dataset.id === id); });
  svg.querySelectorAll('.edge').forEach(g => { const on = !!id && (g.dataset.from === id || g.dataset.to === id);
    g.classList.toggle('on', on); const path = g.querySelector('path');
    if (path) path.setAttribute('marker-end', on ? 'url(#ah-on)' : 'url(#ah)'); });
  if (pin !== undefined) {
    const src = id && document.getElementById(id);
    panel.innerHTML = src ? src.outerHTML.replace(/ id="[^"]+"/, '') : panel.dataset.hint;
  }
}
let pinned = null;
svg.querySelectorAll('.node').forEach(n => {
  n.addEventListener('mouseenter', () => show(n.dataset.id));
  n.addEventListener('mouseleave', () => show(pinned));
  n.addEventListener('focus', () => show(n.dataset.id));
  n.addEventListener('blur', () => show(pinned));
  const pick = () => { pinned = pinned === n.dataset.id ? null : n.dataset.id; show(pinned, true);
    history.replaceState(null, '', pinned ? '#map-' + pinned : location.pathname); };
  n.addEventListener('click', pick);
  n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
});
panel.dataset.hint = panel.innerHTML;
const start = location.hash.startsWith('#map-') ? location.hash.slice(5) : null;
if (start && document.getElementById(start)) { pinned = start; show(start, true); }
"""


def page(data, nodes, lang):
    t = T[lang]
    live = [e for e in data["edges"] if e["status"] == "live"]
    org_users = {e["to"] for e in data["edges"] if e["from"] == "hr-people-analytics" and e["status"] == "live"
                 and e["what"]["en"] == "employee file"}
    facts = [len(nodes), len(live), len(data["engine"]["users"]), 1]
    fact_labels = list(t["facts"])
    fact_labels[3] = f'{fact_labels[3]} {len(org_users) + 1} {t["facts_tail"]}'
    facts_html = "".join(f"<li><b>{v}</b><span>{html.escape(lbl)}</span></li>" for v, lbl in zip(facts, fact_labels))
    g = data["groups"]
    legend = "".join(f'<li>{key(k)}{html.escape(t["legend"][k])}</li>' for k in ("org", "europe", "own"))
    if len(live) < len(data["edges"]):
        legend += f'<li>{html.escape(t["legend"]["coming"])}</li>'
    legend += '<li><i class="dotk"></i>excel-twin</li>'
    how = "".join(f"<li>{html.escape(x)}</li>" for x in t["how_items"])
    why = "".join(f"<div><b>{html.escape(a)}</b><p>{html.escape(b)}</p></div>" for a, b in t["why_items"])
    groups_note = "".join(f'<li>{key(k)}<span><b>{html.escape(v[lang])}.</b> {html.escape(v["note"][lang])}</span></li>' for k, v in g.items())
    used = {n["status"]["level"] for n in nodes.values()}
    statuses = "".join(f'<dt><span class="status">{html.escape(v[lang])}</span></dt><dd>{html.escape(v["means"][lang])}</dd>'
                       for k, v in data["statuses"].items() if k in used)
    lists = []
    order = [(s[lang], [n for n in nodes.values() if n.get("stage") == s["id"]]) for s in data["stages"]]
    order.append((t["stage_engine"], [n for n in nodes.values() if n.get("engine")]))
    order.append((t["beyond"], [n for n in nodes.values() if n.get("group") == "beyond"]))
    for title, ns in order:
        ns = sorted(ns, key=lambda n: n.get("row", 0))
        lists.append(f'<h3 class="stage-h">{html.escape(title)}</h3><div class="cards">'
                     + "".join(card(data, nodes, n, lang) for n in ns) + "</div>")
    slim = {"edges": [{"from": e["from"], "to": e["to"]} for e in data["edges"]], "engine": data["engine"]}
    other = "it.html" if lang == "en" else "./"
    canon = f"{SITE}/map/" + ("" if lang == "en" else "it.html")
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(t["title"])}</title>
<meta name="description" content="{html.escape(t["desc"])}">
<link rel="canonical" href="{canon}">
<link rel="alternate" hreflang="en" href="{SITE}/map/"><link rel="alternate" hreflang="it" href="{SITE}/map/it.html">
<meta property="og:title" content="{html.escape(t["title"])}">
<meta property="og:description" content="{html.escape(t["desc"])}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canon}">
{look.og()}
<meta name="twitter:card" content="summary_large_image">
{look.ICON}
<style>{CSS}</style>
</head>
<body>
<header class="band"><div class="wrap">
<div class="top"><nav><a href="../">{t["home"]}</a><a href="../cases/">{t["cases"]}</a>
<a href="../cases/one-organisation{"" if lang == "en" else "-it"}.html">{t["story"]}</a></nav>
<a href="{other}" hreflang="{"it" if lang == "en" else "en"}">{t["lang"]}</a></div>
<h1>{html.escape(t["h1"])}</h1>
<p class="lede">{html.escape(t["lede"])}</p>
<ul class="facts">{facts_html}</ul>
</div></header>
<main class="wrap">
<section aria-label="{html.escape(t["title"].split(" · ")[0])}">
<div class="board">
<ul class="legend">{legend}</ul>
{svg(data, nodes, lang)}
<ul class="how">{how}</ul>
<p class="mobile">{html.escape(t["mobile"])}</p>
</div>
<div id="panel" aria-live="polite"><p class="hint">{html.escape(t["panel_hint"])}</p></div>
</section>
<section>
<h2>{html.escape(t["why"])}</h2>
<div class="why">{why}</div>
<ul class="groups">{groups_note}</ul>
</section>
<section>
<h2>{html.escape(t["list"])}</h2>
<dl class="statuses">{statuses}</dl>
{"".join(lists)}
</section>
<footer>{html.escape(t["foot"].format(d=data["as_of"][lang]))}
<a href="https://github.com/D0M3N1C0X/d0m3n1c0x.github.io/blob/main/map/portfolio.json">portfolio.json</a>
{html.escape(t["foot2"])}</footer>
</main>
<script type="application/json" id="portfolio">{json.dumps(slim, ensure_ascii=False)}</script>
<script>{JS}</script>
</body>
</html>
"""


def readme_block(data, nodes, nid):
    t = T["en"]
    n = nodes[nid]
    ins, outs = links_of(data, nid)
    if nid in data["engine"]["users"]:
        ins = ins + [{"from": data["engine"]["id"], "what": {"en": "the check that every Excel figure matches Python"},
                      "status": "live"}]

    def fmt(edges, key):
        return " · ".join(f'[{e[key]}]({REPO}/{e[key]}) ({e["what"]["en"]}{", coming" if e["status"] != "live" else ""})'
                          for e in edges)

    if n.get("engine"):
        takes = t["nothing_in"]
        gives = " · ".join(f"[{u}]({REPO}/{u})" for u in data["engine"]["users"])
    else:
        takes = fmt(ins, "from") or t["nothing_in"]
        gives = fmt(outs, "to") or t["nothing_out"]
    if n.get("engine"):
        outs = [{"to": u} for u in data["engine"]["users"]]
    alt = t["alt"].format(name=nid, ins=", ".join(e["from"] for e in ins) or "nothing, it is a starting point",
                          outs=", ".join(e["to"] for e in outs) or "nothing, it is where the chain ends")
    img = f"{SITE}/map/img/{nid}"
    return f"""{START} · generated from d0m3n1c0x.github.io/map/portfolio.json by tools/map.py; edit there, not here -->
## {t["readme_h"]}

<a href="{SITE}/map/#map-{nid}"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="{img}-dark.svg">
  <img alt="{html.escape(alt)}" src="{img}-light.svg" width="100%">
</picture></a>

**{t["alone"]}:** {n["alone"]["en"]}
**{t["together"]}:** {n["together"]["en"]}

| | |
|---|---|
| **{t["takes"]}** | {takes} |
| **{t["gives"]}** | {gives} |

[{t["readme_see"]} →]({SITE}/map/) · {t["readme_check"]}
{END}"""


def status_block(data, nodes, nid):
    """How far the project has been tested, in one line above the README's first section."""
    s = nodes[nid]["status"]
    return (f"{STATUS_START} · generated from d0m3n1c0x.github.io/map/portfolio.json by tools/map.py; edit there, not here -->\n"
            f"> **Status: {data['statuses'][s['level']]['en']}.** {s['en']} Last checked: {s['checked']['en']}.\n"
            f"{STATUS_END}")


def apply_status(readme: Path, block: str) -> str:
    text = readme.read_text(encoding="utf-8")
    if STATUS_START in text:
        new = re.sub(re.escape(STATUS_START) + r".*?" + re.escape(STATUS_END), lambda _: block, text, flags=re.S)
    else:
        first = re.search(r"^## ", text, flags=re.M)
        if not first:
            return "no section to put it above"
        new = text[:first.start()] + block + "\n\n" + text[first.start():]
    if new == text:
        return "unchanged"
    readme.write_text(new, encoding="utf-8")
    return "written"


def apply_block(readme: Path, block: str) -> str:
    """Put the block in place of the old one, or of the hand-written 'More from the same portfolio' list."""
    text = readme.read_text(encoding="utf-8")
    if START in text:
        new = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _: block, text, flags=re.S)
        if new == text:
            return "unchanged"
        readme.write_text(new, encoding="utf-8")
        return "updated"
    more = re.search(r"\n\*\*More from the same portfolio\*\*\n\n(?:- .*\n)+", text)
    if more:
        text = text[:more.start()] + "\n" + text[more.end():]
        text = re.sub(r"\n{3,}", "\n\n", text)
    about = re.search(r"\n## About\n", text)
    rule = text.rfind("\n---\n")
    if about:
        at = about.start()
    elif rule != -1 and len(text) - rule < 400:  # a closing rule with a one-line footer: the block goes above it
        at = rule
    else:
        at = len(text.rstrip("\n"))
    text = text[:at].rstrip("\n") + "\n\n" + block + "\n" + ("\n" + text[at:].lstrip("\n") if text[at:].strip() else "")
    readme.write_text(text, encoding="utf-8")
    return "replaced list" if more else "added"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", type=Path, help="folder holding clones of the repositories, named as on GitHub")
    args = ap.parse_args()
    data, nodes = load()
    (MAP / "img").mkdir(parents=True, exist_ok=True)
    (MAP / "readme").mkdir(parents=True, exist_ok=True)
    (MAP / "index.html").write_text(page(data, nodes, "en"), encoding="utf-8")
    (MAP / "it.html").write_text(page(data, nodes, "it"), encoding="utf-8")
    for theme in THEMES:
        (MAP / "img" / f"map-{theme}.svg").write_text(svg(data, nodes, "en", theme=theme), encoding="utf-8")
        for nid in nodes:
            (MAP / "img" / f"{nid}-{theme}.svg").write_text(svg(data, nodes, "en", focus=nid, theme=theme),
                                                            encoding="utf-8")
    for nid in nodes:
        (MAP / "readme" / f"{nid}.md").write_text(readme_block(data, nodes, nid) + "\n", encoding="utf-8")
    print(f"map: {len(nodes)} projects, {len(data['edges'])} edges, {2 * len(nodes) + 2} images")
    if args.apply:
        for nid in nodes:
            readme = args.apply.expanduser() / nid / "README.md"
            if not readme.exists():
                print(f"  {nid}: no clone at {readme.parent}")
                continue
            print(f"  {nid}: {apply_block(readme, readme_block(data, nodes, nid))}, "
                  f"status {apply_status(readme, status_block(data, nodes, nid))}")


if __name__ == "__main__":
    main()
