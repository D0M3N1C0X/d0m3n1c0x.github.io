"""
Velatura, one company: the questions its HR year asks, the page that ties the portfolio together.

    python3 tools/story.py          # cases/one-organisation.html and cases/one-organisation-it.html

The HR projects analyse the same fictional company, Velatura: 4,000 people in Milan, Kraków, Munich and Barcelona,
one employee file and one org chart, registered in hr-people-analytics (data/org/) and proved byte for byte in every
repository that copies them (tools/map_check.py). The page follows the questions in the order Velatura's HR calendar
meets them (data/org/calendar.csv) and says, for each, which repository answers it and with what figure. Every figure
is copied from that repository's README or report as published on AS_OF.
"""
import html
from pathlib import Path

import look
from cases import CSS, REPO, SITE

AS_OF = {"en": "16 December 2026", "it": "16 dicembre 2026"}
OUT = Path(__file__).resolve().parent.parent / "cases"

# (when, question, repository, answer, link): in the order of Velatura's HR calendar
STEPS = {
    "en": [
        ("FY2026, July to June", "Who leaves, and why?", "hr-people-analytics",
         "Voluntary turnover is 13.6%, Customer Service the highest at 16.8%. Pay below band is the strongest "
         "warning sign: 3.53 times the odds of resigning. Engagement in the bottom quartile adds 1.77 times.",
         f"{SITE}/hr-people-analytics/"),
        ("FY2026", "Did the retention programme work?", "hr-people-analytics",
         "On a panel with the answer planted, comparing enrolled teams with the others after the programme points "
         "the wrong way on average (+11%); the difference in differences finds the planted cut (−25%). The lesson: "
         "plan the comparison before the start.",
         f"{REPO}/hr-people-analytics#4-did-the-retention-programme-work"),
        ("May 2026", "What do people say, and does acting on it work?", "engagement-survey-analytics",
         "Voice 2026 asks the 3,483 people in post, team by team in the org chart. Teams in the lowest-scoring "
         "quarter lose 15.2% of their people in the next year, the highest 6.8%; a manager-support plan piloted on "
         "half the weakest teams is worth +6.8 points against the other half.",
         f"{REPO}/engagement-survey-analytics"),
        ("30 June 2026", "Whom will a stay plan actually keep?", "retention-uplift",
         "Of the 3,443 people in post at the snapshot, only 115 are persuadable; offering the plan to everyone "
         "loses about €1.2M a year. A pilot with a control group is what tells the two apart.",
         f"{REPO}/retention-uplift"),
        ("September 2026", "Is every payslip right before it goes out?", "controlli-cedolini",
         "Velatura's payroll service in Milan checks its clients' payslips before they leave: 69 of 69 planted "
         "errors found with no false alarms, and every random alteration above one cent; 23 checks across four Italian collective agreements.",
         f"{SITE}/controlli-cedolini/"),
        ("16 September 2026", "Is pay fair, and what must we report?", "pay-transparency-readiness-kit",
         "The hourly gender pay gap is 17.6%; 12 of 28 categories must be justified or remedied. Italy and Spain "
         "have transposed the Directive; the filing pack prepares each entity's report on its own law's measure.",
         f"{REPO}/pay-transparency-readiness-kit"),
        ("Before January 2027", "Which roles are work of equal value?", "job-architecture-and-levelling",
         "36 roles placed in 7 grades on the EU guidelines' own plan; 6 sit within 12 points of a grade break and "
         "one level either way can move 22, so the report says where the committee starts.",
         f"{REPO}/job-architecture-and-levelling"),
        ("24 October 2026", "May a model say who will leave?", "ai-act-hr-readiness-kit",
         "Tested on quarters it never saw, the attrition model keeps an AUC of 0.75; most people it flags stay, so "
         "it may guide conversations and nothing else. Under the AI Act it is a high-risk system Velatura provides, "
         "and it already meets 3 of the 21 provider duties.",
         f"{REPO}/ai-act-hr-readiness-kit"),
        ("January 2027 and 2028", "What should each job pay, and what range do we publish?", "equal-value-pay-ranges",
         "Ranges by grade, not by job family: €4.85M a year brings 1,154 people to the new minimum over two January "
         "reviews, and 144 ranges are ready to put in job ads.",
         f"{REPO}/equal-value-pay-ranges"),
        ("FY2027", "What will people cost next year?", "workforce-cost-model",
         "€192.9M in the base case for FY2027, with a 90% range of €184.4M to €207.0M, a floor on the uncertainty; FY2026 ran €9.9M over "
         "budget, explained by headcount.",
         f"{SITE}/workforce-cost-model/"),
        ("FY2027 to June 2029", "Who stays, and whom do we hire?", "strategic-workforce-plan",
         "2,418 of today's 3,443 people are still here in June 2029 before any hiring; meeting the plan takes 1,879 "
         "hires in three years, and the plan assumes 4.7 months to fill a customer service post in Munich.",
         f"{SITE}/strategic-workforce-plan/"),
        ("FY2026, and FY2027 ahead", "Where are candidates lost, and is selection fair?", "recruiting-funnel-analytics",
         "The year's 859 hires, read from the applicant tracking system: the interview is the narrowest step (15.9% "
         "go on), and the one gap in selection is at the CV screen, where candidates aged 50+ pass at 0.52 times the "
         "rate of those under 30. The plan's 681 FY2027 hires mean attracting about 26,510 applicants.",
         f"{SITE}/recruiting-funnel-analytics/"),
    ],
    "it": [
        ("FY2026, luglio-giugno", "Chi se ne va, e perché?", "hr-people-analytics",
         "Il turnover volontario è del 13,6%, il più alto in Customer Service con il 16,8%. Una retribuzione sotto la "
         "fascia è il segnale più forte: 3,53 volte le probabilità di dimettersi. Un engagement nel quartile più "
         "basso aggiunge 1,77 volte.",
         f"{SITE}/hr-people-analytics/"),
        ("FY2026", "Il programma di retention ha funzionato?", "hr-people-analytics",
         "Su un panel con la risposta nota, confrontare dopo il programma i team iscritti con gli altri sbaglia "
         "segno in media (+11%); la differenza nelle differenze ritrova il calo inserito (−25%). La lezione: "
         "pianificare il confronto prima di partire.",
         f"{REPO}/hr-people-analytics#4-did-the-retention-programme-work"),
        ("Maggio 2026", "Che cosa dicono le persone, e agire funziona?", "engagement-survey-analytics",
         "Voice 2026 interroga le 3.483 persone in forza, team per team nell'organigramma. I team nel quarto con i "
         "punteggi più bassi perdono il 15,2% delle persone nell'anno seguente, quelli più alti il 6,8%; un piano "
         "per i responsabili provato su metà dei team più deboli vale +6,8 punti rispetto all'altra metà.",
         f"{REPO}/engagement-survey-analytics"),
        ("30 giugno 2026", "Chi trattiene davvero un piano di retention?", "retention-uplift",
         "Delle 3.443 persone in forza alla fotografia, solo 115 sono persuadibili; offrire il piano a tutti fa "
         "perdere circa 1,2 milioni di euro l'anno. Un pilota con gruppo di controllo è ciò che li distingue.",
         f"{REPO}/retention-uplift"),
        ("Settembre 2026", "Ogni cedolino è giusto prima di uscire?", "controlli-cedolini",
         "Il servizio paghe di Velatura a Milano controlla i cedolini dei clienti prima dell'invio: 69 errori "
         "inseriti su 69 trovati senza falsi allarmi, e ogni alterazione casuale sopra il centesimo; 23 controlli su quattro CCNL.",
         f"{SITE}/controlli-cedolini/"),
        ("16 settembre 2026", "La retribuzione è equa, e che cosa dobbiamo comunicare?", "pay-transparency-readiness-kit",
         "Il divario retributivo orario è del 17,6%; 12 categorie su 28 vanno giustificate o corrette. Italia e "
         "Spagna hanno recepito la direttiva; il pacchetto prepara la relazione di ogni società sulla misura della "
         "propria legge.",
         f"{REPO}/pay-transparency-readiness-kit"),
        ("Prima di gennaio 2027", "Quali ruoli sono lavoro di pari valore?", "job-architecture-and-levelling",
         "36 ruoli in 7 gradi sul piano delle linee guida UE; 6 sono a meno di 12 punti da un confine di grado e "
         "un livello in più o in meno ne sposta 22: il rapporto dice da dove parte il comitato.",
         f"{REPO}/job-architecture-and-levelling"),
        ("24 ottobre 2026", "Può un modello dire chi se ne andrà?", "ai-act-hr-readiness-kit",
         "Su trimestri mai visti il modello di attrition mantiene un AUC di 0,75; la maggior parte delle persone che "
         "segnala resta, quindi può orientare le conversazioni e nient'altro. Per l'AI Act è un sistema ad alto "
         "rischio di cui Velatura è fornitore, e soddisfa già 3 dei 21 obblighi del fornitore.",
         f"{REPO}/ai-act-hr-readiness-kit"),
        ("Gennaio 2027 e 2028", "Quanto deve pagare ogni ruolo, e che fascia pubblichiamo?", "equal-value-pay-ranges",
         "Fasce per grado, non per famiglia: 4,85 milioni di euro l'anno portano 1.154 persone al nuovo minimo in due "
         "revisioni di gennaio, e 144 fasce sono pronte per gli annunci.",
         f"{REPO}/equal-value-pay-ranges"),
        ("FY2027", "Quanto costeranno le persone l'anno prossimo?", "workforce-cost-model",
         "192,9 milioni di euro nello scenario base per l'FY2027, con un intervallo al 90% da 184,4 a 207,0 milioni; "
         "l'FY2026 ha superato il budget di 9,9 milioni, per effetto dell'organico.",
         f"{SITE}/workforce-cost-model/"),
        ("FY2027 - giugno 2029", "Chi resta, e chi assumiamo?", "strategic-workforce-plan",
         "2.418 delle 3.443 persone di oggi sono ancora qui a giugno 2029 prima di assumere; per il piano servono "
         "1.879 assunzioni in tre anni, e il piano ipotizza 4,7 mesi per coprire un posto in customer service a Monaco.",
         f"{SITE}/strategic-workforce-plan/"),
        ("FY2026, e l'FY2027", "Dove si perdono i candidati, e la selezione è equa?", "recruiting-funnel-analytics",
         "Le 859 assunzioni dell'anno, lette dal sistema di gestione delle candidature: il colloquio è il passaggio "
         "più stretto (va avanti il 15,9%), e l'unico divario nella selezione è allo screening dei CV, dove i "
         "candidati 50+ passano a 0,52 volte il tasso degli under 30. Le 681 assunzioni del piano per l'FY2027 "
         "richiedono circa 26.510 candidati.",
         f"{SITE}/recruiting-funnel-analytics/"),
    ],
}

