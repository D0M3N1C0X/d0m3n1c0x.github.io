"""
Covers and social cards for the portfolio's repositories, in one visual family (brand/cover.html).

For each repository: site-assets/cover-light.png and cover-dark.png at 2x for the README (GitHub picks one with
<picture> and prefers-color-scheme), and site-assets/og.png at 1280 x 640 for link previews and GitHub's social
preview. Rendered with the Chrome already installed, so the system font is SF Pro on a Mac.

    .venv/bin/python tools/covers.py                          # every repository
    .venv/bin/python tools/covers.py pay-transparency-readiness-kit
    .venv/bin/python tools/covers.py cases                    # the case-study index card, in media/
"""
import json
import sys
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import sync_playwright

HOME = Path.home()
TEMPLATE = Path(__file__).resolve().parent.parent / "brand" / "cover.html"

SPECS = {
    "pay-transparency-readiness-kit": {
        "eyebrow": "EU Pay Transparency Directive · Articles 4 to 12",
        "title": "Ready for the EU Pay Transparency Directive?",
        "sub": "A four-country employer, run end to end: the seven reporting items, the 5% screen checked against a "
               "known ground truth, a full year of pay with leavers and joiners, and the official figures it will be "
               "read against.",
        "stats": [["12 of 28", "categories to justify or remedy, none clear of the 5% line"],
                  ["8 of 12", "still flagged on a full year of pay, leavers and joiners in"],
                  ["3.4×", "Milan's gap against Italy's national figure, yet inside its sectors"]],
        "chips": ["Python", "Excel model", "Browser tool", "Eurostat data"],
    },
    "ai-act-hr-readiness-kit": {
        "eyebrow": "EU AI Act · Regulation (EU) 2024/1689 and 2026/1744",
        "title": "Which of HR's AI systems are high-risk, and what do they owe?",
        "sub": "Every AI system an HR function in four countries uses, classified under the AI Act and tested against "
               "the Commission's own examples, with the in-house model's provider file and who supervises in each "
               "country.",
        "stats": [["8 of 21", "Commission cases the kit's first questions got wrong; now all 21 agree"],
                  ["3 of 21", "provider duties the in-house attrition model already meets"],
                  ["0.1 pts", "what a merit pay review does to a 17.6% gap; an equity fund cuts it to 15.5%"]],
        "chips": ["Python", "Excel register", "Browser tool", "Commission guidelines"],
    },
    "controlli-cedolini": {
        "eyebrow": "Payroll operations · four Italian CCNLs",
        "title": "Catch payroll errors before the client does",
        "sub": "Twenty-three checks on Italian payslips before they go out, each client on its own collective agreement, "
               "then a whole year and nine misconfigured payroll engines: what the checks catch, and what they cannot.",
        "stats": [["69 of 69", "planted errors found, with no false alarms"],
                  ["1,100", "random alterations of a correct payslip: every one above a cent found"],
                  ["6 of 6", "rule errors flagged from their first month, across a whole year"]],
        "chips": ["Python", "Excel and Google Sheets", "Browser tool", "Sourced rules"],
    },
    "strategic-workforce-plan": {
        "eyebrow": "Workforce planning · four countries, three years",
        "title": "Who stays, who to hire, what it costs",
        "sub": "A three-year workforce plan for the portfolio's 3,443-person employer: supply tested on its own history, "
               "demand from the cost model's plan, pension ages and labour markets from official sources, skills from ESCO.",
        "stats": [["2,418", "of today's 3,443 still here in June 2029, before any hiring"],
                  ["1,879", "hires in three years to meet the plan; 61 of them are the cost of uncertainty"],
                  ["4.7 months", "assumed to fill a customer service post in Munich, scaled from Eurostat vacancy rates"]],
        "chips": ["Python", "Excel model", "Scenario tool", "Official sources"],
    },
    "recruiting-funnel-analytics": {
        "eyebrow": "Recruiting analytics · one year of the ATS",
        "title": "Where candidates are lost, and is selection fair?",
        "sub": "The portfolio's employer, read from its applicant tracking system: the funnel stage by stage, adverse "
               "impact at every stage the employer decides, and which channels bring people who stay, at what cost.",
        "stats": [["0.52", "the 50+ impact ratio at the CV screen: the one gap, where it was planted"],
                  ["0 of 10", "other comparisons flagged; gender and career breaks show no gap"],
                  ["€13,917", "per agency hire who stayed, against €4,061 from the careers site"]],
        "chips": ["Python", "Excel model", "Browser tool", "AI Act monitoring"],
    },
    "workforce-cost-model": {
        "eyebrow": "People budget · HR and finance",
        "title": "What will next year's people cost be?",
        "sub": "A four-country employer's people budget, built as HR and finance would build it: what an employee really "
               "costs, why last year overran, next year under your own scenarios, and how far the forecast can be trusted.",
        "stats": [["€192.9M", "FY2027 in the base case; 90% range €184.4M to €207.0M, a floor on the uncertainty"],
                  ["4.4%", "off nine months ahead, run through FY2026; the budget 6.4%, last month carried forward 4.9%"],
                  ["€9.9M", "FY2026 over budget, explained by headcount"]],
        "chips": ["Python", "Excel model", "Scenario simulator", "CFO memo"],
    },
    "equal-value-pay-ranges": {
        "eyebrow": "Reward · EU Pay Transparency Directive",
        "title": "Pay ranges that pay the job, not the family",
        "sub": "From family bands to one range per grade and country, priced on Eurostat market data, with every employee "
               "placed against it and the range to publish for every role.",
        "stats": [["74%", "gap between midpoints inside one grade of equal value"], ["€3.02M", "a year to bring 824 people to the new minimum"],
                  ["144", "role and country ranges, ready to advertise"]],
        "chips": ["Python", "Excel model", "Eurostat data", "Pay range finder"],
    },
    "vimeo-growth-case": {
        "eyebrow": "Business analysis · from SEC filings",
        "title": "Where Vimeo's next dollar comes from",
        "sub": "An outside-in analysis from Vimeo's 10-K and 10-Q filings: what drives revenue, three growth bets, a business "
               "case for the best one and the experiment that would decide it.",
        "stats": [["120×", "what an Enterprise account pays against a Self-Serve one"], ["0.68%", "upgrades a year for the bet to break even"],
                  ["$2.2M", "net present value if the test finds the 1% the plan assumes"]],
        "chips": ["Python", "Excel model", "Interactive model", "A/B test design"],
    },
    "where-pay-transparency-bites": {
        "eyebrow": "Research · Eurostat, 27 Member States",
        "title": "The published pay gap understates what employers will find",
        "sub": "Split across 17 sectors, the 2022 gender pay gap is wider inside sectors than in the headline in 22 of "
               "27 Member States, most of all where the headline looks small. In R and Quarto.",
        "stats": [["14.6%", "EU gap inside the same sector, against 12.2% published"], ["3.8% → 14.4%", "Italy: published, then inside sectors"],
                  ["22 of 27", "Member States where the headline flatters"]],
        "chips": ["R", "Quarto", "Eurostat", "Working paper"],
    },
    "retention-uplift": {
        "eyebrow": "People analytics · uplift modelling, randomised pilot",
        "title": "Whom will a stay plan actually keep?",
        "sub": "A randomised pilot simulated on a 3,443-person organisation, every model checked against a truth only a "
               "simulation holds: which rule picks the people the plan changes, and how much one pilot overstates.",
        "stats": [["115 of 3,443", "people the plan changes: they leave without it and stay with it"],
                  ["€1.2M", "lost a year by offering the plan to everyone"],
                  ["52 of 200", "confirmatory waves that confirm the pilot's pick"]],
        "chips": ["Python, no dependencies", "Causal inference", "Browser tool", "AI Act model card"],
    },
    "job-architecture-and-levelling": {
        "eyebrow": "Reward · job evaluation, EU Pay Transparency Directive",
        "title": "Which roles are work of equal value?",
        "sub": "36 roles levelled on the EU guidelines' own plan and level descriptions, grouped into grades of equal "
               "value, with bias tests, a one-level robustness test and a live Excel model.",
        "stats": [["36 → 7", "roles into grades of equal value"],
                  ["22 of 36", "roles a one-level disagreement can move: the committee's agenda"],
                  ["24 of 36", "roles change grade with equal weights: agree them first"]],
        "chips": ["Python", "Excel model", "Browser tool", "EU guidelines"],
    },
    "hr-people-analytics": {
        "eyebrow": "People analytics · attrition, survival, pay equity",
        "title": "Why people leave, and whether a model may say who",
        "sub": "An attrition model tested on quarters it never saw, its fairness audit and AI Act model card, survival "
               "on tenure, the pay gap, and a tool for your own HRIS export.",
        "stats": [["0.75", "AUC on quarters the model never saw"],
                  ["77 of 100", "hires still here after a year, counted with delayed entry"],
                  ["121", "figures reconciled between Python and Excel"]],
        "chips": ["Python, no dependencies", "Model validation", "Browser tool", "AI Act model card"],
    },
    "engagement-survey-analytics": {
        "eyebrow": "People analytics · engagement survey, turnover, action plans",
        "title": "What the survey says, and whether acting on it worked",
        "sub": "Velatura's 3,483 people, team by team in its org chart: a confidential survey set against "
               "resignations, an action plan checked against a comparison group, and a tool for your own export.",
        "stats": [["15.2%", "resigned in a year in the lowest-scoring quarter of teams; 6.8% in the highest"],
                  ["+6.8", "points from the action plan against its comparison group (truth +8.3)"],
                  ["286", "figures reconciled between Python and Excel"]],
        "chips": ["Python, no dependencies", "Survey statistics", "Browser tool", "Two-wave evaluation"],
    },
    "job-search-agent": {
        "eyebrow": "Automation · a job search scored by rules, and measured",
        "title": "A job search that runs as a pipeline",
        "sub": "Postings from 307 company boards and two job feeds, scored with rules you can read, and the rules checked "
               "against 160 synthetic postings labelled by hand: the held-out figures quoted, the misses listed. One-line install.",
        "stats": [["21 of 30", "held-out postings scored as a person labelled them"],
                  ["0 of 12", "postings worth applying to thrown away"],
                  ["590", "offline tests, zero dependencies"]],
        "chips": ["Python, no dependencies", "Benchmark", "Dashboard", "One-line install"],
    },
    "pompei-stratificata": {
        "eyebrow": "Public history · Pompeii and Herculaneum, AD 79 to today",
        "title": "Pompeii never vanished: it became unreadable",
        "sub": "Two cities buried by the same night, in a model you walk through: eight phases from the eve of the eruption "
               "to today's excavation, the two stratigraphic columns side by side, and a dossier with a source for every statement.",
        "stats": [["8", "phases, from AD 79 to today's excavation"], ["5 m vs 20 m", "of deposit: Pompeii against Herculaneum"],
                  ["6", "languages, and it works offline"]],
        "chips": ["three.js", "Sourced dossier", "Six languages", "Installable app"],
    },
    "firenze-1216-citta": {
        "eyebrow": "Media education · Florence, Easter morning 1216",
        "title": "Walk the city of the Buondelmonte murder",
        "sub": "Florence inside its 1172–75 walls, house by house, on two days: the broken promise of 10 February and Easter "
               "morning. The explorable setting of a serious game for schools, still in development.",
        "stats": [["1216", "Easter morning, the day of the murder"], ["2", "days to walk through, at any hour"],
                  ["1172–75", "circle of walls, gates and suburbs, rebuilt"]],
        "chips": ["three.js", "Vite", "Game scenes", "Prototype"],
    },
    "spinwall": {
        "eyebrow": "Web app · iPhone, iPad and Mac",
        "title": "Your albums, on a Cover Flow wall",
        "sub": "Flip through the albums you have listened to, turn a cover over for its songs, and keep your own notes. "
               "Everything stays on the device: no account, no server.",
        "stats": [["0", "accounts or servers"], ["3", "devices from one web app"], ["2", "free catalogues: iTunes and Wikipedia"]],
        "chips": ["JavaScript", "IndexedDB", "Installable", "SwiftUI next"],
    },
    "d0m3n1c0x.github.io": {
        "eyebrow": "Portfolio · HR advisory, people analytics, reward",
        "title": "Domenico Perroni",
        "sub": "I build the analysis an HR function runs on: payroll checks, pay transparency reporting, workforce costs and "
               "business cases. Every figure computed twice or traced to its source.",
        "stats": [["11,020", "figures reconciled between Python and Excel"], ["16", "projects to open live, nothing to install"],
                  ["5", "languages: Italian, English, Spanish, French, Polish"]],
        "chips": ["Payroll", "Pay transparency", "Workforce planning", "Business analysis"],
    },
    "excel-twin": {
        "eyebrow": "Open-source Python library",
        "title": "Prove the spreadsheet matches the model",
        "sub": "excel-twin checks that a workbook's live formulas reproduce a Python model, recalculates it with LibreOffice "
               "in CI and keeps .xlsx files byte-stable.",
        "stats": [["11", "analysis repositories reconcile through it"], ["11,020", "figures checked between Python and Excel"],
                  ["34.25", "ROUND(34.245, 2) the way Excel computes it"]],
        "chips": ["Python 3.12+", "openpyxl", "LibreOffice", "Typed"],
    },
}


