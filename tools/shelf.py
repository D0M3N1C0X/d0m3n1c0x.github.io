"""
The shared staff list (shelf/) is one set of files, copied unchanged into every HR tool so each page works on its own.

    python3 tools/shelf.py --apply ~/code           # copy the files into the local clones
    python3 tools/shelf.py                          # check the copies on GitHub's default branches, as CI does
    python3 tools/shelf.py --local ~/code           # check local clones instead

A tool that keeps a list with one version of the lock and another that opens it with a different one would fail in front
of the user, so a copy that differs is an error. A tool that has no copy yet is reported, not failed.
"""
import argparse
import hashlib
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_check import Reader  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ALL = ("peek.js", "shelf.js", "strip.js", "shelf.css")
# The survey reads anonymous answers: it gets the file that cannot open the list, and nothing else.
COPIES = {
    "workforce-cost-model": ALL,
    "strategic-workforce-plan": ALL,
    "pay-transparency-readiness-kit": ALL,
    "equal-value-pay-ranges": ALL,
    "job-architecture-and-levelling": ALL,
    "recruiting-funnel-analytics": ALL,
    "hr-people-analytics": ALL,
    "engagement-survey-analytics": ("peek.js",),
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", type=Path, metavar="FOLDER")
    ap.add_argument("--local", type=Path, metavar="FOLDER")
    args = ap.parse_args()
    if args.apply:
        for repo, names in COPIES.items():
            target = args.apply.expanduser() / repo / "web" / "shelf"
            target.mkdir(exist_ok=True)
            for name in names:
                shutil.copyfile(ROOT / "shelf" / name, target / name)
        return 0
    reader, failures = Reader(args.local), []
    for repo, names in COPIES.items():
        found = {name: reader.read_bytes(repo, f"web/shelf/{name}") for name in ALL}
        if not any(found.values()):
            print(f"later {repo}: no copy yet")
            continue
        for name, data in found.items():
            if name not in names:
                if data is not None:
                    failures.append(f"{repo}: web/shelf/{name} must not be there")
            elif data is None:
                failures.append(f"{repo}: web/shelf/{name} is missing")
            elif digest(data) != digest((ROOT / "shelf" / name).read_bytes()):
                failures.append(f"{repo}: web/shelf/{name} differs from shelf/{name}")
            else:
                print(f"ok    {repo}/web/shelf/{name}")
    for f in failures:
        print(f"FAIL  {f}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
