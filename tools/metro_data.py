"""
The numbers drawn on the covers and the map, read from the repositories themselves.

Writes brand/metro/data.json from the clones next to this one, then checks that the figures quoted in
brand/metro/network.json still say what the data says. Needs node, only to read Florence's streets.

    python3 tools/metro_data.py            # rebuild data.json, then check the text
    python3 tools/metro_data.py --check    # change nothing; fail if data.json or the text is out of date
"""
import collections
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
HOME = SITE.parent
METRO = SITE / "brand" / "metro"

SURVIVAL = """
import json, sys
sys.path.insert(0, "src")
import analysis_survival as a
from statsx import kaplan_meier, survival_at
inside = [e for e in a.load_employees()
          if a.months(e["hire_dt"], e["exit_dt"] or a.SNAPSHOT) > max(0.0, a.months(e["hire_dt"], a.WINDOW_START))]
km = kaplan_meier(a.subjects_of(inside))
print(json.dumps([[t / 2, round(survival_at(km, t / 2) * 100, 1)] for t in range(73)]))
"""

FLORENCE = """
const at = (f) => import(process.cwd() + "/src/dati/" + f);
const c = await at("cerchia.js"), o = await at("osm.js"), s = await at("strade-1216.js");
const round = (points) => points.map((p) => [Math.round(p[0]), Math.round(p[1])]);
const streets = Object.values(s.strade1216(o.STRADE)).map((x) => round(x.punti || x.pts || x));
console.log(JSON.stringify({ muro: round(c.MURO), pal: round(c.PALIZZATA), fiume: round(o.FIUME),
  vie: streets.filter((v) => v.some((p) => c.dentroTracciato(p[0], p[1]))) }));
"""


def rows(path):
    with open(HOME / path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def run(repo, *command, source):
    done = subprocess.run(command, input=source, cwd=HOME / repo, capture_output=True, text=True, check=False)
    if done.returncode:
        raise SystemExit(f"{repo}: {done.stderr.strip()}")
    return json.loads(done.stdout)


def build():
    payslips = rows("controlli-cedolini/data/cedolini.csv")
    last = max(r["mese"] for r in payslips)
    found = rows("controlli-cedolini/report/anomalie.csv")  # one of them is on the client's tax form, not a payslip
    flags = collections.Counter(r["matricola"] for r in found)
    ranges = [r for r in rows("equal-value-pay-ranges/tableau/structure.csv") if r["country"] == "IT"]
    people = [r for r in rows("equal-value-pay-ranges/tableau/positions.csv") if r["country"] == "IT"]
    roles = json.loads((HOME / "job-architecture-and-levelling/web/data.json").read_text(encoding="utf-8"))["roles"]
    funnel = rows("recruiting-funnel-analytics/reports/funnel_stages.csv")
    return {
        "payCategories": [[r["country"], round(float(r["gap_hourly"]) * 100, 4), r["status"].startswith("J")]
                          for r in rows("pay-transparency-readiness-kit/tableau/categories.csv")],
        "payGaps": [[r["geo"], float(r["official"] or r["gap"]), float(r["within"])]
                    for r in rows("where-pay-transparency-bites/outputs/decomposition_sector_2022.csv")
                    if len(r["geo"]) == 2],
        "survival": run("hr-people-analytics", sys.executable, "-B", "-", source=SURVIVAL),
        "payslipErrors": [flags.get(r["matricola"], 0) for r in payslips if r["mese"] == last],
        "errorsFound": len(found),
        "rolesByGrade": dict(sorted(collections.Counter(str(r["grade"]) for r in roles).items())),
        "payRanges": [[float(r[k]) for k in ("min", "mid", "max")] for r in ranges],
        "payPositions": [["ABCDEFG".index(r["grade"]), round(float(r["salary"])), r["status"]] for r in people],
        "persuadable": "".join("1" if r["segment"] == "persuadable" else "0"
                               for r in rows("retention-uplift/data/truth.csv")),
        "workforcePlan": [[round(float(r[k])) for k in ("demand", "supply", "hires")]
                          for r in rows("strategic-workforce-plan/reports/plan_by_year.csv")],
        "funnel": [int(r["reached"]) for r in funnel[1:]] + [int(funnel[-1]["went_on"])],
        "florence": run("firenze-1216-citta", "node", "--input-type=module", "-", source=FLORENCE),
    }


def quoted(data):
    """What the covers say in words, computed again from the data."""
    survival = dict((m, v) for m, v in data["survival"])
    gaps, categories = data["payGaps"], data["payCategories"]
    seg, plan = data["persuadable"], data["workforcePlan"]
    return {
        "pay-transparency-readiness-kit": [f"{sum(c[2] for c in categories)} of {len(categories)}"],
        "where-pay-transparency-bites": [f"{sum(w > o for _, o, w in gaps)} of {len(gaps)}"],
        "hr-people-analytics": [f"{survival[12]:.0f} of 100", f"{survival[36]:.0f} after three"],
        "retention-uplift": [f"{seg.count('1')} of {len(seg):,}"],
        "job-architecture-and-levelling": [f"{sum(data['rolesByGrade'].values())} roles",
                                           f"{len(data['rolesByGrade'])} grades"],
        "controlli-cedolini": [f"{data['errorsFound']} planted errors in {len(data['payslipErrors'])}"],
        "strategic-workforce-plan": [f"{plan[-1][1]:,}"],
        "recruiting-funnel-analytics": [f"{data['funnel'][0]:,}", f"{data['funnel'][-1]:,}"],
    }


def main():
    check = "--check" in sys.argv[1:]
    data, target, problems = build(), METRO / "data.json", []
    new = "{\n" + ",\n".join(f'"{k}": {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}'
                             for k, v in data.items()) + "\n}\n"
    if check and target.read_text(encoding="utf-8") != new:
        problems.append("data.json is out of date: run python3 tools/metro_data.py")
    elif not check:
        target.write_text(new, encoding="utf-8")
    stations = json.loads((METRO / "network.json").read_text(encoding="utf-8"))["stations"]
    for repo, figures in quoted(data).items():
        text = " ".join(stations[repo]["text"])
        problems += [f"{repo}: the data says “{f}”, the cover says “{text}”" for f in figures if f not in text]
    page = (SITE / "index.html").read_text(encoding="utf-8")
    for repo in stations:  # the label on the home page is the one at the top of the project's README
        said = re.search(r"\*\*Status: ([^*]+?)\.\*\*", (HOME / repo / "README.md").read_text(encoding="utf-8"))
        card = page.split(f'<article class="stop" id="{repo}">', 1)[-1].split("</article>", 1)[0]
        if said and f'<p class="status">{said[1]}</p>' not in card:
            problems.append(f"{repo}: its README says “{said[1]}”, the home page does not")
    print("\n".join(problems) or "covers and data agree")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
