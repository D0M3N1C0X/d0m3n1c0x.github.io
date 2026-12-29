"""
The files every browser tool shares live here once: design/ (look, languages, reading files and cells, Word, Excel, the
locked working file) and shelf/ (the staff list). Each tool carries its own copy, so its page works alone and offline.

    python3 tools/shelf.py --apply ~/code           # copy the files into the local clones
    python3 tools/shelf.py                          # check the copies on GitHub's default branches, as CI does
    python3 tools/shelf.py --local ~/code           # check local clones instead

A copy changed by hand would read the same payroll differently from the tool beside it, and a list locked by one version
might not open in another: any difference is an error. --apply also writes tests/shared.sha256, and each
repository's own CI checks its copies against it (cd web && sha256sum --check ../tests/shared.sha256), so a change by
hand is stopped there first.
"""
import argparse
import hashlib
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_check import Reader  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SEAL = "tests/shared.sha256"
READING = ("i18n.js", "strumenti.css", "table.js", "values.js", "xlsx.js")
DESIGN = (*READING, "docx.js", "workfile.js")
SHELF = ("peek.js", "shelf.js", "strip.js", "shelf.css")
# The survey reads anonymous answers: it gets the file that cannot open the staff list, and nothing else.
COPIES = {
    "workforce-cost-model": (DESIGN, SHELF),
    "strategic-workforce-plan": (DESIGN, SHELF),
    "pay-transparency-readiness-kit": (DESIGN, SHELF),
    "equal-value-pay-ranges": (READING, SHELF),
    "job-architecture-and-levelling": (DESIGN, SHELF),
    "recruiting-funnel-analytics": (DESIGN, SHELF),
    "hr-people-analytics": (DESIGN, SHELF),
    "engagement-survey-analytics": (DESIGN, ("peek.js",)),
    "retention-uplift": (READING, ()),
    "controlli-cedolini": (READING, ()),
    "ai-act-hr-readiness-kit": (DESIGN, ()),
    "vimeo-growth-case": (DESIGN, ()),
}


def files(repo):
    design, shelf = COPIES[repo]
    return [f"design/{n}" for n in design] + [f"shelf/{n}" for n in shelf]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def seal(repo):
    return "".join(f"{digest((ROOT / f).read_bytes())}  {f}\n" for f in files(repo))


def apply(folder):
    for repo in COPIES:
        web = folder.expanduser() / repo / "web"
        for f in files(repo):
            (web / f).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / f, web / f)
        (web.parent / SEAL).write_text(seal(repo), encoding="utf-8")


def problems(reader):
    for repo in COPIES:
        wanted = files(repo)
        for f in wanted:
            data = reader.read_bytes(repo, f"web/{f}")
            if data is None:
                yield f"{repo}: web/{f} is missing"
            elif digest(data) != digest((ROOT / f).read_bytes()):
                yield f"{repo}: web/{f} differs from {f}"
        if reader.read_bytes(repo, SEAL) != seal(repo).encode():
            yield f"{repo}: {SEAL} is not up to date"
        for f in (f"shelf/{n}" for n in SHELF):
            if f not in wanted and reader.read_bytes(repo, f"web/{f}") is not None:
                yield f"{repo}: web/{f} must not be there"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", type=Path, metavar="FOLDER")
    ap.add_argument("--local", type=Path, metavar="FOLDER")
    args = ap.parse_args()
    if args.apply:
        apply(args.apply)
        return 0
    found = list(problems(Reader(args.local)))
    for f in found:
        print(f"FAIL  {f}")
    if not found:
        print(f"ok    {sum(len(files(r)) for r in COPIES)} copies in {len(COPIES)} repositories are the same")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