REGISTER = f"{REPO}/hr-people-analytics/tree/main/data#org---the-organisation-the-portfolio-shares"

TEXT = {
    "en": {"kind": "The portfolio, as one story", "title": "Velatura, one company: the questions an HR year asks",
           "lede": "Every HR project here analyses the same fictional company, Velatura: a group running customer "
                   "operations and shared services for European brands, 4,000 people in Milan, Kraków, Munich and "
                   "Barcelona. One employee file and one org chart of 207 teams, copied byte for byte into every "
                   "repository that uses them. Here are the questions in the order its HR calendar meets them, and "
                   "what each project answers.",
           "note": "Because the people are the same, the answers join: the survey asks the people whose resignations "
                   "the attrition study counts, the pay gaps the kit flags are the ones the pay ranges close and the "
                   "cost model budgets, and the hires the workforce plan needs are the applicants the recruiting "
                   "funnel must attract.",
           "register": "The company's register: name, entities, org chart, calendar, checksums",
           "all": "All case studies", "other": "Italiano", "go": "Open",
           "foot": "Velatura is fictional and its data synthetic; not legal, pay or investment advice. Figures as "
                   "published on"},
    "it": {"kind": "Il portfolio, come una sola storia", "title": "Velatura, un'azienda: le domande di un anno di HR",
           "lede": "Ogni progetto HR qui analizza la stessa azienda fittizia, Velatura: un gruppo che gestisce "
                   "servizi clienti e servizi condivisi per marchi europei, 4.000 persone a Milano, Cracovia, Monaco "
                   "e Barcellona. Un solo file dei dipendenti e un solo organigramma di 207 team, copiati byte per "
                   "byte in ogni repository che li usa. Ecco le domande nell'ordine in cui le incontra il suo "
                   "calendario HR, e che cosa risponde ciascun progetto.",
           "note": "Perché le persone sono le stesse, le risposte si collegano: il questionario interroga le persone "
                   "di cui lo studio sulle uscite conta le dimissioni, i divari che il kit segnala sono quelli che le "
                   "fasce chiudono e il modello dei costi mette a budget, e le assunzioni che il piano richiede sono i "
                   "candidati che il funnel deve attirare.",
           "register": "Il registro dell'azienda: nome, società, organigramma, calendario, checksum (inglese)",
           "all": "Tutti i casi di studio (inglese)", "other": "English", "go": "Apri",
           "foot": "Velatura è fittizia e i suoi dati sintetici; non è consulenza legale, retributiva o finanziaria. "
                   "Cifre pubblicate il"},
}