# The portfolio's case-study index: a social card only, written into this repository's media folder.
CASES_CARD = {
    "eyebrow": "Case studies · Domenico Perroni",
    "title": "Twelve client questions, one page each",
    "sub": "The question, what was done, what it found and what real data would change. Every page is also a PDF "
           "to attach to an application.",
    "stats": [["12", "case studies, each also a PDF"], ["11,020", "values reconciled between Excel and Python"]],
    "chips": ["Pay transparency", "AI Act", "Payroll", "Automation"],
}


def render_cases_card(browser) -> None:
    url = f"{TEMPLATE.as_uri()}?spec={quote(json.dumps({**CASES_CARD, 'repo': 'd0m3n1c0x.github.io'}))}&theme=dark"
    page = browser.new_page(viewport={"width": 1280, "height": 640})
    page.goto(url)
    page.evaluate("document.getElementById('repo').textContent = 'd0m3n1c0x.github.io/cases'")
    page.wait_for_timeout(300)
    page.screenshot(path=Path(__file__).resolve().parent.parent / "media" / "og-cases.png")
    page.close()
    print("cases: media/og-cases.png")


def render(repo: str, spec: dict, browser) -> None:
    out = HOME / repo / "site-assets"
    out.mkdir(exist_ok=True)
    url = f"{TEMPLATE.as_uri()}?spec={quote(json.dumps({**spec, 'repo': repo}))}"
    for theme, scale, name in (("light", 2, "cover-light.png"), ("dark", 2, "cover-dark.png"), ("dark", 1, "og.png")):
        page = browser.new_page(viewport={"width": 1280, "height": 640}, device_scale_factor=scale)
        page.goto(f"{url}&theme={theme}")
        page.wait_for_timeout(300)
        page.screenshot(path=out / name)
        page.close()
    print(f"{repo}: cover-light.png, cover-dark.png, og.png")


def main() -> None:
    names = sys.argv[1:] or [*SPECS, "cases"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        for name in names:
            if name == "cases":
                render_cases_card(browser)
            else:
                render(name, SPECS[name], browser)
        browser.close()


if __name__ == "__main__":
    main()
