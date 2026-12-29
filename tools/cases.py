"""
One-page case studies, in the shape a consulting firm uses: the client's question, what was done, what it found,
what real data would change, and how the work is checked. Each case is a page on the site (cases/<slug>.html) and the
same page as an A4 PDF to attach to an application (cases/<slug>.pdf), printed in the light theme.

Every figure is copied from the project's README as published on AS_OF, or on the case's own "as_of" when it was
updated later; when a project changes its headline numbers, change them here too, with the date.

    .venv/bin/python tools/cases.py          # pages, index and PDFs
"""
import html
import os
import re
from pathlib import Path

import look
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "cases"
SITE = "https://d0m3n1c0x.github.io"
REPO = "https://github.com/D0M3N1C0X"
AS_OF = "24 October 2026"

CASES = [
    {
        "slug": "pay-transparency-readiness",
        "repo": "pay-transparency-readiness-kit",
        "translation": "pay-transparency-readiness-it",
        "media": ("kit-tool", "The tool on a full year of actual pay: payroll, role grid and pay-code map loaded, 4,000 "
                              "rows reconciled to the cent, then Milan's results and the category screen."),
        "tag": "Reward & HR consulting",
        "title": "Is a four-country employer ready for the EU Pay Transparency Directive?",
        "as_of": "23 December 2026",
        "client": "A synthetic employer with 3,443 workers in Italy, Poland, Germany and Spain, about to file its first "
                  "pay gap reports under Directive (EU) 2023/970.",
        "question": "When do we report, what will the numbers say, how far can we trust them, and how will they look "
                    "next to the national figures?",
        "did": [
            "Computed the seven Article 9 reporting items and the Article 10 screen for every employer and category of "
            "workers, with categories from a gender-neutral job evaluation tested against the EU guidelines.",
            "Checked the screen against a known ground truth: the payroll rebuilt from the same random draws without "
            "the two discriminatory mechanisms planted in it, with a bootstrap interval and an exact split of every gap.",
            "Reran everything on a full year of pay actually paid, leavers and joiners included, and set each employer "
            "against Eurostat's national and sector figures.",
            "Delivered a live Excel model with a justification register, a board briefing, an Article 7 reply in "
            "Italian and English, and a browser tool that runs on a client's payroll without the file leaving the "
            "computer.",
        ],
        "kpis": [("12 of 28", "categories to justify or remedy; none clear of the 5% line"),
                 ("6 of 12", "flags caused by the planted mechanisms; 6 would be there without them"),
                 ("8 of 12", "still flagged on a full year of pay, leavers and joiners in"),
                 ("3.4×", "Milan's gap against Italy's national figure, yet inside its sectors")],
        "found": [
            "Within the same role the gap is about 2% in every employer, and indistinguishable from zero once the planted mechanisms are removed: too small to see category by category, clear employer by employer.",
            "On a full year 15 categories are flagged instead of 12, all 7 newcomers already marked close to the line; 7 of the 15 come from annual pay alone.",
            "Against Eurostat, Milan and Kraków are three times their national figure but ordinary for the sectors they resemble; Barcelona is above every one of them.",
            "Italy and Spain have transposed; the filing pack prepares each report on its own law's measure.",
        ],
        "real": [
            "A calendar year with pay history, instead of current rates applied to the twelve months to the snapshot.",
            "In Italy, the collective agreement's levels as the starting categories (D.lgs. 96/2026, art. 4).",
            "A justification workshop per register row, before the cost is budgeted.",
        ],
        "checked": "582 figures reconciled between the Excel formulas and pandas, recalculated by LibreOffice in CI; "
                   "the browser tool checked on 11,213 values; every legal and statistical statement in a "
                   "verification register with its source.",
        "links": [("Read the report", f"{SITE}/pay-transparency-readiness-kit/"),
                  ("Try the tool", f"{SITE}/pay-transparency-readiness-kit/tool/")],
        "skills": ["Directive (EU) 2023/970", "Job evaluation", "Statistical validation", "Excel modelling", "Python"],
    },
    {
        "slug": "pay-transparency-readiness-it",
        "repo": "pay-transparency-readiness-kit",
        "lang": "it",
        "translation": "pay-transparency-readiness",
        "media": ("kit-tool", "Lo strumento su un anno intero di retribuzioni effettive: paghe, griglia dei ruoli e "
                              "codici paga caricati, 4.000 righe riconciliate al centesimo, poi i risultati di Milano "
                              "e le categorie."),
        "tag": "Reward e consulenza HR",
        "title": "Un datore di lavoro in quattro paesi è pronto per la direttiva sulla trasparenza retributiva?",
        "as_of": "23 dicembre 2026",
        "client": "Un datore di lavoro sintetico con 3.443 lavoratori in Italia, Polonia, Germania e Spagna, alla vigilia "
                  "del primo rapporto sul divario retributivo previsto dalla Direttiva (UE) 2023/970.",
        "question": "Quando dobbiamo riferire, cosa diranno i numeri, quanto possiamo fidarci e come appariranno accanto "
                    "ai dati nazionali?",
        "did": [
            "Ho calcolato i sette indicatori dell'articolo 9 e la verifica dell'articolo 10 per ogni datore di lavoro e "
            "categoria, con categorie da una valutazione dei ruoli neutra rispetto al genere, confrontata con le linee "
            "guida UE.",
            "Ho verificato la soglia contro una verità nota: le stesse paghe ricostruite senza i due meccanismi "
            "discriminatori inseriti nei dati, con un intervallo bootstrap e una scomposizione esatta di ogni divario.",
            "Ho ripetuto tutto su un anno intero di retribuzioni effettivamente pagate, con chi è uscito e chi è "
            "entrato, e ho messo ogni datore di lavoro accanto ai dati Eurostat nazionali e di settore.",
            "Ho consegnato un modello Excel con formule vive e un registro delle giustificazioni, una presentazione per "
            "il consiglio, una risposta all'articolo 7 in italiano e inglese e uno strumento nel browser che lavora sul "
            "file paghe senza che esca dal computer.",
        ],
        "kpis": [("12 su 28", "categorie da giustificare o correggere; nessuna nettamente oltre il 5%"),
                 ("6 su 12", "segnalazioni causate dai meccanismi inseriti; 6 ci sarebbero comunque"),
                 ("8 su 12", "ancora segnalate su un anno intero, con chi è uscito e chi è entrato"),
                 ("3,4×", "il divario di Milano rispetto al dato italiano, ma nella norma del suo settore")],
        "found": [
            "A parità di ruolo il divario è di circa il 2% in ogni datore di lavoro, e scompare togliendo i meccanismi inseriti: troppo piccolo per vederlo categoria per categoria, chiaro datore per datore.",
            "Su un anno intero le categorie segnalate sono 15 invece di 12, le 7 nuove già indicate come vicine alla soglia; 7 delle 15 dipendono solo dalla retribuzione annua.",
            "Rispetto a Eurostat, Milano e Cracovia hanno un divario triplo di quello nazionale ma normale per i settori a cui somigliano; Barcellona è sopra tutti.",
            "Italia e Spagna hanno recepito; il pacchetto prepara ogni relazione sulla misura della propria legge.",
        ],
        "real": [
            "Un anno solare con lo storico delle retribuzioni, invece delle paghe attuali applicate ai dodici mesi.",
            "In Italia, i livelli del contratto collettivo come categorie di partenza (D.lgs. 96/2026, art. 4).",
            "Un incontro di giustificazione per ogni riga del registro, prima di mettere a budget il costo.",
        ],
        "checked": "582 cifre riconciliate tra le formule Excel e pandas, ricalcolate da LibreOffice nella CI; lo "
                   "strumento verificato su 11.213 valori; ogni affermazione legale e statistica in un registro con la "
                   "sua fonte.",
        "links": [("Leggi il rapporto (inglese)", f"{SITE}/pay-transparency-readiness-kit/"),
                  ("Prova lo strumento", f"{SITE}/pay-transparency-readiness-kit/tool/?lang=it")],
        "skills": ["Direttiva (UE) 2023/970", "Valutazione dei ruoli", "Validazione statistica", "Modelli Excel",
                   "Python"],
    },
    {
        "slug": "ai-act-hr-readiness",
        "repo": "ai-act-hr-readiness-kit",
        "translation": "ai-act-hr-readiness-it",
        "media": ("aiact-tool", "The tool: a call centre mood tracker checked question by question, a prohibited "
                                "verdict, then the twelve sample systems and whom to tell in each country."),
        "tag": "AI governance · HR",
        "title": "Which of HR's AI systems are high-risk, and what do they owe?",
        "as_of": "25 November 2026",
        "client": "The same four-country employer, whose HR function uses twelve AI systems, from CV screening to a "
                  "pay review recommender and an attrition model built in-house.",
        "question": "Which systems does the AI Act ban or class as high-risk, what does each owe and from when, how far "
                    "can the classification be trusted, and who enforces it in each country?",
        "did": [
            "Classified twelve systems under the AI Act and the Digital Omnibus, with their obligations, the national "
            "rules on telling workers in nine countries, supplier questions, literacy and impact assessments.",
            "Tested the classification on the 21 workplace cases in the Commission's guidelines on prohibited "
            "practices, fixed the two questions they showed wrong, and checked which answers each class rests on.",
            "Set the real in-house attrition model, from hr-people-analytics, against the 21 provider duties, and ran "
            "the pay review recommender on the pay transparency kit's payroll.",
            "Read who supervises the AI Act at the source where it could be reached, and marked the rest.",
        ],
        "kpis": [("8 of 21", "Commission cases the first questions got wrong; now all 21 agree"),
                 ("3 of 21", "provider duties the in-house model meets; 8 missing before its next version"),
                 ("0.1 pts", "what a merit pay review does to a 17.6% gap; an equity fund cuts it to 15.5%"),
                 ("1 of 12", "systems to stop now: emotion recognition in interviews")],
        "found": [
            "Asking whether a system reads emotions \"from words\" was wrong: the ban covers biometric data only, and "
            "wellbeing, stress and burnout monitoring are not a medical exception.",
            "The attrition model's analysis is done and its paperwork is not: logging, quality management, conformity "
            "assessment and registration must come before the fix it already plans.",
            "No merit design closes a pay gap made of level mix; spending the pay transparency kit's cost ceiling first, "
            "out of the same budget, clears all twelve flagged categories.",
        ],
        "real": [
            "The suppliers' instructions for use and their Article 6(4) assessments, on file.",
            "The Commission's high-risk guidelines, once final, applied to the boundary cases.",
            "The update to Italy's Law 132/2025 and the designations still pending in five countries, read once adopted, and a labour lawyer in each country for the notices.",
        ],
        "checked": "864 figures reconciled between the Excel formulas and Python, recalculated by LibreOffice on every "
                   "change; the browser tool checked against Python on 17,524 values; every legal statement logged "
                   "with its source and status, and what could not be read marked as such.",
        "links": [("Try the tool", f"{SITE}/ai-act-hr-readiness-kit/tool/"),
                  ("Read the report", f"{SITE}/ai-act-hr-readiness-kit/")],
        "skills": ["EU AI Act", "Commission guidelines", "Labour law in nine countries", "AI governance", "Python"],
    },
    {
        "slug": "ai-act-hr-readiness-it",
        "repo": "ai-act-hr-readiness-kit",
        "lang": "it",
        "translation": "ai-act-hr-readiness",
        "media": ("aiact-tool", "Lo strumento: un sistema che legge l'umore in un call center, verificato domanda per "
                                "domanda, risulta vietato; poi i dodici sistemi d'esempio e chi informare in ogni paese."),
        "tag": "Governance dell'IA · HR",
        "title": "Quali sistemi di IA dell'HR sono ad alto rischio, e cosa devono fare?",
        "as_of": "25 novembre 2026",
        "client": "Lo stesso datore di lavoro in quattro paesi, la cui funzione HR usa dodici sistemi di IA, dalla "
                  "selezione dei CV al sistema che propone gli aumenti, fino a un modello di attrition costruito in casa.",
        "question": "Quali sistemi l'AI Act vieta o considera ad alto rischio, quali obblighi hanno e da quando, quanto è "
                    "affidabile la classificazione e chi vigila in ogni paese?",
        "did": [
            "Ho classificato dodici sistemi secondo l'AI Act e il regolamento Omnibus, con obblighi, regole nazionali "
            "di informazione ai lavoratori in nove paesi, domande ai fornitori, formazione e valutazioni d'impatto.",
            "Ho messo alla prova la classificazione sui 21 casi delle linee guida della Commissione sulle pratiche "
            "vietate, ho corretto le due domande che risultavano sbagliate e ho verificato su quali risposte poggia "
            "ogni classe.",
            "Ho confrontato il vero modello di attrition di hr-people-analytics con i 21 obblighi del fornitore e ho "
            "simulato il sistema degli aumenti sulle paghe del kit sulla trasparenza retributiva.",
            "Ho letto alla fonte chi vigila sull'AI Act dove era raggiungibile, e segnato il resto.",
        ],
        "kpis": [("8 su 21", "casi della Commissione sbagliati dalle prime domande; ora tutti e 21 coincidono"),
                 ("3 su 21", "obblighi del fornitore già rispettati dal modello interno; 8 mancano"),
                 ("0,1 punti", "l'effetto di una revisione per merito su un divario del 17,6%; un fondo per l'equità "
                               "lo porta al 15,5%"),
                 ("1 su 12", "sistemi da fermare subito: riconoscere le emozioni nei colloqui")],
        "found": [
            "Chiedere se un sistema legge le emozioni \"dalle parole\" era sbagliato: il divieto riguarda solo i dati "
            "biometrici, e benessere, stress e burnout non rientrano nell'eccezione medica.",
            "L'analisi del modello di attrition è fatta, i documenti no: log, sistema di qualità, valutazione di "
            "conformità e registrazione vanno fatti prima della correzione già prevista.",
            "Nessuna revisione per merito chiude un divario che nasce dai livelli; destinare prima il tetto di costo "
            "del kit sulla trasparenza, dentro lo stesso budget, chiude tutte e dodici le categorie segnalate.",
        ],
        "real": [
            "Le istruzioni d'uso dei fornitori e le loro valutazioni ai sensi dell'art. 6(4).",
            "Le linee guida della Commissione sull'alto rischio, quando saranno definitive.",
            "La modifica alla legge 132/2025 e le designazioni ancora attese in cinque paesi, lette quando adottate, e un giuslavorista in ogni paese per le informative.",
        ],
        "checked": "864 cifre riconciliate tra le formule Excel e Python, ricalcolate da LibreOffice a ogni modifica; lo "
                   "strumento verificato su 17.524 valori; ogni affermazione legale registrata con fonte e stato, e "
                   "segnato ciò che non è stato possibile leggere.",
        "links": [("Prova lo strumento", f"{SITE}/ai-act-hr-readiness-kit/tool/?lang=it"),
                  ("Leggi il rapporto (inglese)", f"{SITE}/ai-act-hr-readiness-kit/")],
        "skills": ["AI Act", "Linee guida della Commissione", "Diritto del lavoro in nove paesi", "Governance dell'IA",
                   "Python"],
    },
    {
        "slug": "equal-value-pay-ranges",
        "repo": "equal-value-pay-ranges",
        "tag": "Reward",
        "as_of": "24 December 2026",
        "title": "From family pay bands to one range per grade and country",
        "client": "The same four-country employer, paying through bands built family by family, with one head-office "
                  "scale cut down by a fixed share for each country.",
        "question": "Our bands pay the family, not the job. What should equal-value ranges look like, what will the move "
                    "cost, and what do we publish in job ads?",
        "did": [
            "Measured how far the current bands pay the family rather than the grade of equal value.",
            "Priced one range per grade and country on Eurostat market data for the same occupations.",
            "Placed every employee against the new range, costing who falls below the minimum and who sits above "
            "the maximum.",
            "Added total pay, and checked the ranges against the Italian and Spanish collective agreements, executives included.",
            "Built a range finder that gives recruiters the range to publish for any vacancy (Article 5).",
        ],
        "kpis": [("39%", "Tech's midpoint above Customer Service's at the same level"),
                 ("−14.1% to +13.6%", "payroll against the market, Italy to Poland"),
                 ("€4.85M", "a year to bring 1,154 people to the new minimum, 58% of it for women"),
                 ("€2.87M", "a year of pay protected for 631 people above the maximum")],
        "found": [
            "Inside one grade of equal value, midpoints differ by up to 74%.",
            "The bands put Poland at 81% of Italy; the market puts it at 61%. In Italy 59% of women fall below the new "
            "minimum against 47% of men.",
            "Bonus, commission, allowances and benefits add 14% to base pay. Grades with a gender gap of 5% or more go from "
            "11 in base pay to 8 in total pay.",
        ],
        "real": [
            "A salary survey (Mercer, WTW, Korn Ferry) in place of Eurostat's averages.",
            "The job evaluation agreed with workers' representatives before the ranges are set.",
            "A phased plan, with the protected pay brought into range over two or three reviews.",
        ],
        "checked": "2,935 figures reconciled between the Excel formulas and pandas, recalculated by LibreOffice on every "
                   "change; every market figure traced to its Eurostat table.",
        "links": [("Read the report", f"{SITE}/equal-value-pay-ranges/"),
                  ("Try the range finder", f"{SITE}/equal-value-pay-ranges/ads.html")],
        "skills": ["Pay structures", "Market pricing", "Compa-ratio", "Excel modelling", "Python"],
    },
    {
        "slug": "strategic-workforce-plan",
        "repo": "strategic-workforce-plan",
        "translation": "strategic-workforce-plan-it",
        "media": ("swp-tool", "The workforce plan tool on the sample company: the plan year by year, the needs behind it, "
                              "the moves between sites and the scenarios side by side."),
        "tag": "Workforce planning",
        "title": "Who stays, who to hire, and what it costs",
        "as_of": "24 December 2026",
        "client": "The portfolio's employer, 3,443 people in Milan, Kraków, Munich and Barcelona, planning FY2027 to "
                  "FY2029.",
        "question": "How many of today's people will still be here in three years, what will the business need, how many "
                    "hires close the gap, and what does that cost?",
        "did": [
            "Projected today's staff cell by cell with a Markov model, after testing seven rules on the organisation's "
            "own history: the simplest won, and the report shows where its interval fails.",
            "Took FY2027 demand from workforce-cost-model's headcount plan and priced every hire with its employer-cost "
            "rules, copied at a pinned checksum, so the two models plan the same year the same way.",
            "Read pension ages in the texts of four countries, set time to hire from Eurostat's vacancy rates and mapped "
            "each role to ESCO's skills to see which gaps internal moves could fill.",
            "Built the plan three ways that agree: Python, a live Excel model and a scenario page.",
            "Built a browser tool an employer runs on its own staff list: turnover from its own leavers, needs by site, "
            "moves between sites before hiring. No data leaves the computer.",
        ],
        "kpis": [("2,418", "of today's 3,443 still here in June 2029, before any hiring"),
                 ("1,879", "hires in three years; 22% of hires leave within their first year"),
                 ("61", "extra FY2027 hires that uncertainty alone requires"),
                 ("4.7 months", "assumed to fill a customer service post in Munich, scaled from Eurostat vacancy rates; one in Spain")],
        "found": [
            "On one year of history, one exit rate for everyone, higher for new joiners, forecasts better than each "
            "team's own rate: 7.3% error by cell against 12.7%.",
            "Retirement is not the risk: with a median age of 34, four people reach their pension age in three years. "
            "The labour market is: Munich's customer service takes almost five times as long to staff as Spain's.",
            "A plan built on averages under-hires: in FY2027 the simulations need 61 more hires than the expected plan, "
            "because spare people in one team cannot fill gaps in another.",
        ],
        "real": [
            "Several years of HR history, so rates can differ by team and the backtest can judge promotions too.",
            "Demand drivers from the business, team by team, instead of illustrative ones.",
            "The client's own job architecture in place of ESCO occupations, to measure skills overlap properly.",
        ],
        "checked": "The Excel model checked against Python on 750 values and recalculated by LibreOffice in CI; the "
                   "scenario page on 7,938 values and the tool for employers on 7,644 in 26 plans, with a sample plan "
                   "of its own, so its figures are not the report's; workforce-cost-model's rules and the employee file at pinned "
                   "checksums; pension ages, Eurostat and ESCO read at source on 30 November 2026.",
        "links": [("Read the report", f"{SITE}/strategic-workforce-plan/"),
                  ("Try the tool", f"{SITE}/strategic-workforce-plan/tool/")],
        "skills": ["Workforce planning", "Markov models", "Forecast validation", "Excel modelling", "Python"],
    },
    {
        "slug": "strategic-workforce-plan-it",
        "repo": "strategic-workforce-plan",
        "lang": "it",
        "translation": "strategic-workforce-plan",
        "media": ("swp-tool", "Lo strumento Piano del personale sull'azienda di esempio: il piano anno per anno, il "
                              "fabbisogno da cui nasce, gli spostamenti tra sedi e gli scenari a confronto."),
        "tag": "Pianificazione del personale",
        "title": "Chi resta, chi assumere e quanto costa",
        "as_of": "24 dicembre 2026",
        "client": "Il datore di lavoro del portfolio, 3.443 persone a Milano, Cracovia, Monaco e Barcellona, che pianifica "
                  "dal FY2027 al FY2029.",
        "question": "Quante delle persone di oggi ci saranno ancora tra tre anni, di quante ne avrà bisogno il business, "
                    "quante assunzioni chiudono la differenza e quanto costano?",
        "did": [
            "Ho proiettato il personale di oggi cella per cella con un modello di Markov, dopo aver messo alla prova "
            "sette regole sulla storia dell'organizzazione: ha vinto la più semplice, e il rapporto mostra dove il suo "
            "intervallo non tiene.",
            "Ho preso il fabbisogno del FY2027 dal piano di organico di workforce-cost-model e ho prezzato ogni "
            "assunzione con le sue regole sul costo del lavoro, copiate con un checksum fissato: i due modelli "
            "pianificano lo stesso anno allo stesso modo.",
            "Ho letto le età di pensione nei testi di quattro paesi, fissato i tempi di assunzione dai tassi di posti "
            "vacanti Eurostat e collegato ogni ruolo alle competenze ESCO, per vedere quali buchi la mobilità interna "
            "può coprire.",
            "Ho costruito il piano in tre forme che danno lo stesso risultato: Python, un modello Excel con formule "
            "vive e una pagina per gli scenari.",
            "Ho costruito uno strumento nel browser che l'azienda usa sul proprio elenco del personale: turnover dalle "
            "sue uscite, fabbisogno per sede, spostamenti tra sedi prima di assumere. Nessun dato lascia il computer.",
        ],
        "kpis": [("2.418", "delle 3.443 persone di oggi ancora presenti a giugno 2029, prima di assumere"),
                 ("1.879", "assunzioni in tre anni; il 22% dei nuovi assunti esce entro il primo anno"),
                 ("61", "assunzioni in più nel FY2027 dovute solo all'incertezza"),
                 ("4,7 mesi", "ipotizzati per coprire un posto nel customer service di Monaco, in proporzione ai tassi di posti vacanti Eurostat; uno in Spagna")],
        "found": [
            "Con un solo anno di storia, un unico tasso di uscita per tutti, più alto per i nuovi assunti, prevede "
            "meglio del tasso di ogni team: 7,3% di errore per cella contro 12,7%.",
            "Il rischio non sono le pensioni: con un'età mediana di 34 anni, in tre anni sono quattro le persone che "
            "raggiungono l'età di pensione. Il rischio è il mercato del lavoro: il customer service di Monaco richiede "
            "quasi cinque volte il tempo della Spagna.",
            "Un piano costruito sulle medie assume troppo poco: nel FY2027 le simulazioni richiedono 61 assunzioni in "
            "più del piano atteso, perché le persone in più in un team non coprono i buchi di un altro.",
        ],
        "real": [
            "Diversi anni di storia HR, così i tassi possono variare per team e la prova può giudicare anche le "
            "promozioni.",
            "I driver di fabbisogno dal business, team per team, al posto di quelli illustrativi.",
            "L'architettura dei ruoli del cliente al posto delle professioni ESCO, per misurare bene le competenze in "
            "comune.",
        ],
        "checked": "Il modello Excel verificato su Python su 750 valori e ricalcolato da LibreOffice nella CI; la "
                   "pagina degli scenari su 7.938 valori e lo strumento per le aziende su 7.644 in 26 piani, con un "
                   "piano di esempio suo, quindi le cifre non sono quelle del rapporto; le regole di workforce-cost-model e il file dei "
                   "dipendenti con checksum fissati; età di pensione, Eurostat ed ESCO letti alla fonte il 30 "
                   "novembre 2026.",
        "links": [("Leggi il rapporto (inglese)", f"{SITE}/strategic-workforce-plan/"),
                  ("Prova lo strumento", f"{SITE}/strategic-workforce-plan/tool/?lang=it")],
        "skills": ["Pianificazione del personale", "Modelli di Markov", "Validazione delle previsioni", "Modelli Excel",
                   "Python"],
    },
    {
        "slug": "recruiting-funnel-analytics",
        "repo": "recruiting-funnel-analytics",
        "translation": "recruiting-funnel-analytics-it",
        "tag": "Recruiting analytics",
        "title": "Where candidates are lost, and whether selection is fair",
        "as_of": "3 December 2026",
        "client": "The portfolio's employer, 4,000 people in Milan, Kraków, Munich and Barcelona: one year of its "
                  "applicant tracking system, 34,819 applications for 859 hires.",
        "question": "Where in the funnel are candidates lost, is any group screened out at any stage, and which "
                    "channels bring people who stay, at what cost?",
        "did": [
            "Built a synthetic ATS around the organisation's real FY2026 hires, with three effects planted and stated, "
            "so every finding can be checked against the truth - including the ones the analysis should not make.",
            "Screened each stage the employer decides for gender, age band and career break with the four-fifths rule "
            "and a test for chance adjusted for twelve comparisons, then traced the overall gap to the stage making it.",
            "Joined the hires to the employee file to compare how fast each channel's hires leave, and priced each hire "
            "with workforce-cost-model's cost per hire plus the channel's own cost.",
            "Built it three ways that agree: Python, a live Excel model on the export itself, and a browser tool an HR "
            "team can run on its own ATS export.",
        ],
        "kpis": [("0.52", "the 50+ impact ratio at the CV screen: the one gap, where it was planted"),
                 ("0 of 10", "other comparisons flagged; gender and career breaks show no gap"),
                 ("15.9%", "of interviewed candidates go on: the narrowest step"),
                 ("€13,917", "per agency hire who stayed, against €4,061 from the careers site")],
        "found": [
            "The gap opens at the CV screen and only there: 50+ candidates are 0.42 times as likely to reach an offer, "
            "and almost all of that is made before anyone has spoken to them.",
            "A four-fifths flag alone would also have raised the phone screen; on 52 decisions it is within chance, so "
            "the report calls it a watch item, not a finding.",
            "Job-board and agency hires leave faster, as planted, but one year of hires cannot confirm it: the honest "
            "advice is to pool a second year before moving budget.",
        ],
        "real": [
            "The employer's own ATS export: the browser tool reads it as it is and keeps it on the computer.",
            "What candidates bring - experience, qualifications - to tell a justified gap from an unjustified one.",
            "Real channel costs from the recruiting budget in place of the illustrative ones.",
        ],
        "checked": "The Excel model recalculated by LibreOffice and checked against Python on 138 results; the tool on "
                   "1,690 values in five slices; the employee file, the workforce plan's hires and the cost model's "
                   "rules at pinned checksums.",
        "links": [("Read the report", f"{SITE}/recruiting-funnel-analytics/"),
                  ("Try the funnel check", f"{SITE}/recruiting-funnel-analytics/tool/funnel/"),
                  ("Check your own interviews", f"{SITE}/recruiting-funnel-analytics/tool/")],
        "skills": ["Recruiting analytics", "Adverse impact", "Multiple testing", "Excel modelling", "Python"],
    },
    {
        "slug": "recruiting-funnel-analytics-it",
        "repo": "recruiting-funnel-analytics",
        "lang": "it",
        "translation": "recruiting-funnel-analytics",
        "tag": "Analisi della selezione",
        "title": "Dove si perdono i candidati, e se la selezione è equa",
        "as_of": "3 dicembre 2026",
        "client": "Il datore di lavoro del portfolio, 4.000 persone a Milano, Cracovia, Monaco e Barcellona: un anno "
                  "del suo sistema di gestione delle candidature, 34.819 candidature per 859 assunzioni.",
        "question": "In quale punto del funnel si perdono i candidati, c'è un gruppo scartato in qualche fase, e quali "
                    "canali portano persone che restano, a quale costo?",
        "did": [
            "Ho costruito un ATS sintetico attorno alle assunzioni reali del FY2026, con tre effetti inseriti e "
            "dichiarati, così ogni risultato si può verificare contro la verità - anche quelli che l'analisi non deve "
            "trovare.",
            "Ho esaminato ogni fase in cui decide l'azienda per genere, fascia d'età e interruzione di carriera, con la "
            "regola dei quattro quinti e un test sul caso corretto per dodici confronti, poi ho ricondotto il divario "
            "complessivo alla fase che lo crea.",
            "Ho collegato gli assunti al file dei dipendenti per confrontare quanto in fretta escono gli assunti di "
            "ogni canale, e ho prezzato ogni assunzione con il costo per assunzione di workforce-cost-model più il "
            "costo del canale.",
            "L'ho costruita in tre forme che danno lo stesso risultato: Python, un modello Excel con formule vive "
            "sull'export stesso, e uno strumento nel browser che un team HR può usare sul proprio export.",
        ],
        "kpis": [("0,52", "il rapporto d'impatto dei 50+ allo screening dei CV: l'unico divario, dove era stato inserito"),
                 ("0 su 10", "gli altri confronti segnalati; genere e interruzioni di carriera senza divario"),
                 ("15,9%", "dei candidati al colloquio va avanti: il passaggio più stretto"),
                 ("13.917 €", "per assunto da agenzia rimasto, contro 4.061 € dal sito carriere")],
        "found": [
            "Il divario si apre allo screening dei CV e solo lì: i candidati 50+ hanno 0,42 volte le probabilità di "
            "arrivare a un'offerta, e quasi tutto nasce prima che qualcuno abbia parlato con loro.",
            "La sola regola dei quattro quinti avrebbe segnalato anche lo screening telefonico; su 52 decisioni è "
            "entro il caso, quindi il rapporto lo indica come da osservare, non come un risultato.",
            "Gli assunti da job board e agenzia escono prima, come inserito, ma un anno di assunzioni non basta a "
            "confermarlo: il consiglio onesto è aggiungere un secondo anno prima di spostare il budget.",
        ],
        "real": [
            "L'export ATS del datore di lavoro: lo strumento nel browser lo legge così com'è e lo tiene sul computer.",
            "Che cosa portano i candidati - esperienza, titoli - per distinguere un divario giustificato da uno che "
            "non lo è.",
            "I costi reali dei canali dal budget di recruiting al posto di quelli illustrativi.",
        ],
        "checked": "Il modello Excel ricalcolato da LibreOffice e verificato su Python su 138 risultati; lo strumento "
                   "su 1.690 valori in cinque sottoinsiemi; il file dei dipendenti, le assunzioni del piano e le "
                   "regole del modello dei costi con checksum fissati.",
        "links": [("Leggi il rapporto (inglese)", f"{SITE}/recruiting-funnel-analytics/"),
                  ("Prova lo strumento", f"{SITE}/recruiting-funnel-analytics/tool/funnel/?lang=it"),
                  ("Verifica i tuoi colloqui", f"{SITE}/recruiting-funnel-analytics/tool/?lang=it")],
        "skills": ["Analisi della selezione", "Impatto sfavorevole", "Test multipli", "Modelli Excel", "Python"],
    },
    {
        "slug": "workforce-cost-model",
        "repo": "workforce-cost-model",
        "translation": "workforce-cost-model-it",
        "media": ("wcm-sim", "The people budget tool on the sample company: the year's budget month by month, the plan "
                             "behind it, the four scenarios side by side and the actuals against the approved "
                             "budget."),
        "tag": "HR & finance",
        "title": "What will next year's people cost be?",
        "as_of": "23 December 2026",
        "client": "An employer in Milan, Kraków, Munich and Barcelona, four months into FY2027.",
        "question": "What does one person really cost in each country, why did last year overrun, what will next year "
                    "cost, and how far can that forecast be trusted?",
        "did": [
            "Loaded every employee with each employer contribution, ceiling by ceiling, in four countries, and split "
            "the FY2026 variance into volume, mix and rate, adding up exactly to the overrun.",
            "Forecast FY2027 month by month under five scenarios, renewals and the zloty included, then re-forecast it "
            "from the closed months and turned a headcount target into hires a month.",
            "Put the forecast to the test: its rules run at every FY2026 month-end with only what was known then, "
            "against what happened, the last month carried forward and the budget; then an interval checked on the "
            "same runs before it was used.",
            "Built a browser tool an employer runs on its own staff list: raises, hires and leavers become the year's "
            "budget, then the actuals are read against it. No data leaves the computer.",
        ],
        "kpis": [("€9.9M", "over the FY2026 budget (5.6%), explained by volume"),
                 ("€192.9M", "FY2027 in the base case; 90% range €184.4M to €207.0M, a floor on the uncertainty"),
                 ("4.4%", "off nine months ahead, run through FY2026; the budget 6.4%"),
                 ("1 of 9", "runs inside an interval that counts only leavers; 6 of 9 with hiring")],
        "found": [
            "The rules beat the budget easily and the last month carried forward only just: hiring, not leavers, "
            "moves this payroll, and the company hired for months at twice the rules' pace.",
            "An interval built on who leaves is a few tenths of a percent wide and almost never right; the honest "
            "range for FY2027 is about ±7%, and even that is a floor.",
            "After October the year is €0.18M over budget for the wrong reasons: fewer people save €0.60M, a higher "
            "cost per FTE, mostly in Kraków, adds €0.77M.",
        ],
        "real": [
            "Actual payroll by month, with pay history, instead of current rates applied to every month.",
            "Hiring plans by team from the business, so the forecast models hiring rather than only replacing leavers.",
            "The pay-gap remediation from the client's own Article 10 screen.",
        ],
        "checked": "1,704 figures reconciled between the Excel formulas and pandas, recalculated by LibreOffice in "
                   "CI; the budget tool checked against its Python reference on 38,835 values, with a sample plan of its own, so its total is not the memo's; every rate and ceiling in a "
                   "register with its source; the closed months of FY2027 are synthetic and say so.",
        "links": [("Read the CFO memo", f"{SITE}/workforce-cost-model/"),
                  ("Try the tool", f"{SITE}/workforce-cost-model/simulator/")],
        "skills": ["Workforce planning", "Forecast validation", "Employer costs IT/PL/DE/ES", "Excel modelling",
                   "Python"],
    },
    {
        "slug": "workforce-cost-model-it",
        "repo": "workforce-cost-model",
        "lang": "it",
        "translation": "workforce-cost-model",
        "media": ("wcm-sim", "Lo strumento Budget del personale sull'azienda di esempio: il budget dell'anno mese per "
                             "mese, il piano che lo genera, i quattro scenari a confronto e i consuntivi contro il "
                             "budget approvato."),
        "tag": "HR e finanza",
        "title": "Quanto costerà il personale l'anno prossimo?",
        "as_of": "23 dicembre 2026",
        "client": "Un datore di lavoro a Milano, Cracovia, Monaco e Barcellona, a quattro mesi dall'inizio del FY2027.",
        "question": "Quanto costa davvero una persona in ogni paese, perché l'anno scorso il budget è stato superato, "
                    "quanto costerà il prossimo anno e quanto ci si può fidare di quella previsione?",
        "did": [
            "Ho calcolato il costo pieno di ogni dipendente con tutti i contributi del datore di lavoro, massimale per "
            "massimale, in quattro paesi, e ho scomposto lo scostamento del FY2026 in volume, mix e tasso.",
            "Ho previsto il FY2027 mese per mese in cinque scenari, rinnovi contrattuali e zloty compresi, poi l'ho "
            "aggiornato con i mesi chiusi e ho trasformato un obiettivo di organico in assunzioni al mese.",
            "Ho messo alla prova la previsione: le sue regole applicate alla fine di ogni mese del FY2026 con i soli "
            "dati di quel giorno, contro la realtà, l'ultimo mese ripetuto e il budget; poi un intervallo verificato "
            "sulle stesse prove prima di usarlo.",
            "Ho costruito uno strumento nel browser che l'azienda usa sul proprio elenco del personale: aumenti, "
            "assunzioni e uscite diventano il budget dell'anno, poi confrontato con i consuntivi. Nessun dato lascia "
            "il computer.",
        ],
        "kpis": [("€9,9M", "oltre il budget FY2026 (5,6%), spiegati dal volume"),
                 ("€192,9M", "il FY2027 nello scenario base; intervallo al 90% da €184,4M a €207,0M, un minimo per l'incertezza"),
                 ("4,4%", "di errore a nove mesi, provata sul FY2026; il budget sbaglia del 6,4%"),
                 ("1 su 9", "prove dentro un intervallo che conta solo le uscite; 6 su 9 con le assunzioni")],
        "found": [
            "Le regole battono nettamente il budget e solo di poco l'ultimo mese ripetuto: a muovere questo costo sono "
            "le assunzioni, non le uscite, e per mesi l'azienda ha assunto al doppio del ritmo previsto.",
            "Un intervallo costruito su chi esce è largo pochi decimi di punto e quasi mai giusto; l'intervallo onesto "
            "per il FY2027 è di circa ±7%, e anche questo è un minimo.",
            "Dopo ottobre l'anno è €0,18M oltre il budget per le ragioni sbagliate: meno persone fanno risparmiare "
            "€0,60M, un costo per FTE più alto, soprattutto a Cracovia, aggiunge €0,77M.",
        ],
        "real": [
            "Il costo del personale effettivo mese per mese, con lo storico delle retribuzioni.",
            "I piani di assunzione per team dal business, così la previsione modella le assunzioni e non solo le "
            "sostituzioni.",
            "Il costo per chiudere i divari retributivi dalla verifica dell'articolo 10 del cliente.",
        ],
        "checked": "1.704 cifre riconciliate tra le formule Excel e pandas, ricalcolate da LibreOffice nella CI; lo "
                   "strumento verificato sul suo riferimento in Python su 38.835 valori, con un piano di esempio suo, quindi il totale non è quello del memo; ogni aliquota e massimale in un registro con "
                   "la sua fonte; i mesi chiusi del FY2027 sono sintetici e lo dichiarano.",
        "links": [("Leggi il memo per il CFO (inglese)", f"{SITE}/workforce-cost-model/"),
                  ("Prova lo strumento", f"{SITE}/workforce-cost-model/simulator/?lang=it")],
        "skills": ["Pianificazione del personale", "Validazione delle previsioni", "Costo del lavoro IT/PL/DE/ES",
                   "Modelli Excel", "Python"],
    },
    {
        "slug": "controlli-cedolini",
        "repo": "controlli-cedolini",
        "translation": "controlli-cedolini-it",
        "media": ("controlli-en", "The browser tool on the example files: the checks run, the flags with the expected "
                                  "and found amount and what to do, pay in lieu of notice included, then the November "
                                  "2026 pay rise per client."),
        "tag": "Payroll operations",
        "title": "Catching payroll errors before the client does",
        "as_of": "23 December 2026",
        "client": "An Italian payroll provider sending payslips for six clients and 182 employees under four collective "
                  "agreements (retail and services, engineering industry, bars and restaurants, logistics), with errors "
                  "planted on purpose.",
        "question": "Which payslips are wrong before they go out, which errors would a misconfigured payroll engine "
                    "make that the checks cannot see, and do the same payslips feed the pay-gap report correctly?",
        "did": [
            "Wrote twenty-three checks that recompute each item from the client's agreement, INPS and the 2026 tax "
            "law, not from the payroll software: minimums, INPS rates, sick pay, income tax, TFR, notice and pay in "
            "lieu of it.",
            "Ran a whole year, January to December 2026, then nine payroll engines configured wrong, each recomputed "
            "downstream so every total still adds up, and measured which checks catch each one and when.",
            "Mapped every payslip item to what the EU Pay Transparency Directive counts as pay and turned the year "
            "into the pay-transparency kit's extract; the kit's own code gets the same gaps.",
            "Delivered the checks three ways that agree: Python, a live-formula sheet for Google Sheets and a browser "
            "tool in English and Italian; every dated source carries its expiry.",
        ],
        "kpis": [("69 of 69", "planted errors found, with no false alarms"),
                 ("1,100", "random alterations of a correct payslip: every one above a cent found"),
                 ("6 of 6", "misconfigured rules flagged from their first month, every month after"),
                 ("0", "flags on 2,434 payslips of a clean year, pay rises and promotions included"),
                 ("€2,417.36", "a month to pay in November 2026, after absorption")],
        "found": [
            "A rule set wrong (last year's tax bands, a June pay rise not loaded, 13 monthly payments instead of 14) "
            "is caught at once: the checks recompute the rule and do not trust the software.",
            "A grade wrong from the hiring date passes every check for twelve months, €1,877.98 net overpaid; a "
            "part-time entered without a letter is flagged once, in the month it changes, and then becomes the base.",
            "Ten employees below their agreement's minimum, €212.40 of withholding tax missing from one F24, and two "
            "leavers' pay in lieu of notice wrong: accruals left out, or a resignation charged at the dismissal rate.",
        ],
        "real": [
            "A pilot on one client's real payslips, run in the browser so the files never leave the office.",
            "A yearly sample of personnel records against hiring letters: the one blind spot arithmetic cannot close.",
            "Blue-collar staff and drivers, whose sick pay base and notice follow other rules.",
        ],
        "checked": "The sheet checked against Python on 1,789 values and recalculated by LibreOffice in CI; the "
                   "browser tool on 4,889 values; the pay-transparency kit re-runs the Article 9 gaps on the extract "
                   "in CI; ISTAT's index series and the INPS 2026 band read at source on 25 November 2026.",
        "links": [("Try the tool", f"{SITE}/controlli-cedolini/strumento/?lang=en"),
                  ("Read the report (Italian)", f"{SITE}/controlli-cedolini/")],
        "skills": ["Italian payroll", "Four CCNLs", "Process controls", "Pay transparency", "Google Sheets", "Python"],
    },
    {
        "slug": "controlli-cedolini-it",
        "repo": "controlli-cedolini",
        "lang": "it",
        "translation": "controlli-cedolini",
        "media": ("controlli", "Lo strumento nel browser sui file d'esempio: i controlli, le segnalazioni con valore "
                               "atteso, trovato e cosa fare, l'indennità sostitutiva del preavviso compresa, poi la "
                               "tranche di novembre 2026 per cliente."),
        "tag": "Paghe",
        "title": "Trovare gli errori in busta paga prima del cliente",
        "as_of": "23 dicembre 2026",
        "client": "Uno studio paghe che elabora i cedolini di sei clienti e 182 dipendenti con quattro CCNL "
                  "(Terziario, Metalmeccanico industria, Turismo e pubblici esercizi, Logistica), con errori inseriti "
                  "apposta.",
        "question": "Quali cedolini sono sbagliati prima dell'invio, quali errori di un software paghe configurato "
                    "male i controlli non possono vedere, e gli stessi cedolini alimentano bene il calcolo del "
                    "divario retributivo?",
        "did": [
            "Ho scritto ventitré controlli che ricalcolano ogni voce dal CCNL del cliente, dall'INPS e dalle regole "
            "fiscali del 2026, non dal software paghe: minimi, aliquote INPS, malattia, IRPEF, TFR, preavviso e "
            "indennità sostitutiva.",
            "Ho fatto girare un anno intero, gennaio-dicembre 2026, e poi nove software configurati male, ognuno "
            "ricalcolato a cascata così che ogni totale torni, e ho misurato quali controlli li vedono e quando.",
            "Ho dato a ogni voce del cedolino la sua natura per la direttiva europea sulla trasparenza retributiva e "
            "ho trasformato l'anno nell'estratto del kit della trasparenza: il codice del kit trova gli stessi divari.",
            "Ho consegnato i controlli in tre forme che danno lo stesso risultato: Python, un foglio con formule vive "
            "per Google Sheets e uno strumento nel browser in italiano e in inglese; ogni fonte con una data dice "
            "fino a quando vale.",
        ],
        "kpis": [("69 su 69", "errori inseriti trovati, senza falsi allarmi"),
                 ("1.100", "alterazioni casuali di un cedolino corretto: trovate tutte quelle sopra il centesimo"),
                 ("6 su 6", "regole configurate male segnalate dal primo mese, e ogni mese dopo"),
                 ("0", "segnalazioni su 2.434 cedolini di un anno pulito, tranche e passaggi di livello compresi"),
                 ("2.417,36 €", "al mese da pagare a novembre 2026, dopo l'assorbimento")],
        "found": [
            "Una regola sbagliata (gli scaglioni IRPEF dell'anno prima, la tranche di giugno non caricata, 13 "
            "mensilità invece di 14) si vede subito: i controlli ricalcolano la regola e non si fidano del software.",
            "Un livello sbagliato dall'assunzione passa tutti i controlli per dodici mesi, 1.877,98 € netti pagati in "
            "più; un part-time inserito senza lettera si vede una volta, nel mese del cambio, poi diventa la base.",
            "Dieci dipendenti sotto il minimo del CCNL, 212,40 € di ritenute mancanti in un F24 e due indennità "
            "sostitutive del preavviso sbagliate: senza i ratei, o una dimissione trattenuta con i giorni del "
            "licenziamento.",
        ],
        "real": [
            "Una prova sui cedolini veri di un cliente, nel browser, così i file non lasciano lo studio.",
            "Un confronto a campione, una volta l'anno, tra anagrafica e lettere di assunzione: il punto cieco che i "
            "conti non chiudono.",
            "Operai e personale viaggiante, con altre regole per malattia e preavviso.",
        ],
        "checked": "Il foglio verificato su Python su 1.789 valori e ricalcolato da LibreOffice nella CI; lo "
                   "strumento nel browser su 4.889 valori; il kit della trasparenza ricalcola nella CI i divari "
                   "dell'articolo 9 sull'estratto; la serie FOI dell'ISTAT e la prima fascia INPS 2026 lette alla "
                   "fonte il 25 novembre 2026.",
        "links": [("Prova lo strumento", f"{SITE}/controlli-cedolini/strumento/"),
                  ("Leggi il rapporto", f"{SITE}/controlli-cedolini/")],
        "skills": ["Paghe italiane", "Quattro CCNL", "Controlli di processo", "Trasparenza retributiva",
                   "Google Sheets", "Python"],
    },
    {
        "slug": "vimeo-growth-case",
        "repo": "vimeo-growth-case",
        "tag": "Business analysis",
        "title": "Where will Vimeo's next dollar come from?",
        "client": "Vimeo at the handover to Bending Spoons (November 2025), read from the outside through its SEC "
                  "filings from 2021 to Q3 2025.",
        "question": "What drives revenue today, where could growth come from, and which bet is worth testing before "
                    "anyone is hired for it?",
        "did": [
            "Split revenue into volume and price by category, each figure traced to its filing.",
            "Sized three growth bets and built the business case for routing Self-Serve accounts to Enterprise.",
            "Designed the A/B test that would decide it, with sample sizes and a decision rule measured on simulated "
            "tests.",
        ],
        "kpis": [("−21%", "Self-Serve subscribers 2021-2024, while ARPU rose 9%"),
                 ("$23.2M → $83.2M", "Enterprise revenue in three years; bookings −2% in Q3 2025"),
                 ("0.68%", "upgrades a year per eligible account to break even"),
                 ("$2.2M", "net present value if the test finds the 1% the plan assumes")],
        "found": [
            "An Enterprise account pays about 120 times a Self-Serve one, and the filings say Enterprise is often an "
            "upgrade from Self-Serve: the lever sits between the two.",
            "A 180-day one-sided test on 20,982 of the 22,558 eligible accounts can tell.",
        ],
        "real": [
            "Account-level upgrade history instead of the filings' aggregates.",
            "The sales team's real capacity and the first Enterprise deal size by segment.",
            "The test run, and the decision rule applied as written.",
        ],
        "checked": "The Excel model checked against Python on 209 values; the interactive model's JavaScript on 1,200 "
                   "values from 40 random scenarios, sample sizes included.",
        "links": [("Read the memo", f"{SITE}/vimeo-growth-case/"),
                  ("Move the assumptions", f"{SITE}/vimeo-growth-case/model/"),
                  ("Use it on your service", f"{SITE}/vimeo-growth-case/tool/")],
        "skills": ["SEC filings", "Business case", "Experiment design", "Excel modelling", "Python"],
    },
    {
        "slug": "where-pay-transparency-bites",
        "repo": "where-pay-transparency-bites",
        "tag": "Research",
        "title": "Why the published gender pay gap flatters",
        "client": "Any HR or reward team about to benchmark its first pay gap report against the national figure "
                  "Eurostat publishes.",
        "question": "Is the national gap the right benchmark, and where will pay transparency bite hardest?",
        "did": [
            "Decomposed the published 2022 gap of each of the 27 Member States into a between-sector and a "
            "within-sector part, reconciled with Eurostat's own figures.",
            "Set each country's within-sector gap against its exposure to annual reporting: the share of employees in "
            "enterprises of 250 or more.",
            "Published an article, a working paper and an explorer for every country, all rebuilt from data snapshots "
            "in R and Quarto.",
        ],
        "kpis": [("12.2% → 14.6%", "EU gap, published against within sectors, 2022"),
                 ("22 of 27", "Member States where the gap inside sectors is wider"),
                 ("3.8% → 14.4%", "Italy, published against within sectors"),
                 ("51%", "of employees in enterprises that report every year")],
        "found": [
            "Women are over-represented in sectors that pay above average, such as education and health, which lowers "
            "the national figure: the lowest headlines hide the most.",
            "In all six countries with complete data by enterprise size, the gap is wider in the enterprises of 250 or "
            "more, the first to report.",
        ],
        "real": [
            "A client's own report set against its sector's within-sector gap, not the national one.",
            "The 2026 Structure of Earnings Survey when Eurostat releases it.",
        ],
        "checked": "Decomposition identities and the reconciliation with Eurostat's published gaps tested in R (64 "
                   "tests); every table rebuilt from pinned snapshots.",
        "links": [("Read the article", f"{SITE}/where-pay-transparency-bites/"),
                  ("Open the explorer", f"{SITE}/where-pay-transparency-bites/dashboard/")],
        "skills": ["Eurostat SES", "Decomposition", "R and Quarto", "Research writing", "Data visualisation"],
    },
    {
        "slug": "engagement-survey-analytics",
        "repo": "engagement-survey-analytics",
        "translation": "engagement-survey-analytics-it",
        "media": ("esa-tool", "The Employee survey tool on the two example surveys: the results, team by team, what "
                              "changed from one survey to the next, and whether the action plan worked."),
        "tag": "People analytics",
        "title": "What does the survey say, and did acting on it work?",
        "as_of": "24 December 2026",
        "client": "Velatura, the portfolio's fictional services group: 3,483 people in post in 207 teams across four "
                  "countries, the same people as in the other HR projects, whose HR team runs a yearly engagement "
                  "survey and acts on it.",
        "question": "What does the survey say, does it tell us who will leave, and did the action plan work?",
        "did": [
            "Scored each dimension with intervals that resample whole teams, and ranked the drivers with relative "
            "weights that hold up in a bootstrap.",
            "Set the confidential survey against resignations team by team, never person by person, with a Poisson "
            "model on team counts.",
            "Evaluated a manager-support plan piloted on half of the weakest teams against the other half, and "
            "checked the estimate against the true effect.",
            "Delivered a browser tool for the client's own surveys: teams under five never shown, two surveys "
            "compared, a verdict on each action plan, comments in five languages; and a workbook reconciled with Python.",
        ],
        "kpis": [("15.2%", "resigned in a year in the lowest-scoring quarter of teams; 6.8% in the highest"),
                 ("+6.8", "points from the plan against its comparison group (+0.4 to +13.1)"),
                 ("+8.3", "the true effect, inside the interval; before-and-after said +9.0"),
                 ("33%", "of explained variance in engagement carried by Manager Support")],
        "found": [
            "Career Growth, Manager Support, Recognition and Workload & Wellbeing go with fewer resignations and "
            "cannot be told apart; Pay & Benefits, one of the lowest scores (42% favourable), carries 3% of engagement.",
            "Against its comparison group the plan is worth +6.8 points; the truth is +8.3. With 34 teams on the plan "
            "and 35 waiting, the interval is the part to report.",
            "Building the tool's cross-check found a bug in the read-out: an eNPS of 0 was read as no answer.",
            "A briefing page per team calls a difference only when the data carry it: with teams shuffled at random, "
            "one page in seven still does, and the method notes say so.",
        ],
        "real": [
            "Resignations per team from the HRIS, aggregated before they meet the survey.",
            "A plan piloted on part of the eligible teams, so the next survey can tell the plan from chance.",
        ],
        "checked": "Statistics written from scratch and tested against closed forms (Poisson rate ratios, relative "
                   "weights); the tool agrees with Python on 13,058 values, the workbook on 286, and the read-out is "
                   "identical on every Python version tested.",
        "links": [("Try the tool", f"{SITE}/engagement-survey-analytics/tool/"),
                  ("Open the dashboard", f"{SITE}/engagement-survey-analytics/")],
        "skills": ["People analytics", "Survey statistics", "Programme evaluation", "Privacy by design",
                   "Python, no dependencies"],
    },
    {
        "slug": "engagement-survey-analytics-it",
        "repo": "engagement-survey-analytics",
        "lang": "it",
        "translation": "engagement-survey-analytics",
        "media": ("esa-tool", "Lo strumento Sondaggio di clima sui due sondaggi d'esempio: i risultati, i team, che "
                              "cosa è cambiato da un sondaggio all'altro e se il piano d'azione ha funzionato."),
        "tag": "People analytics",
        "title": "Cosa dice il sondaggio, e agire è servito?",
        "as_of": "24 dicembre 2026",
        "client": "Velatura, il gruppo di servizi fittizio del portfolio: 3.483 persone in forza in 207 team e quattro "
                  "paesi, le stesse degli altri progetti HR, il cui HR fa un sondaggio di engagement ogni anno e agisce "
                  "sui risultati.",
        "question": "Cosa dice il sondaggio, ci dice chi se ne andrà, e il piano d'azione ha funzionato?",
        "did": [
            "Ho dato a ogni dimensione un punteggio con intervalli che ricampionano team interi, e ordinato i fattori "
            "con pesi relativi che reggono al bootstrap.",
            "Ho messo il sondaggio riservato accanto alle dimissioni team per team, mai persona per persona, con un "
            "modello di Poisson sui conteggi.",
            "Ho valutato un piano per i responsabili provato su metà dei team più deboli contro l'altra metà, e "
            "confrontato la stima con l'effetto vero.",
            "Ho consegnato uno strumento nel browser per i sondaggi del cliente: team sotto i cinque mai mostrati, due "
            "sondaggi a confronto, un verdetto su ogni piano d'azione, commenti in cinque lingue; e un file Excel "
            "riconciliato con Python.",
        ],
        "kpis": [("15,2%", "dimessi in un anno nel quarto di team con l'engagement più basso; 6,8% nel più alto"),
                 ("+6,8", "punti dal piano rispetto al gruppo di confronto (da +0,4 a +13,1)"),
                 ("+8,3", "l'effetto vero, dentro l'intervallo; il prima-dopo diceva +9,0"),
                 ("33%", "della variazione spiegata dell'engagement dovuta a Manager Support")],
        "found": [
            "Career Growth, Manager Support, Recognition e Workload & Wellbeing vanno con meno dimissioni e non si "
            "distinguono tra loro; Pay & Benefits, tra i punteggi più bassi (42% di risposte "
            "positive), pesa il 3% dell'engagement.",
            "Rispetto al gruppo di confronto il piano vale +6,8 punti; il vero è +8,3. Con 34 team nel piano e 35 in "
            "attesa, l'intervallo è la parte da riportare.",
            "Costruendo la verifica dello strumento è emerso un bug nel rapporto: un eNPS di 0 era letto come non "
            "risposta.",
            "Una pagina per team segnala una differenza solo quando i dati la reggono: con i team rimescolati a caso "
            "lo fa ancora una pagina su sette, e le note di metodo lo dicono.",
        ],
        "real": [
            "Le dimissioni per team dal gestionale HR, aggregate prima di incontrare il sondaggio.",
            "Un piano provato su una parte dei team idonei, così il sondaggio seguente distingue il piano dal caso.",
        ],
        "checked": "Statistica scritta da zero e verificata su risultati noti (rapporti di tassi di Poisson, pesi "
                   "relativi); lo strumento coincide con Python su 13.058 valori, l'Excel su 286, e il rapporto è "
                   "identico su ogni versione di Python provata.",
        "links": [("Prova lo strumento", f"{SITE}/engagement-survey-analytics/tool/?lang=it"),
                  ("Apri la dashboard (inglese)", f"{SITE}/engagement-survey-analytics/")],
        "skills": ["People analytics", "Statistica dei sondaggi", "Valutazione di programmi", "Privacy by design",
                   "Python senza dipendenze"],
    },
    {
        "slug": "hr-people-analytics",
        "repo": "hr-people-analytics",
        "translation": "hr-people-analytics-it",
        "media": ("hpa-tool", "The retention check on the example file: turnover by department, how long people stay, "
                              "what goes with resigning, warning signs per team."),
        "tag": "People analytics",
        "title": "Who leaves, and may a model say who?",
        "as_of": "2 December 2026",
        "client": "A shared-services organisation of 4,000 employees in Italy, Poland, Germany and Spain (synthetic), "
                  "whose HR team wants a retention model and has to decide whether it may use one.",
        "question": "Who leaves and when, can a model warn in time, is it fair, and what may HR do with it under the "
                    "AI Act?",
        "did": [
            "Fitted an attrition model on one quarter and scored it on the next two, which it had never seen, against a "
            "checklist of the same signs and the data's own ceiling.",
            "Audited it by sex, age, country and working time, and wrote its model card: the provider's answers to the "
            "14 questions the AI Act register asks of a high-risk system.",
            "Measured how long people stay with survival analysis on tenure, counting people hired before the data "
            "began from the tenure they had then.",
            "Delivered a browser tool for the client's own HRIS export, teams never names, and a workbook reconciled "
            "with Python.",
        ],
        "kpis": [("0.75", "AUC on quarters the model never saw; counting the same signs gets 0.72"),
                 ("38%", "of next quarter's resignations in the top 10% of scores"),
                 ("77 of 100", "hires still here after a year; 94 if early leavers are miscounted"),
                 ("88%", "of flagged people stay: why the card rules out decisions")],
        "found": [
            "Most of the value is in knowing which signs to watch: the weights add 0.03 of AUC over counting them, and the model closes 84% of the gap between chance and the ceiling.",
            "Country of work is not an input, so Germany is over-read: 3.6% predicted, 2.2% resign. Fixing it is a significant change under the AI Act.",
            "People paid below band stay 22.4 of their first 36 months against 31.3, the same effect in year one as after it.",
            "A programme that worked can look like it failed: compared afterwards, enrolled teams show +11%; the difference in differences finds the planted −25%.",
        ],
        "real": [
            "Inputs as they stood on each scoring date, with pay position changing at every raise.",
            "A decision on the engagement input: an individual survey score breaks the confidentiality most surveys "
            "promise.",
        ],
        "checked": "Statistics written from scratch and tested against closed forms (AUC as Mann-Whitney, the Cox "
                   "score test as the log-rank test); the tool agrees with Python on 14,334 values, the workbook on "
                   "121, recalculated by LibreOffice in CI.",
        "links": [("Read the report", f"{SITE}/hr-people-analytics/"),
                  ("Try the tool", f"{SITE}/hr-people-analytics/tool/"),
                  ("Model card", f"{REPO}/hr-people-analytics/blob/main/docs/model_card.md")],
        "skills": ["People analytics", "Model validation", "Survival analysis", "EU AI Act", "Python, no dependencies"],
    },
    {
        "slug": "hr-people-analytics-it",
        "repo": "hr-people-analytics",
        "lang": "it",
        "translation": "hr-people-analytics",
        "media": ("hpa-tool", "Lo strumento sul file d'esempio: turnover per reparto, quanto restano le persone, cosa si "
                              "accompagna alle dimissioni, segnali per reparto."),
        "tag": "People analytics",
        "title": "Chi se ne va, e può dirlo un modello?",
        "as_of": "2 dicembre 2026",
        "client": "Un centro servizi condivisi di 4.000 dipendenti in Italia, Polonia, Germania e Spagna (dati "
                  "sintetici), il cui HR vuole un modello di retention e deve decidere se può usarlo.",
        "question": "Chi se ne va e quando, un modello può avvisare in tempo, è equo, e cosa può farne l'HR secondo "
                    "l'AI Act?",
        "did": [
            "Ho stimato un modello di attrition su un trimestre e l'ho applicato ai due successivi, mai visti, contro "
            "una checklist degli stessi segnali e il massimo raggiungibile sui dati.",
            "L'ho verificato per sesso, età, paese e orario, e ho scritto la sua scheda: le risposte del fornitore alle "
            "14 domande che il registro AI Act pone a un sistema ad alto rischio.",
            "Ho misurato quanto restano le persone con l'analisi di sopravvivenza sull'anzianità, contando chi era già "
            "assunto dall'anzianità che aveva quando iniziano i dati.",
            "Ho consegnato uno strumento nel browser per l'export del gestionale HR, per reparto e mai per nome, e un "
            "file Excel riconciliato con Python.",
        ],
        "kpis": [("0,75", "AUC su trimestri mai visti dal modello; contare gli stessi segnali dà 0,72"),
                 ("38%", "delle dimissioni del trimestre dopo nel 10% di punteggi più alti"),
                 ("77 su 100", "assunti ancora qui dopo un anno; 94 contando male chi se n'è andato prima"),
                 ("88%", "dei segnalati resta: per questo la scheda esclude le decisioni")],
        "found": [
            "Quasi tutto il valore sta nel sapere quali segnali guardare: i pesi aggiungono 0,03 di AUC rispetto a contarli, e il modello copre l'84% della distanza tra il caso e il massimo.",
            "Il paese di lavoro non è tra gli ingressi, così la Germania è sovrastimata: 3,6% previsto, 2,2% si dimette. Correggerlo è una modifica sostanziale per l'AI Act.",
            "Chi è pagato sotto la fascia resta 22,4 dei primi 36 mesi contro 31,3, con lo stesso effetto nel primo anno e dopo.",
            "Un programma riuscito può sembrare fallito: a posteriori i team iscritti mostrano +11%; la differenza nelle differenze ritrova il −25% inserito.",
        ],
        "real": [
            "Ingressi presi com'erano a ogni data di calcolo, con la posizione in fascia che cambia a ogni aumento.",
            "Una decisione sull'engagement: il punteggio individuale del sondaggio rompe la riservatezza che quasi "
            "ogni sondaggio promette.",
        ],
        "checked": "Statistica scritta da zero e verificata su risultati noti (AUC come Mann-Whitney, il test score "
                   "di Cox come log-rank); lo strumento coincide con Python su 14.334 valori, l'Excel su 121, "
                   "ricalcolato da LibreOffice nella CI.",
        "links": [("Leggi il rapporto (inglese)", f"{SITE}/hr-people-analytics/"),
                  ("Prova lo strumento", f"{SITE}/hr-people-analytics/tool/?lang=it"),
                  ("Scheda del modello (inglese)", f"{REPO}/hr-people-analytics/blob/main/docs/model_card.md")],
        "skills": ["People analytics", "Validazione di modelli", "Analisi di sopravvivenza", "AI Act",
                   "Python senza dipendenze"],
    },
    {
        "slug": "job-search-agent",
        "repo": "job-search-agent",
        "translation": "job-search-agent-it",
        "media": ("jsa", "The dashboard: the roles worth an hour, why one scored 94, every posting with its verdict, "
                         "and the funnel."),
        "tag": "Automation · Recruitment",
        "title": "Which postings deserve an application?",
        "as_of": "23 December 2026",
        "client": "A job seeker in HR applying across Europe, with more postings than evenings. The figures are "
                  "measured on an invented candidate, so they can be published.",
        "question": "Which of this week's postings deserve an application, and how far can a scorer that decides it be "
                    "trusted?",
        "did": [
            "Pulled postings from the public APIs of nine applicant tracking systems and two job feeds, each source "
            "tested offline on a captured answer.",
            "Scored every posting against each positioning track with rules a person can read: hard gates first (a "
            "language actually required, years asked, location, seniority, terms), then keywords, every point explained.",
            "Wrote 160 postings labelled apply, maybe or skip for the candidate, and kept 30 aside, written after the "
            "last change to the rules, to measure each version on postings it was not tuned on.",
            "Delivered a dashboard, a CV and cover letter that may only cite the profile, and a one-line install.",
        ],
        "kpis": [("21 of 30", "held-out postings scored as labelled, up from 15 with the first rules"),
                 ("0 of 12", "postings worth applying to thrown away; all kept at least for review"),
                 ("15 of 15", "postings worth sending matched to the right positioning"),
                 ("1,000+", "company boards, through 9 ATS APIs and 2 job feeds")],
        "found": [
            "The first rules scored half the held-out postings as a person would: 15 of 30. Rules written against "
            "labelled postings raised that to 20.",
            "The next version fixed every miss of its round and still scored 21 of 30 on a new held-out set, like "
            "the one before: phrase-by-phrase rules had stopped generalising. The report says so, and quotes that "
            "figure, not the 115 of 130 on the postings it was tuned on.",
            "The errors left are the cheap kind: three skips scored as worth applying, nothing worth applying to "
            "thrown away. Whether a language is required is the hardest rule: right on 3 of 5.",
        ],
        "real": [
            "The candidate's own decisions as labels: what was sent against what was skipped, compared from 20 "
            "decisions on.",
            "A week of real postings labelled blind, to measure the market instead of written cases.",
        ],
        "checked": "Over 1,000 offline tests; the benchmark runs at every change with a floor on the tuning set, so a rule "
                   "that makes the scorer worse fails the build; the held-out set is replaced before the next figures "
                   "are published.",
        "links": [("Try the dashboard", f"{SITE}/job-search-agent/demo/"),
                  ("How the scoring is measured", f"{REPO}/job-search-agent#measured-not-asserted")],
        "skills": ["Evaluation design", "Rules engines", "Python, no dependencies", "Data pipelines", "Recruitment"],
    },
    {
        "slug": "job-search-agent-it",
        "repo": "job-search-agent",
        "lang": "it",
        "translation": "job-search-agent",
        "media": ("jsa", "La dashboard: i ruoli che valgono un'ora, perché uno ha 94, ogni annuncio con il suo verdetto "
                         "e il funnel delle candidature."),
        "tag": "Automazione · Selezione",
        "title": "Quali annunci meritano una candidatura?",
        "as_of": "23 dicembre 2026",
        "client": "Chi cerca lavoro nelle risorse umane in Europa, con più annunci che sere. Le cifre sono misurate "
                  "su un candidato inventato, così si possono pubblicare.",
        "question": "Quali annunci di questa settimana meritano una candidatura, e quanto ci si può fidare di un "
                    "punteggio che lo decide?",
        "did": [
            "Ho raccolto gli annunci dalle API pubbliche di nove sistemi di selezione e da due aggregatori, con ogni "
            "fonte verificata senza rete su una risposta registrata.",
            "Ho dato a ogni annuncio un punteggio per ciascun posizionamento con regole leggibili: prima i requisiti "
            "che escludono (una lingua davvero richiesta, gli anni chiesti, il luogo, il livello, le condizioni), poi "
            "le parole chiave, con ogni punto spiegato.",
            "Ho scritto 160 annunci etichettati candidati, forse o lascia, e ne ho tenuti da parte 30, scritti dopo "
            "l'ultima modifica alle regole, per misurare ogni versione su annunci su cui non è stata tarata.",
            "Ho consegnato una dashboard, CV e lettera che possono citare solo il profilo, e l'installazione in una "
            "riga.",
        ],
        "kpis": [("21 su 30", "annunci di verifica valutati come da etichetta, erano 15 con le prime regole"),
                 ("0 su 12", "annunci da candidatura scartati; tutti tenuti almeno da rileggere"),
                 ("15 su 15", "annunci da inviare abbinati al posizionamento giusto"),
                 ("1.000+", "bacheche aziendali, da 9 API di selezione e 2 aggregatori")],
        "found": [
            "Le prime regole valutavano come una persona metà degli annunci di verifica: 15 su 30. Regole scritte "
            "su annunci etichettati hanno portato il risultato a 20.",
            "La versione successiva ha corretto ogni errore del suo giro e su un nuovo insieme di verifica ha fatto "
            "ancora 21 su 30, come la precedente: le regole frase per frase non generalizzavano più. Il rapporto lo "
            "dice, e cita questa cifra, non il 115 su 130 sugli annunci usati per tararle.",
            "Gli errori rimasti costano poco: tre annunci da lasciare valutati da candidatura, nessun annuncio buono "
            "buttato via. Capire se una lingua è richiesta è la regola più difficile: giusta in 3 casi su 5.",
        ],
        "real": [
            "Le decisioni del candidato come etichette: cosa ha inviato e cosa ha scartato, da 20 decisioni in su.",
            "Una settimana di annunci veri etichettati alla cieca, per misurare il mercato e non casi scritti.",
        ],
        "checked": "Oltre 1.000 test senza rete; la misura gira a ogni modifica, e una regola che peggiora il punteggio "
                   "blocca la build; l'insieme di verifica si sostituisce prima di pubblicare nuove cifre.",
        "links": [("Prova la dashboard", f"{SITE}/job-search-agent/demo/"),
                  ("Come si misura il punteggio (inglese)", f"{REPO}/job-search-agent#measured-not-asserted")],
        "skills": ["Progettare una misura", "Motori di regole", "Python senza dipendenze", "Pipeline di dati",
                   "Selezione del personale"],
    },
]

