"""
Checks that the drawings kept in this repository are the ones brand/metro makes today. Needs node, nothing else.

    python3 tools/metro_check.py                   # fail if the map or a card is missing or out of date
    python3 tools/metro_check.py --repositories    # list the repositories on the map
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent


def main():
    stations = json.loads((SITE / "brand/metro/network.json").read_text(encoding="utf-8"))["stations"]
    if "--repositories" in sys.argv[1:]:
        print("\n".join(stations))
        return 0
    page = (SITE / "index.html").read_text(encoding="utf-8")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", str(SITE / "brand/metro/metro.mjs"), tmp], check=True, stdout=subprocess.DEVNULL)
        drawn = {name: (Path(tmp) / f"{name}.svg").read_text(encoding="utf-8") for name in ("map", "map-inline")}
    problems = []
    if (SITE / "site-assets/map.svg").read_text(encoding="utf-8") != drawn["map"]:
        problems.append("site-assets/map.svg is out of date")
    if drawn["map-inline"] not in page:
        problems.append("the map in index.html is out of date")
    for repo in stations:
        if f'id="{repo}"' not in page:
            problems.append(f"index.html has no card for {repo}, and the map links to it")
        if not (SITE / f"media/covers/{repo}.png").exists():
            problems.append(f"media/covers/{repo}.png is missing")
    portfolio = json.loads((SITE / "map/portfolio.json").read_text(encoding="utf-8"))
    for node in portfolio["nodes"]:
        label = portfolio["statuses"][node["status"]["level"]]["en"]
        card = page.split(f'<article class="stop" id="{node["id"]}">', 1)[-1].split("</article>", 1)[0]
        if f'<p class="status">{label}</p>' not in card:
            problems.append(f"index.html: the label of {node['id']} is not “{label}”, as in map/portfolio.json")
    print("\n".join([*problems, "run .venv/bin/python tools/covers.py site for a drawing; labels and cards are edited by hand"] if problems else ["the map and the labels are up to date"]))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
