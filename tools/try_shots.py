"""
Takes the pictures of try/: each tool, run on its own example, in light and dark.

    python3 tools/try_shots.py ~/code        # the portfolio's clones side by side under ~/code

Every tool is assembled from its clone the way its Pages workflow assembles it (web/ plus the sample files), served
on localhost and opened with Playwright; nothing is fetched from the published sites. Needs playwright and Pillow;
CHROMIUM=/path/to/chrome for a browser Playwright did not install. Run it when a tool changes its look, then commit
the images with try/tools.json.
"""
import functools
import http.server
import io
import json
import os
import shutil
import sys
import tempfile
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
TOOLS = json.loads((ROOT / "try" / "tools.json").read_text(encoding="utf-8"))
OUT = ROOT / "try" / "img"
W, H = 1200, 750


def assemble(code: Path, tool: dict, into: Path) -> Path:
    repo = code / tool["repo"]
    shutil.copytree(repo / tool["shot"]["from"], into, dirs_exist_ok=True)
    for src, dst in tool["shot"].get("copy", {}).items():
        shutil.copy(repo / src, into / dst)
    return into


def serve(directory: Path) -> tuple[http.server.ThreadingHTTPServer, int]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=str(directory))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def main(code: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
        for tool in TOOLS["tools"]:
            with tempfile.TemporaryDirectory() as tmp:
                srv, port = serve(assemble(code, tool, Path(tmp)))
                for scheme in ("light", "dark"):
                    page = browser.new_page(viewport={"width": W, "height": H}, color_scheme=scheme)
                    page.route("**/*", lambda r: r.abort() if "127.0.0.1" not in r.request.url else r.continue_())
                    page.goto(f"http://127.0.0.1:{port}/{tool['shot'].get('page', 'index.html')}")
                    page.wait_for_load_state("networkidle")
                    for selector in tool["shot"].get("click", []):
                        page.wait_for_selector(selector, state="visible", timeout=30000)
                        page.click(selector)
                    page.wait_for_selector(tool["shot"]["wait"], state="visible", timeout=30000)
                    page.wait_for_timeout(700)
                    page.evaluate("s => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY - 16); }",
                                  tool["shot"]["top"])
                    page.wait_for_timeout(300)
                    png = page.screenshot()
                    Image.open(io.BytesIO(png)).convert("RGB").save(OUT / f"{tool['id']}-{scheme}.webp", "WEBP", quality=78, method=6)
                    page.close()
                srv.shutdown()
            print(f"{tool['id']}: light and dark")
        browser.close()


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent)