LABELS = {
    "en": {"kind": "Case study", "all": "All case studies", "client": "Client", "did": "What I did",
           "found": "What it found", "real": "With real data", "checked": "How it is checked.",
           "repo": "The repository", "other": "Italiano",
           "foot": "Synthetic or public data; not legal, pay or investment advice. Figures as published on",
           "role": "HR advisory, people analytics, reward"},
    "it": {"kind": "Caso di studio", "all": "Tutti i casi di studio (inglese)", "client": "Cliente",
           "did": "Cosa ho fatto", "found": "Cosa ha trovato", "real": "Con dati reali",
           "checked": "Come è verificato.", "repo": "Il repository", "other": "English",
           "foot": "Dati sintetici o pubblici; non è consulenza legale, retributiva o finanziaria. Cifre pubblicate il",
           "role": "consulenza HR, people analytics, retribuzioni"},
}

CSS = look.BASE + """
body{font-size:16.5px;line-height:1.5}
.page{max-width:900px;margin:0 auto;padding:0 24px}
main.page{padding-bottom:56px}
.band .page{padding-bottom:34px}
.kind{font-weight:600}
.tag{margin:30px 0 0;font-weight:600}
.band h1{font-size:clamp(30px,4.6vw,42px);margin:6px 0 14px;max-width:none}
.band .q{margin:0;font-size:20px;line-height:1.4;font-weight:600}
.band .lede{color:inherit;font-size:18px}
.client{color:var(--ink-soft);margin:24px 0 20px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin:0 0 26px}
.kpi{border-top:6px solid var(--c);padding-top:10px}
.kpi b{display:block;font-size:26px;line-height:1.15;margin-bottom:4px}
.kpi span{display:block;font-size:15px;line-height:1.35;color:var(--ink-soft)}
.shot{margin:0 0 26px}.shot img{display:block;width:100%;height:auto;border-radius:8px;border:1px solid var(--line)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:32px}
h2{font-size:21px;margin:0 0 8px}
ul{margin:0 0 20px;padding-left:18px}li{margin:0 0 6px}li::marker{color:var(--c)}
.check{background:var(--paper-2);border-radius:8px;padding:14px 16px;margin:4px 0 18px}
.skills{margin:0 0 16px;color:var(--ink-soft)}
.links{display:flex;flex-wrap:wrap;gap:8px 20px;font-weight:600}
.foot{margin:24px 0 0;padding-top:14px;border-top:1px solid var(--line);font-size:15px;color:var(--muted)}
.list{display:grid;gap:30px;margin-top:32px}
.item{display:grid;grid-template-columns:260px 1fr;gap:4px 24px;align-items:start;color:var(--ink)}
.item:hover{text-decoration:none}.item:hover strong{color:var(--accent)}
.item img{display:block;width:100%;height:auto;border-radius:6px}
.item strong{display:block;font-size:22px;line-height:1.2;margin:2px 0 6px}
.item small{font-size:15.5px;color:var(--muted);font-weight:600}
.item span span{color:var(--ink-soft)}
.year{list-style:none;margin:36px 0 26px;padding:0}
.year li{margin:0;position:relative;padding:0 0 30px 50px}
.year li::before{content:"";position:absolute;left:10px;top:12px;bottom:-12px;width:12px;background:var(--c)}
.year li:last-child::before{display:none}
.year li::after{content:"";position:absolute;left:1px;top:1px;width:30px;height:30px;box-sizing:border-box;border-radius:50%;background:var(--paper);border:8px solid var(--c)}
.year a{display:block;color:var(--ink)}.year a:hover{text-decoration:none}.year a:hover strong{color:var(--accent)}
.year strong{display:block;font-size:22px;line-height:1.2;margin:2px 0 4px}
.year small{font-size:15.5px;color:var(--muted);font-weight:600}.year a>span{color:var(--ink-soft)}
@media (max-width:680px){.kpis{grid-template-columns:1fr 1fr}.cols{grid-template-columns:1fr;gap:0}.item{grid-template-columns:1fr;gap:12px}}
@page{size:A4;margin:12mm 13mm}
@media print{body{font-size:12.4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page,main.page{padding:0;max-width:none}
.band{border-radius:6px}.band .page{padding:12px 16px 14px}.band .top{padding-top:0;font-size:12px}.top a,.top nav{min-height:0}
.top .web,.shot{display:none}.tag{margin-top:8px;font-size:12px}.band h1{font-size:25px;margin:2px 0 6px}.band .q{font-size:14.5px}
.client{font-size:12.6px;margin:12px 0}.kpis{margin-bottom:14px;gap:14px}.kpi{border-top-width:4px;padding-top:6px}.kpi b{font-size:18px}.kpi span{font-size:11px}
h2{font-size:14.5px;margin-bottom:5px}li{margin-bottom:4px}ul{margin-bottom:12px}.check{font-size:11.8px;margin-bottom:12px;padding:10px 12px}.skills{margin-bottom:10px}
.foot{margin-top:12px;padding-top:8px;font-size:11px}.links a::after{content:" " attr(href);font-weight:400;color:#5d6670}}
"""


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def shot(c: dict) -> str:
    """The case's loop from media/, on screen only: the PDF stays one page."""
    if not c.get("media"):
        return ""
    name, alt = c["media"]
    return (f'<figure class="shot"><picture><source srcset="../media/{name}.png" media="(prefers-reduced-motion: '
            f'reduce)"><img src="../media/{name}.webp" width="960" height="608" loading="lazy" alt="{esc(alt)}">'
            f'</picture></figure>\n')


