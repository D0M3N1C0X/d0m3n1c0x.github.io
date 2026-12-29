"""python3 -m unittest tools/test_figures.py: the figures check must notice what it is there to notice."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import figures  # noqa: E402

CLAIM = {"what": "Checks", "repo": "kit", "source": {"repo": "kit", "path": "README.md", "find": r"on ([\d,]+) checks"},
         "said": [r"(\S+) checks"]}


class Figures(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "kit").mkdir()
        self.write("README.md", "Reconciled on 1,704 checks. The gap is 17.6%.")

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, name, text):
        (self.root / "kit" / name).write_text(text, encoding="utf-8")

    def claims(self, text, **more):
        return figures.check_claims([{**CLAIM, **more}], [("page", "kit", text)], self.root)[0]

    def lost(self, text, ignore=()):
        return figures.check_presence([("page", "kit", text)], {}, self.root, ignore)[0]

    def test_numbers_in_both_languages_and_in_words(self):
        self.assertEqual(figures.values("1,704") & figures.values("1.704"), {1704.0, 1.704})
        self.assertEqual(figures.values("€192,9"), {192.9})
        self.assertEqual(figures.values("Twenty-three"), {23.0})
        self.assertEqual(figures.values("payroll"), set())

    def test_a_claim_that_agrees(self):
        self.assertEqual(self.claims("It has 1,704 checks"), [])

    def test_a_stale_claim(self):
        self.assertEqual(self.claims("It has 1,650 checks")[0][2:], ("says 1,650", "now 1,704, in kit/README.md"))

    def test_over_a_round_number(self):
        self.assertEqual(self.claims("It has 1,700 checks", floor=True), [])
        self.assertEqual(len(self.claims("It has 1,800 checks", floor=True)), 1)

    def test_silence_is_not_a_pass(self):
        self.assertEqual(self.claims("Nothing here")[0][2], "is not quoted anywhere")
        self.write("README.md", "The sentence was rewritten.")
        self.assertEqual(self.claims("It has 1,704 checks")[0][2], "cannot be checked")
        self.assertEqual(figures.check_presence([("page", "gone", "17.6%")], {}, self.root, [])[0][0][2], "cannot be checked")

    def test_a_figure_the_project_dropped(self):
        self.assertEqual(self.lost("A gap of 17,6% in 2026"), [])
        self.assertEqual(len(self.lost("A gap of 18.1%")), 1)
        self.assertEqual(self.lost("A gap of 18.1%", [{"repo": "kit", "text": "gap of 18", "why": ""}]), [])

    def test_history_does_not_vouch_for_a_figure(self):
        self.write("CHANGELOG.md", "The gap was 18.1%.")
        self.write("README.md", "<!-- portfolio-map:start -->18.1%<!-- portfolio-map:end -->")
        self.assertEqual(len(self.lost("A gap of 18.1%")), 1)

    def test_the_real_page_is_read(self):
        root = figures.SITE.parent
        if not (root / figures.PROFILE).is_dir():
            self.skipTest("no clone of the profile next to this one")
        texts = figures.quoted(figures.SITE, root)
        repos = {repo for where, repo, _ in texts if where == "index.html" and repo}
        self.assertGreaterEqual(len(repos), 18)
        self.assertGreaterEqual(len({repo for where, repo, _ in texts if where == "profile README" and repo}), 18)


if __name__ == "__main__":
    unittest.main()
