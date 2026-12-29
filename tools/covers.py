"""
The covers of the repositories and the link previews, all drawn from one metro network (brand/metro).

For each repository, in the clone next to this one:
  site-assets/cover.svg   the animated cover at the top of the README; still for whoever asks for less motion
  site-assets/og.png      the same drawing, still, 1280 x 640, for link previews and GitHub's social preview
For this repository: the map inside index.html, the covers on its cards (media/covers/), site-assets/map.svg for the
profile, and the link previews of the site's own pages.

    python3 tools/metro_data.py                     # first, the numbers (brand/metro/data.json)
    .venv/bin/python tools/covers.py                # every repository and the site
    .venv/bin/python tools/covers.py excel-twin     # one repository
    .venv/bin/python tools/covers.py site           # only this one

Needs node for the drawings and Playwright's Chromium for the still images.
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parent.parent
HOME = SITE.parent
NIGHT = "#141A46"
# Link previews of the site, with the size each page declares.
PREVIEWS = {"site-assets/og.png": (1280, 640), "media/og.png": (1200, 630), "media/og-cases.png": (1280, 640)}


def still(browser, svg, out, size=(1280, 640)):
    width, height = size
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.goto(svg.as_uri())
    # Shown whole and centred: the map is taller than a link preview, the covers fit it exactly.
    page.evaluate(
        """async ([w, h, night]) => {
          const s = document.documentElement;
          s.setAttribute("width", w); s.setAttribute("height", h); s.style.background = night;
          await document.fonts.ready;
        }""", [width, height, NIGHT])
    page.wait_for_timeout(200)
    out.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=out)
    page.close()


def main(names):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", str(SITE / "brand" / "metro" / "metro.mjs"), tmp], check=True)
        drawn = {p.stem: p for p in sorted(Path(tmp).glob("*.svg"))}
        site_map, inline_map = drawn.pop("map"), drawn.pop("map-inline")
        unknown = set(names) - set(drawn) - {"site"}
        if unknown:
            raise SystemExit(f"not on the map: {', '.join(sorted(unknown))}")
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
            for repo, svg in drawn.items():
                if names and repo not in names:
                    continue
                if not (HOME / repo).is_dir():
                    print(f"{repo}: no clone next to this one, skipped")
                    continue
                assets = HOME / repo / "site-assets"
                assets.mkdir(exist_ok=True)
                (assets / "cover.svg").write_text(svg.read_text(encoding="utf-8"), encoding="utf-8")
                still(browser, svg, assets / "og.png")
                print(f"{repo}: cover.svg, og.png")
            if not names or "site" in names:
                (SITE / "site-assets" / "map.svg").write_text(site_map.read_text(encoding="utf-8"), encoding="utf-8")
                for path, size in PREVIEWS.items():
                    still(browser, site_map, SITE / path, size)
                for repo, svg in drawn.items():
                    still(browser, svg, SITE / "media" / "covers" / f"{repo}.png", (800, 400))
                home = SITE / "index.html"
                page = home.read_text(encoding="utf-8")
                before, rest = page.split("<!-- metro-map:start -->")
                after = rest.split("<!-- metro-map:end -->")[1]
                home.write_text(f"{before}<!-- metro-map:start -->\n{inline_map.read_text(encoding='utf-8')}"
                                f"<!-- metro-map:end -->{after}", encoding="utf-8")
                print(f"site: the map in index.html, media/covers/, site-assets/map.svg, {', '.join(PREVIEWS)}")
            browser.close()


if __name__ == "__main__":
    main(sys.argv[1:])
