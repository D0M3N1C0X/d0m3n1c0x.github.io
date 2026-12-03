"""
One organisation, the questions an HR year asks: the page that ties the portfolio together.

    python3 tools/story.py          # cases/one-organisation.html and cases/one-organisation-it.html

Six repositories analyse the same synthetic organisation, 4,000 people in Milan, Kraków, Munich and Barcelona, and
pin its employee file by checksum; the engagement survey runs on an organisation of its own. The page follows the
questions in the order an HR year meets them and says, for each, which repository answers it and with what figure.
Every figure is copied from that repository's README or report as published on AS_OF; the survey's figures are
labelled as its own organisation's, so nothing is joined that does not join.
"""
import html
from pathlib import Path

from cases import CSS, REPO, SITE

AS_OF = {"en": "3 December 2026", "it": "3 dicembre 2026"}
OUT = Path(__file__).resolve().parent.parent / "cases"

STEPS = {
    "en": [
        ("Who leaves, and why?", "hr-people-analytics",
         "Voluntary turnover is 13.6%, Customer Service the highest at 16.8%. Pay below band is the strongest "
         "warning sign: 3.53 times the odds of resigning. Engagement in the bottom quartile adds 1.77 times.",
         f"{SITE}/hr-people-analytics/"),
        ("Can we see it coming, and may a model say who?", "hr-people-analytics · ai-act-hr-readiness-kit",
         "Tested on quarters it never saw, the attrition model keeps an AUC of 0.75; most people it flags stay, so "
         "it may guide conversations and nothing else. Under the AI Act it is a high-risk system the employer "
         "provides, and it already meets 3 of the 21 provider duties.",
         f"{REPO}/ai-act-hr-readiness-kit"),
        ("Did the retention programme work?", "hr-people-analytics",
         "On a panel with the answer planted, comparing enrolled teams with the others after the programme points "
         "the wrong way on average (+11%); the difference in differences finds the planted cut (−25%). The lesson: "
         "plan the comparison before the start.",
         f"{REPO}/hr-people-analytics#4-did-the-retention-programme-work"),
        ("What do people say, and does acting on it work?", "engagement-survey-analytics",
         "Run on an organisation of its own, so its figures do not join the others: teams in the lowest-scoring "
         "quarter lost 16.8% of their people in a year, the highest 7.3%. A one-page briefing per team says where it "
         "stands only when the data can carry it.",
         f"{REPO}/engagement-survey-analytics#the-manager-briefing-pack"),
        ("Is pay fair, and what must we report?", "pay-transparency-readiness-kit",
         "The hourly gender pay gap is 17.6%; 12 of 28 categories must be justified or remedied. Italy and Spain "
         "have transposed the Directive; the filing pack prepares each employer's report on its own law's measure.",
         f"{REPO}/pay-transparency-readiness-kit"),
        ("What will people cost next year?", "workforce-cost-model",
         "€192.9M in the base case for FY2027, with a fair 90% range of €184.4M to €207.0M; FY2026 ran €9.9M over "
         "budget, explained by headcount.",
         f"{SITE}/workforce-cost-model/"),
        ("Who stays, and who do we hire?", "strategic-workforce-plan",
         "2,418 of today's 3,443 people are still here in June 2029 before any hiring; meeting the plan takes 1,879 "
         "hires in three years, and a customer service post in Munich takes 4.7 months to fill.",
         f"{SITE}/strategic-workforce-plan/"),
        ("Where are candidates lost, and is selection fair?", "recruiting-funnel-analytics",
         "The year's 859 hires, read from the applicant tracking system: the interview is the narrowest step (15.9% "
         "go on), and the one gap in selection is at the CV screen, where candidates aged 50+ pass at 0.52 times the "
         "rate of those under 30. The workforce plan's 681 FY2027 hires mean attracting about 26,510 applicants.",
         f"{SITE}/recruiting-funnel-analytics/"),
    ],
    "it": [
        ("Chi se ne va, e perché?", "hr-people-analytics",
         "Il turnover volontario è del 13,6%, il più alto in Customer Service con il 16,8%. Una retribuzione sotto la "
         "fascia è il segnale più forte: 3,53 volte le probabilità di dimettersi. Un engagement nel quartile più "
         "basso aggiunge 1,77 volte.",
         f"{SITE}/hr-people-analytics/"),
        ("Possiamo prevederlo, e può un modello dire chi?", "hr-people-analytics · ai-act-hr-readiness-kit",
         "Su trimestri mai visti il modello di attrition mantiene un AUC di 0,75; la maggior parte delle persone che "
         "segnala resta, quindi può orientare le conversazioni e nient'altro. Per l'AI Act è un sistema ad alto "
         "rischio di cui il datore di lavoro è fornitore, e soddisfa già 3 dei 21 obblighi del fornitore.",
         f"{REPO}/ai-act-hr-readiness-kit"),
        ("Il programma di retention ha funzionato?", "hr-people-analytics",
         "Su un panel con la risposta nota, confrontare dopo il programma i team iscritti con gli altri sbaglia "
         "segno in media (+11%); la differenza nelle differenze ritrova il calo inserito (−25%). La lezione: "
         "pianificare il confronto prima di partire.",
         f"{REPO}/hr-people-analytics#4-did-the-retention-programme-work"),
        ("Che cosa dicono le persone, e agire funziona?", "engagement-survey-analytics",
         "Gira su un'organizzazione propria, quindi le sue cifre non si sommano alle altre: i team nel quarto con i "
         "punteggi più bassi hanno perso il 16,8% delle persone in un anno, quelli più alti il 7,3%. Una pagina per "
         "team dice dove si trova solo quando i dati lo reggono.",
         f"{REPO}/engagement-survey-analytics#the-manager-briefing-pack"),
        ("La retribuzione è equa, e che cosa dobbiamo comunicare?", "pay-transparency-readiness-kit",
         "Il divario retributivo orario è del 17,6%; 12 categorie su 28 vanno giustificate o corrette. Italia e "
         "Spagna hanno recepito la direttiva; il pacchetto prepara la relazione di ogni datore di lavoro sulla misura "
         "della propria legge.",
         f"{REPO}/pay-transparency-readiness-kit"),
        ("Quanto costeranno le persone l'anno prossimo?", "workforce-cost-model",
         "192,9 milioni di euro nello scenario base per l'FY2027, con un intervallo al 90% da 184,4 a 207,0 milioni; "
         "l'FY2026 ha superato il budget di 9,9 milioni, per effetto dell'organico.",
         f"{SITE}/workforce-cost-model/"),
        ("Chi resta, e chi assumiamo?", "strategic-workforce-plan",
         "2.418 delle 3.443 persone di oggi sono ancora qui a giugno 2029 prima di assumere; per il piano servono "
         "1.879 assunzioni in tre anni, e un posto in customer service a Monaco richiede 4,7 mesi.",
         f"{SITE}/strategic-workforce-plan/"),
        ("Dove si perdono i candidati, e la selezione è equa?", "recruiting-funnel-analytics",
         "Le 859 assunzioni dell'anno, lette dal sistema di gestione delle candidature: il colloquio è il passaggio "
         "più stretto (va avanti il 15,9%), e l'unico divario nella selezione è allo screening dei CV, dove i "
         "candidati 50+ passano a 0,52 volte il tasso degli under 30. Le 681 assunzioni del piano per l'FY2027 "
         "richiedono circa 26.510 candidati.",
         f"{SITE}/recruiting-funnel-analytics/"),
    ],
}

