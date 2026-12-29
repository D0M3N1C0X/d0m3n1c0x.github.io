"""
The figures quoted on this site and on my GitHub profile, compared with the repositories they come from.

Every number here was copied by hand from a project. When the project changes, the copy goes stale without anything
breaking, so this reads both sides and says which copies no longer match. Two checks:

  claims      tools/figures.json lists the figures people read first: the file and the sentence each one comes from,
              and how it is worded here. The two values must agree ("over 1,000" must still be true).
  still there every other number in a text about a project (a card, a case, a map entry, a line of the profile) must
              still be found in that project's own documents. This catches a number that a project has dropped or
              replaced; it cannot prove that the number is used in the same sense.

A source that cannot be read, or a claim that is no longer quoted anywhere, is reported as well: an empty answer is
not a pass.

    python3 tools/figures.py                   # sibling clones, the profile among them (folder D0M3N1C0X)
    python3 tools/figures.py --root ~/code     # clones somewhere else
    python3 tools/figures.py --report out.md   # also write the findings as Markdown, for the weekly issue
    python3 tools/figures.py --repositories    # the clones it needs
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
CONFIG = SITE / "tools" / "figures.json"
PROFILE = "D0M3N1C0X"
GITHUB = re.compile(r"github\.com/D0M3N1C0X/([\w.-]+)")
WORDS = {w: n for n, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen "
    "eighteen nineteen twenty".split())}
WORDS |= {f"twenty-{w}": 20 + WORDS[w] for w in "one two three four five six seven eight nine".split()}
WORDS |= {w: n for n, w in enumerate(
    "zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici "
    "diciassette diciotto diciannove venti ventuno ventidue ventitré ventiquattro".split())}

NUMBER = re.compile(r"(?<![\w.,/#-])[€$]?\d+(?:[.,]\d+)*(?![.,]?\d)(?:[%×]|[Mk]\b)?(?![\w/])", re.A)
# History is allowed to keep old figures, so it cannot vouch for a current one.
NOT_A_SOURCE = re.compile(r"(^|/)(CHANGELOG|CONTRIBUTING|SECURITY|CODE_OF_CONDUCT|CLAUDE)\.md$|^\.|node_modules/", re.I)
GENERATED = re.compile(r"<!-- portfolio-(\w+):start.*?<!-- portfolio-\1:end -->", re.S)  # written from this site


def values(text):
    """What a written number can mean: 1,704 and 1.704 are both 1704, or 1.704 in the other language."""
    text = text.strip("€$%×Mk ").lower()
    if text in WORDS:
        return {float(WORDS[text])}
    if re.fullmatch(r"\d+", text):
        return {float(text)}
    out = set()
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", text):
        out.add(float(re.sub(r"[.,]", "", text)))
    if re.fullmatch(r"\d+[.,]\d+", text):
        out.add(float(text.replace(",", ".")))
    if re.fullmatch(r"\d{1,3}(,\d{3})+\.\d+", text):
        out.add(float(text.replace(",", "")))
    if re.fullmatch(r"\d{1,3}(\.\d{3})+,\d+", text):
        out.add(float(text.replace(".", "").replace(",", ".")))
    return out


def worth_checking(match, text):
    """Leaves out years, dates and small whole numbers, which are found in any text."""
    found = match.group()
    if re.search(r"[€$%×Mk]", found) or re.search(r"\d[.,]\d", found):
        return True
    number = int(found)
    return number >= 100 and not 1900 <= number <= 2100


def plain(markup):
    markup = re.sub(r"<(style|script)\b.*?</\1>", " ", markup, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", markup))).strip()


def strings(node):
    if isinstance(node, str):
        yield node
    elif isinstance(node, dict):
        for value in node.values():
            yield from strings(value)
    elif isinstance(node, list):
        for value in node:
            yield from strings(value)


def quoted(site, root):
    """Every text that quotes a project: (where it is, the repository it is about or None, the text)."""
    out = []
    page = (site / "index.html").read_text(encoding="utf-8").split("<!-- metro-map:end -->")[-1]
    blocks = re.compile(r'<article class="(?:stop|project)[^>]*>.*?</article>|<li class="[^>]*>\s*<a class="cover".*?</li>', re.S)
    for block in blocks.findall(page):
        name = GITHUB.search(block)
        out.append(("index.html", name and name[1], plain(block)))
    out.append(("index.html", None, plain(blocks.sub(" ", page))))

    profile = (root / PROFILE / "README.md").read_text(encoding="utf-8")
    kept = []
    for part in re.split(r"\n(?=- |\n|\| )", profile):
        names = set(GITHUB.findall(part)) - {PROFILE}
        text = plain(re.sub(r"\]\([^)]*\)", "]", part))
        if len(names) == 1:
            out.append(("profile README", names.pop(), text))
        else:
            kept.append(text)
    out.append(("profile README", None, " ".join(kept)))

    for node in json.loads((site / "map/portfolio.json").read_text(encoding="utf-8"))["nodes"]:
        out.append(("map/portfolio.json", node["id"],
                    " · ".join(strings([node[k] for k in ("status", "figure", "alone", "together")]))))
    for repo, stop in json.loads((site / "brand/metro/network.json").read_text(encoding="utf-8"))["stations"].items():
        out.append(("brand/metro/network.json", repo, f"{' '.join(stop['text'])} · {stop['result']}"))
    for case in sorted((site / "cases").glob("*.html")):
        body = case.read_text(encoding="utf-8").split("<body", 1)[-1]
        names = [n for n in GITHUB.findall(body) if n != PROFILE and not n.endswith(".github.io")]
        if case.stem == "index" or not names:
            continue
        repo = None if case.stem.startswith("one-organisation") else max(set(names), key=names.count)
        out.append((f"cases/{case.name}", repo, plain("<body" + body)))
    return out


def documents(folder):
    """A project's own words: its Markdown, without its history and without the blocks this site writes into it."""
    text = []
    for path in sorted(folder.rglob("*.md")):
        if not NOT_A_SOURCE.search(path.relative_to(folder).as_posix()):
            text.append(GENERATED.sub(" ", path.read_text(encoding="utf-8")))
    return "\n".join(text)