def page(c: dict) -> str:
    lang = c.get("lang", "en")
    L = LABELS[lang]
    ul = lambda items: "<ul>" + "".join(f"<li>{esc(x)}</li>" for x in items) + "</ul>"
    kpis = "".join(f'<div class="kpi"><b>{esc(v)}</b><span>{esc(t)}</span></div>' for v, t in c["kpis"])
    links = "".join(f'<a href="{esc(u)}">{esc(t)}</a>' for t, u in
                    [*c["links"], (L["repo"], f"{REPO}/{c['repo']}")])
    other = (f' · <a href="{c["translation"]}.html" hreflang="{"en" if lang == "it" else "it"}">{L["other"]}</a>'
             if c.get("translation") else "")
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(c['title'])} · {L['kind']}</title>
<meta name="description" content="{esc(c['question'])}">
{look.ICON}
<style>{CSS}</style></head>
<body class="l-{look.line_of(c['repo'])}">
<header class="band" style="{look.band_style(c['repo'])}"><div class="page">
<div class="top"><span class="kind">{L['kind']} · Domenico Perroni</span>
<span class="web"><a href="../">Portfolio</a> · <a href="./">{L['all']}</a> · <a href="{c['slug']}.pdf">PDF</a>{other}</span></div>
<p class="tag">{esc(c['tag'])}</p>
<h1>{esc(c['title'])}</h1>
<p class="q">{esc(c['question'])}</p>
</div></header>
<main class="page">
<p class="client"><b>{L['client']}:</b> {esc(c['client'])}</p>
<div class="kpis">{kpis}</div>
{shot(c)}<div class="cols">
<section><h2>{L['did']}</h2>{ul(c['did'])}</section>
<section><h2>{L['found']}</h2>{ul(c['found'])}<h2>{L['real']}</h2>{ul(c['real'])}</section>
</div>
<p class="check"><b>{L['checked']}</b> {esc(c['checked'])}</p>
<p class="skills">{esc(", ".join(c['skills']))}</p>
<div class="links">{links}</div>
<p class="foot">{L['foot']}
{c.get('as_of', AS_OF)}. Domenico Perroni · {L['role']} · Kraków ·
<a href="{SITE}/">d0m3n1c0x.github.io</a></p>
</main></body></html>
"""


NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve".split()


def index() -> str:
    shown = [c for c in CASES if c.get("lang", "en") == "en"]
    count = NUMBERS[len(shown)] if len(shown) < len(NUMBERS) else str(len(shown))
    items = "".join(f'<a class="item" href="{c["slug"]}.html">{look.cover(c["repo"])}<span><small>{esc(c["tag"])}</small>'
                    f'<strong>{esc(c["title"])}</strong><span>{esc(c["question"])}</span></span></a>' for c in shown)
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Case studies · Domenico Perroni</title>
<meta name="description" content="{count.capitalize()} one-page case studies: the question, what was done, what it found.">
<meta property="og:type" content="website">
<meta property="og:title" content="Case studies · Domenico Perroni">
<meta property="og:description" content="{count.capitalize()} client questions, one page each: what was done, what it found and what real data would change.">
<meta property="og:url" content="https://d0m3n1c0x.github.io/cases/">
{look.og("og-cases")}
<meta name="twitter:card" content="summary_large_image">
{look.ICON}
<style>{CSS}</style></head>
<body>
<header class="band"><div class="page">
<div class="top"><nav><a href="../">Portfolio</a><a href="../try/">Try the tools</a><a href="../map/">How the projects connect</a></nav></div>
<h1 style="margin-top:36px">Case studies</h1>
<p class="lede">One page each, in the shape a consulting firm uses: the client's question, what was done, what it
found, and what real data would change. Every page is also a PDF to attach to an application.</p>
</div></header>
<main class="page">
<p class="check" style="margin-top:28px"><b>Read them as one story:</b> <a href="one-organisation.html">one organisation, the questions an HR
year asks</a>, from who leaves to who to hire, and which project answers each.</p>
<div class="list">{items}</div>
</main></body></html>
"""