TEXT = {
    "en": {"kind": "The portfolio, as one story", "title": "One organisation, the questions an HR year asks",
           "lede": "Six of these projects analyse the same synthetic organisation: 4,000 people in Milan, Kraków, "
                   "Munich and Barcelona, one employee file pinned by checksum in every repository that uses it. "
                   "Here are the questions in the order an HR year meets them, and what each project answers.",
           "note": "The engagement survey is the exception: it runs on an organisation of its own, so its method "
                   "transfers and its figures do not join. Within the shared organisation, the link it points to "
                   "holds: people in the bottom quarter of engagement are 1.77 times as likely, in odds, to resign.",
           "all": "All case studies", "other": "Italiano", "go": "Open",
           "foot": "Synthetic data; not legal, pay or investment advice. Figures as published on"},
    "it": {"kind": "Il portfolio, come una sola storia", "title": "Un'organizzazione, le domande di un anno di HR",
           "lede": "Sei di questi progetti analizzano la stessa organizzazione sintetica: 4.000 persone a Milano, "
                   "Cracovia, Monaco e Barcellona, un solo file dei dipendenti fissato con un checksum in ogni "
                   "repository che lo usa. Ecco le domande nell'ordine in cui le incontra un anno di HR, e che cosa "
                   "risponde ciascun progetto.",
           "note": "Il questionario di engagement è l'eccezione: gira su un'organizzazione propria, quindi il metodo "
                   "si trasferisce e le cifre non si sommano. Nell'organizzazione condivisa il legame che indica "
                   "regge: chi è nel quarto più basso di engagement ha 1,77 volte le probabilità di dimettersi.",
           "all": "Tutti i casi di studio (inglese)", "other": "English", "go": "Apri",
           "foot": "Dati sintetici; non è consulenza legale, retributiva o finanziaria. Cifre pubblicate il"},
}


def page(lang: str) -> str:
    t = TEXT[lang]
    e = lambda s: html.escape(s, quote=True)  # noqa: E731
    other = "one-organisation-it.html" if lang == "en" else "one-organisation.html"
    steps = "".join(
        f'<a class="item" href="{e(url)}"><small>{i}. {e(repo)}</small><strong>{e(q)}</strong>'
        f"<span>{e(a)}</span></a>" for i, (q, repo, a, url) in enumerate(STEPS[lang], 1))
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t['title'])} · Domenico Perroni</title>
<meta name="description" content="{e(t['lede'])}">
<style>{CSS}</style></head>
<body><main class="page">
<div class="top"><span>{e(t['kind'])} · Domenico Perroni</span>
<span class="web"><a href="./">{e(t['all'])}</a> · <a href="{other}" hreflang="{'it' if lang == 'en' else 'en'}">{t['other']}</a></span></div>
<h1>{e(t['title'])}</h1>
<p class="client">{e(t['lede'])}</p>
<div class="list">{steps}</div>
<p class="check">{e(t['note'])}</p>
<p class="foot">{t['foot']} {AS_OF[lang]}. <a href="{SITE}/">d0m3n1c0x.github.io</a></p>
</main></body></html>
"""


def main() -> None:
    for lang, name in (("en", "one-organisation.html"), ("it", "one-organisation-it.html")):
        (OUT / name).write_text(page(lang), encoding="utf-8")
        print(f"cases/{name}")


if __name__ == "__main__":
    main()
