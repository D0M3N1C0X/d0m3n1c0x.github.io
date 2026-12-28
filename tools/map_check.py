"""
Prove the map against the code: every arrow on map/index.html must be visible in the repository that receives it.

    python3 tools/map_check.py                  # reads each repository's default branch from GitHub
    python3 tools/map_check.py --local ~/code   # reads local clones instead (folder names as on GitHub)

For each live edge, the consumer's file named in portfolio.json must contain the quoted text (a pinned commit, a
checksum constant, a source comment). For each repository the engine serves, excel-twin must appear in its
requirements, pyproject or workflows. Each README's "Part of one system" block and status line must match what
tools/map.py would write today. Every copy of Velatura's register (portfolio.json "company") must have the checksum the register's
manifest records. An edge marked "coming" whose evidence has appeared is reported, so it can be switched to live.
A file that cannot be read is a failure, never a pass: an empty answer is not a proof.
"""
import argparse
import hashlib
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import map as portfolio_map  # noqa: E402

RAW = "https://raw.githubusercontent.com/D0M3N1C0X/{repo}/HEAD/{path}"
ENGINE_FILES = ["requirements.txt", "requirements-dev.txt", "pyproject.toml", ".github/workflows/ci.yml"]


def fetch(url, tries=4):
    """The bytes at url, or None when there is no such file. A busy server is asked again; it still fails if it stays busy."""
    for n in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code not in (429, 500, 502, 503, 504) or n == tries - 1:
                raise
        except (urllib.error.URLError, TimeoutError):
            if n == tries - 1:
                raise
        time.sleep(2 ** (n + 1))


class Reader:
    def __init__(self, local):
        self.local = local.expanduser() if local else None
        self.cache = {}

    def read(self, repo, path):
        key = (repo, path)
        if key not in self.cache:
            self.cache[key] = self._read(repo, path)
        return self.cache[key]

    def read_bytes(self, repo, path):
        """The file exactly as committed, for checksums: no decoding, no newline translation."""
        if self.local:
            f = self.local / repo / path
            return f.read_bytes() if f.exists() else None
        return fetch(RAW.format(repo=repo, path=path))

    def _read(self, repo, path):
        if self.local:
            f = self.local / repo / path
            return f.read_text(encoding="utf-8") if f.exists() else None
        data = fetch(RAW.format(repo=repo, path=path))
        return None if data is None else data.decode("utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--local", type=Path)
    ap.add_argument("--skip-readmes", action="store_true", help="only edges and engine, not the README blocks")
    args = ap.parse_args()
    data, nodes = portfolio_map.load()
    rd = Reader(args.local)
    failures, notes = [], []

    for e in data["edges"]:
        ev = e["evidence"]
        text = rd.read(ev["repo"], ev["path"])
        found = text is not None and ev["contains"] in text
        label = f'{e["from"]} → {e["to"]} ({e["what"]["en"]})'
        if e["status"] == "live":
            if text is None:
                failures.append(f"{label}: {ev['repo']}/{ev['path']} could not be read")
            elif not found:
                failures.append(f"{label}: {ev['repo']}/{ev['path']} no longer contains {ev['contains']!r}")
            else:
                print(f"ok    {label}")
        else:
            print(f"{'ready' if found else 'later'} {label} (coming)")
            if found:
                notes.append(f"{label}: evidence is on main now; set its status to live")

    for u in data["engine"]["users"]:
        hit = [p for p in ENGINE_FILES if "excel-twin" in (rd.read(u, p) or "")]
        if hit:
            print(f"ok    excel-twin in {u} ({hit[0]})")
        else:
            failures.append(f"excel-twin: not found in {u} ({', '.join(ENGINE_FILES)})")

    company = data.get("company")
    if company:
        reg = company["register"]
        manifest = rd.read(reg["repo"], reg["manifest"])
        if manifest is None:
            failures.append(f"{company['name']}: {reg['repo']}/{reg['manifest']} could not be read")
        else:
            files = json.loads(manifest)["files"]
            for c in company["copies"]:
                raw = rd.read_bytes(c["repo"], c["path"])
                label = f"{company['name']}: {c['repo']}/{c['path']} = {reg['repo']}/{c['of']}"
                if raw is None:
                    failures.append(f"{label}: could not be read")
                elif hashlib.sha256(raw).hexdigest() != files.get(c["of"]):
                    failures.append(f"{label}: checksum differs from the register's manifest")
                else:
                    print(f"ok    {label}")

    if not args.skip_readmes:
        for nid in nodes:
            text = rd.read(nid, "README.md")
            want = portfolio_map.readme_block(data, nodes, nid)
            if text is None:
                failures.append(f"{nid}: README.md could not be read")
            elif portfolio_map.START not in text:
                notes.append(f"{nid}: README has no 'Part of one system' block yet")
            elif want not in text:
                failures.append(f"{nid}: README block is out of date; run tools/map.py --apply and commit it there")
            else:
                print(f"ok    README block in {nid}")
            if text is None:
                continue
            if portfolio_map.STATUS_START not in text:
                notes.append(f"{nid}: README has no status line yet")
            elif portfolio_map.status_block(data, nodes, nid) not in text:
                failures.append(f"{nid}: README status line is out of date; run tools/map.py --apply and commit it there")
            else:
                print(f"ok    status line in {nid}")

    for n in notes:
        print(f"note  {n}")
    for f in failures:
        print(f"FAIL  {f}")
    print(f"\n{len(failures)} failure(s), {len(notes)} note(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