def source_value(root, source):
    """The number a source states today, or the reason it cannot be read."""
    if "sum" in source:
        total = 0
        for part in source["sum"]:
            value, why = source_value(root, part)
            if why:
                return None, why
            total += value
        return total, None
    path = root / source["repo"] / source["path"]
    if not path.exists():
        return None, f"{source['repo']}/{source['path']} does not exist"
    text = GENERATED.sub(" ", path.read_text(encoding="utf-8"))
    found = {max(values(v), default=None) for v in re.findall(source["find"], text)}
    if len(found) != 1 or None in found:
        return None, f"{source['repo']}/{source['path']}: “{source['find']}” gives {len(found)} answers, not one"
    return found.pop(), None


def origin(source):
    return "the sum of " + ", ".join(p["repo"] for p in source["sum"]) if "sum" in source else f"{source['repo']}/{source['path']}"


def written(number):
    return f"{number:,.0f}" if number == int(number) else f"{number:,}"


def check_claims(claims, texts, root):
    """Returns the problems found and, for each text, the stretches a claim has already covered."""
    problems, covered, agreed = [], {}, 0
    for claim in claims:
        now, why = source_value(root, claim["source"])
        if why:
            problems.append((claim["what"], "tools/figures.json", "cannot be checked", why))
            continue
        seen = False
        for n, (where, repo, text) in enumerate(texts):
            if claim.get("repo", repo) != repo:
                continue
            for pattern in claim["said"]:
                for match in re.finditer(pattern, text, re.I):
                    said = values(match[1])
                    if not said:  # an ordinary word where a number could be
                        continue
                    seen = True
                    covered.setdefault(n, []).append(match.span(1))
                    if claim.get("floor"):
                        fine = max(said) <= now
                    else:
                        fine = now in said
                    if fine:
                        agreed += 1
                    else:
                        problems.append((claim["what"], where, f"says {match[1]}", f"now {written(now)}, in {origin(claim['source'])}"))
        if not seen:
            problems.append((claim["what"], "tools/figures.json", "is not quoted anywhere", "remove the claim or correct its wording"))
    return problems, covered, agreed


def check_presence(texts, covered, root, ignore):
    problems, seen, cache = [], 0, {}
    for n, (where, repo, text) in enumerate(texts):
        if not repo:
            continue
        if repo not in cache:
            folder = root / repo
            cache[repo] = {v for m in NUMBER.finditer(documents(folder)) for v in values(m.group())} if folder.is_dir() else None
        if cache[repo] is None:
            problems.append((repo, where, "cannot be checked", f"no clone of {repo}"))
            continue
        for match in NUMBER.finditer(text):
            if not worth_checking(match, text) or any(a <= match.start() < b or a < match.end() <= b for a, b in covered.get(n, [])):
                continue
            context = text[max(0, match.start() - 45):match.end() + 45].strip()
            if any(i["repo"] == repo and re.search(i["text"], context) for i in ignore):
                continue
            seen += 1
            if not values(match.group()) & cache[repo]:
                problems.append((repo, where, f"says {match.group()}", f"no longer in the project's documents: “…{context}…”"))
    return problems, seen


def report(problems):
    if not problems:
        return "Every figure quoted on the site and on the profile matches its repository.\n"
    lines = ["These figures on the site or on the profile no longer match the repositories they come from.", "",
             "| Figure | Where it is quoted | What it says | What the repository says |", "|---|---|---|---|"]
    lines += ["| " + " | ".join(str(c).replace("|", "\\|") for c in row) + " |" for row in problems]
    lines += ["", "Correct the text here, or `tools/figures.json` if only the wording has changed, then run "
              "`python3 tools/figures.py`. Pages under `cases/` are built from `tools/cases.py`."]
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=SITE.parent)
    ap.add_argument("--report", type=Path)
    ap.add_argument("--repositories", action="store_true")
    args = ap.parse_args()
    if args.repositories:
        print("\n".join([PROFILE, *json.loads((SITE / "brand/metro/network.json").read_text(encoding="utf-8"))["stations"]]))
        return 0
    root = args.root.expanduser()
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    texts = quoted(SITE, root)
    stale, covered, agreed = check_claims(config["claims"], texts, root)
    lost, seen = check_presence(texts, covered, root, config["ignore"])
    problems = stale + lost
    for what, where, said, now in problems:
        print(f"STALE  {what} · {where} · {said} · {now}")
    print(f"{len(config['claims'])} claims, quoted {agreed} times correctly; {seen} other figures looked up; {len(problems)} to correct")
    if args.report:
        args.report.write_text(report(problems), encoding="utf-8")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