def page(lang: str) -> str:
    t = TEXT[lang]
    e = lambda s: html.escape(s, quote=True)  # noqa: E731
    other = "one-organisation-it.html" if lang == "en" else "one-organisation.html"
    steps = "".join(
        f'<li class="l-{look.line_of(repo)}"><a href="{e(url)}"><small>{e(when)}, {e(repo)}</small><strong>{e(q)}</strong>'
        f"<span>{e(a)}</span></a></li>" for when, q, repo, a, url in STEPS[lang])
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t['title'])} · Domenico Perroni</title>
<meta name="description" content="{e(t['lede'])}">
{look.og()}
{look.ICON}
<style>{CSS}</style></head>
<body>
<header class="band"><div class="page">
<div class="top"><span class="kind">{e(t['kind'])} · Domenico Perroni</span>
<span class="web"><a href="../">Portfolio</a> · <a href="./">{e(t['all'])}</a> · <a href="{other}" hreflang="{'it' if lang == 'en' else 'en'}">{t['other']}</a></span></div>
<h1 style="margin-top:36px">{e(t['title'])}</h1>
<p class="lede">{e(t['lede'])}</p>
</div></header>
<main class="page">
<ol class="year">{steps}</ol>
<p class="check">{e(t['note'])} <a href="{REGISTER}">{e(t['register'])}</a>.</p>
<p class="foot">{t['foot']} {AS_OF[lang]}. <a href="{SITE}/">d0m3n1c0x.github.io</a></p>
</main></body></html>
"""


def main() -> None:
    for lang, name in (("en", "one-organisation.html"), ("it", "one-organisation-it.html")):
        (OUT / name).write_text(page(lang), encoding="utf-8")
        print(f"cases/{name}")


if __name__ == "__main__":
    main()
