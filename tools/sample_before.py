"""Writes staff/sample_staff_before.csv: the sample company (synthetic, staff/sample_staff.csv) one month earlier.

The staff page compares the two. Everyone hired by 31 May 2026 and not yet gone is there; June's raises, moves and
promotions are undone for a few people, and four oddities are planted, for the page to find: two people who vanish
without a leaving date, one pay cut and one very large raise.

    python3 tools/sample_before.py            CI runs it and checks that the file does not change
"""
import csv
import random
from pathlib import Path

STAFF = Path(__file__).resolve().parent.parent / "staff"
DAY, SEED = "2026-05-31", 20260531


def main():
    rng = random.Random(SEED)
    with open(STAFF / "sample_staff.csv", newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    departments = sorted({r["department"] for r in rows})
    out = []
    for r in rows:
        if r["hire_date"] > DAY:
            continue
        gone_before = bool(r["exit_date"]) and r["exit_date"] <= DAY
        r = {**r, "exit_date": r["exit_date"] if gone_before else ""}      # in May nobody knew who would leave in June
        chance = rng.random()
        if not gone_before:
            if chance < 0.04:
                r["base_salary"] = str(round(int(r["base_salary"]) / rng.choice([1.02, 1.03, 1.04, 1.06]) / 50) * 50)
            elif chance < 0.046:
                r["department"] = rng.choice([d for d in departments if d != r["department"]])
            elif chance < 0.05:
                r["fte"] = "0.8" if r["fte"] == "1.0" else "1.0"
        out.append(r)
    here = [r for r in out if not r["exit_date"] and r["fte"] == "1.0"]
    cut, jump = rng.sample(here, 2)
    cut["base_salary"] = str(int(cut["base_salary"]) + 2400)
    jump["base_salary"] = str(round(int(jump["base_salary"]) * 0.6 / 50) * 50)
    for k, like in enumerate(rng.sample(here, 2)):
        out.append({**like, "employee_id": f"E0900{k + 1}"})
    with open(STAFF / "sample_staff_before.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(out)


if __name__ == "__main__":
    main()