def pages(pdf: Path) -> int:
    """Pages in a PDF Chrome wrote: one /Type /Page object each."""
    return len(re.findall(rb"/Type\s*/Page[^s]", pdf.read_bytes()))


def print_pdf(pg, path: Path) -> float:
    """A4, one page: if the page runs over, print it again a little smaller, never below 90%. A case study that
    needs more than that has too much text, and the loop says so."""
    for scale in (1.0, 0.98, 0.96, 0.94, 0.92, 0.90):
        pg.pdf(path=str(path), format="A4", print_background=True, scale=scale,
               margin={"top": "12mm", "bottom": "12mm", "left": "13mm", "right": "13mm"})
        if pages(path) == 1:
            return scale
    raise SystemExit(f"{path.name} does not fit one page even at 90%: shorten it")


def main() -> None:
    OUT.mkdir(exist_ok=True)
    (OUT / "index.html").write_text(index(), encoding="utf-8")
    changed = []
    for c in CASES:
        html_path, pdf = OUT / f"{c['slug']}.html", OUT / f"{c['slug']}.pdf"
        text = page(c)
        if (not pdf.exists() or not html_path.exists() or html_path.read_text(encoding="utf-8") != text
                or pages(pdf) != 1):
            changed.append(c)
        html_path.write_text(text, encoding="utf-8")
    # PDFs only for pages that changed: Chrome stamps every PDF with a new date, so an unchanged case keeps its bytes
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), channel=None if os.environ.get("CHROMIUM") else "chrome")
        pg = browser.new_page()
        for c in changed:
            pg.goto((OUT / f"{c['slug']}.html").as_uri())
            pg.emulate_media(media="print", color_scheme="light")
            pg.evaluate("document.fonts.ready")
            scale = print_pdf(pg, OUT / f"{c['slug']}.pdf")
            print(f"{c['slug']}: html + pdf" + (f" (printed at {scale:.0%} to fit one page)" if scale < 1 else ""))
        browser.close()


if __name__ == "__main__":
    main()
