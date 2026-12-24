// The four tests: three tasks each, in Italian and English, and the text a tester sends back.
// `rate` asks whether the task went well. `ask` is the question under it.

const S = "https://d0m3n1c0x.github.io";

export const TESTS = {
  excel: {
    line: "tools", name: "Excel Twin", minutes: 15,
    url: { it: `${S}/excel-twin/tool/?lang=it`, en: `${S}/excel-twin/tool/?lang=en` },
    it: {
      lead: "Uno strumento per chi lavora con i fogli Excel. Che cosa fa di preciso, ce lo dici tu: è la prima domanda.",
      need: ["Un computer", "Un tuo foglio Excel con qualche formula"],
      tasks: [
        { goal: "Guarda la prima schermata per dieci secondi", help: "Poi torna qui, senza rileggere.", ask: "Che cosa fa questo strumento? Scrivilo con parole tue." },
        { goal: "Trova l'errore nel cedolino di esempio", help: "Nell'elenco degli esempi scegli «Un piccolo cedolino con una formula sbagliata» e apri l'esempio.", rate: true, ask: "In quale cella è l'errore, e perché è un errore?" },
        { goal: "Prova con un tuo foglio", help: "Il file resta sul tuo computer: la pagina lo legge e non lo manda a nessuno. Se è un foglio di lavoro, usalo solo se puoi.", rate: true, ask: "Quante segnalazioni ti ha dato? Ce n'era una giusta, o una sbagliata? Non copiare qui i tuoi dati." },
      ],
      extra: "Quando ti capiterebbe di usarlo davvero?",
    },
    en: {
      lead: "A tool for people who work with Excel sheets. What it does exactly is for you to tell us: that is the first question.",
      need: ["A computer", "An Excel sheet of yours with a few formulas"],
      tasks: [
        { goal: "Look at the first screen for ten seconds", help: "Then come back here, without reading it again.", ask: "What does this tool do? Say it in your own words." },
        { goal: "Find the mistake in the example payroll", help: "In the list of examples choose “A small payroll with one formula typed wrong” and open the example.", rate: true, ask: "Which cell is wrong, and why is it a mistake?" },
        { goal: "Try it on a sheet of yours", help: "The file stays on your computer: the page reads it and sends it to nobody. If it is a work file, use it only if you are allowed to.", rate: true, ask: "How many cells did it flag? Was one of them right, or wrong? Do not copy your data here." },
      ],
      extra: "When would you really use it?",
    },
  },
  hr: {
    line: "people", name: "Strumenti HR", nameEn: "HR tools", minutes: 20,
    url: { it: `${S}/staff/?lang=it`, en: `${S}/staff/?lang=en` },
    it: {
      lead: "L'azienda carica l'elenco del personale una volta sola. Budget, divario retributivo e gli altri strumenti lo ritrovano, sempre sul suo computer.",
      need: ["Un computer", "Nessun file: c'è un'azienda inventata"],
      tasks: [
        { goal: "Carica l'azienda di esempio e tienila sul dispositivo", help: "Ti chiede una password: inventane una e ricordala, ti serve fra poco.", rate: true, ask: "Hai capito dove finisce l'elenco e chi può leggerlo?" },
        { goal: "Scopri quanto è grande il divario di paga in Italia", help: "Dalla stessa pagina apri «Divario retributivo» e usa l'elenco che hai appena tenuto.", rate: true, ask: "Che percentuale hai trovato, e quando va comunicata la prima volta?" },
        { goal: "Aggiungi una persona al budget dell'anno prossimo", help: "Torna alla pagina di partenza e apri «Budget del personale».", rate: true, ask: "Quanto costa in più quella persona? Dove hai dovuto cercare?" },
      ],
      extra: "Quali colonne ha l'elenco del personale che usi tu? Scrivi solo i titoli, nessun dato.",
    },
    en: {
      lead: "A company loads its staff list once. Budget, pay gap and the other tools find it again, always on the company's own computer.",
      need: ["A computer", "No file: there is an invented company"],
      tasks: [
        { goal: "Load the sample company and keep it on this device", help: "It asks for a password: make one up and remember it, you need it in a moment.", rate: true, ask: "Did you understand where the list goes and who can read it?" },
        { goal: "Find out how large the pay gap is in Italy", help: "From the same page open “Pay gap” and use the list you have just kept.", rate: true, ask: "What percentage did you find, and when must it first be reported?" },
        { goal: "Add one person to next year's budget", help: "Go back to the first page and open “People budget”.", rate: true, ask: "How much more does that person cost? Where did you have to look?" },
      ],
      extra: "Which columns does the staff list you use have? Write the headings only, no data.",
    },
  },
  orditura: {
    line: "budget", name: "Orditura", minutes: 10,
    url: { it: `${S}/orditura/`, en: `${S}/orditura/` },
    it: {
      lead: "Ferie, scadenze e ore di lavoro per officine e piccole aziende. Dentro trovi un'officina inventata, da guardare con gli occhi di chi ci lavora.",
      need: ["Il telefono", "Nessuna iscrizione"],
      tasks: [
        { goal: "Chiedi un giorno di ferie e fallo approvare", help: "Chiedilo come Samir, operaio. Poi rispondi come Giorgio, il titolare.", rate: true, ask: "C'è stato un momento in cui non sapevi dove toccare?" },
        { goal: "Scopri chi ha la visita medica scaduta e sistemala", help: "Sei Giorgio, il titolare.", rate: true, ask: "Chi era? Che cosa ti aspettavi che succedesse dopo?" },
        { goal: "Scopri quanto resta a Giorgio sulla passerella in acciaio", help: "Parti da «Segna le ore su un lavoro».", rate: true, ask: "Che cifra hai trovato? Ti fideresti di quel conto?" },
      ],
      extra: "Conosci un'azienda a cui servirebbe? Scrivi solo che lavoro fa e in quanti sono, senza nomi.",
    },
    en: {
      lead: "Holidays, deadlines and hours for workshops and small companies. Inside is an invented workshop, to see through the eyes of the people in it.",
      need: ["Your phone", "No sign-up", "Press English at the top"],
      tasks: [
        { goal: "Ask for a day off and get it approved", help: "Ask as Samir, a worker. Then answer as Giorgio, the owner.", rate: true, ask: "Was there a moment when you did not know where to tap?" },
        { goal: "Find out whose medical check is overdue and sort it out", help: "You are Giorgio, the owner.", rate: true, ask: "Who was it? What did you expect to happen next?" },
        { goal: "Find out how much Giorgio keeps on the job “Passerella in acciaio”", help: "Start from “Record hours on a job”.", rate: true, ask: "What figure did you find? Would you trust it?" },
      ],
      extra: "Do you know a company that needs this? Write only what it does and how many people it has, no names.",
    },
  },
  abroadway: {
    line: "hiring", name: "Abroadway", minutes: 15,
    url: { it: `${S}/job-search-agent/`, en: `${S}/job-search-agent/index.en` },
    it: {
      lead: "Offerte di lavoro vere in tutta Europa, messe in ordine secondo il tuo CV, con il valore dello stipendio rispetto all'Italia.",
      need: ["Telefono o computer", "Il tuo CV in PDF o Word"],
      tasks: [
        { goal: "Trova un'offerta a cui ti candideresti davvero", help: "Parti dal tuo CV. Lo legge il browser: non viene mandato a nessuno.", rate: true, ask: "Fra le prime dieci, quante fanno per te? Che cosa non c'entrava?" },
        { goal: "Scopri in quale Paese ti conviene andare col tuo lavoro", help: "Cerca «Dove ti conviene andare».", rate: true, ask: "Che Paese ti ha detto? Ci credi?" },
        { goal: "Salva tre offerte, chiudi tutto e ritrovale", help: "Riapri la pagina dallo stesso telefono o computer.", rate: true, ask: "Le hai ritrovate subito? Dove le hai cercate per prima cosa?" },
      ],
      extra: "Che cosa manca perché tu lo riapra la settimana prossima?",
    },
    en: {
      lead: "Real jobs across Europe, ranked against your CV, with what each salary is worth compared with Italy.",
      need: ["Phone or computer", "Your CV as PDF or Word"],
      tasks: [
        { goal: "Find a job you would really apply for", help: "Start from your CV. The browser reads it: it is sent to nobody.", rate: true, ask: "Of the first ten, how many suit you? What did not belong?" },
        { goal: "Find out which country is worth moving to for your job", help: "Look for the page that compares countries.", rate: true, ask: "Which country did it name? Do you believe it?" },
        { goal: "Save three jobs, close everything and find them again", help: "Open the page again on the same phone or computer.", rate: true, ask: "Did you find them straight away? Where did you look first?" },
      ],
      extra: "What is missing for you to open it again next week?",
    },
  },
};

export const TEXT = {
  it: {
    home: "Le prove", language: "Lingua", pick: "Tre cose da provare, poche domande",
    pickLead: "Scegli lo strumento che Domenico ti ha chiesto di provare. Stiamo mettendo alla prova lo strumento, non te: se qualcosa non riesce, è proprio quello che ci serve sapere.",
    minutes: "{n} minuti", title: "Prova {name}", open: "Apri {name}", newTab: "si apre in un'altra scheda",
    rateQ: "Com'è andata?", rate: ["Subito", "Con fatica", "Non ce l'ho fatta"],
    endT: "Per finire", deviceQ: "Da dove hai provato?", device: ["Telefono", "Computer", "Tutti e due"],
    change: "Qual è la prima cosa che cambieresti?", who: "Il tuo nome (facoltativo)",
    sendT: "Manda le risposte a Domenico", sendHelp: "Questa pagina non spedisce niente da sola. Le risposte sono qui sotto: mandale nella chat in cui hai ricevuto il link.",
    share: "Condividi", copy: "Copia le risposte", copied: "Copiate. Ora incollale nella chat.", copyFail: "La copia non è riuscita: tieni premuto sul testo qui sotto e copialo.",
    preview: "Quello che stai per mandare", clear: "Cancella le risposte da questo dispositivo", cleared: "Cancellate.",
    kept: "Le risposte restano su questo dispositivo finché non le mandi tu. Puoi chiudere la pagina e riprendere dopo.",
    empty: "Rispondi ad almeno una domanda e qui compare il testo da mandare.", none: "(nessuna risposta)", report: "Prova di {name}",
  },
  en: {
    home: "All tests", language: "Language", pick: "Three things to try, a few questions",
    pickLead: "Choose the tool Domenico asked you to try. We are testing the tool, not you: if something does not work, that is exactly what we need to know.",
    minutes: "{n} minutes", title: "Try {name}", open: "Open {name}", newTab: "opens in another tab",
    rateQ: "How did it go?", rate: ["Right away", "With effort", "I could not do it"],
    endT: "To finish", deviceQ: "What did you use?", device: ["Phone", "Computer", "Both"],
    change: "What is the first thing you would change?", who: "Your name (optional)",
    sendT: "Send your answers to Domenico", sendHelp: "This page sends nothing by itself. Your answers are below: send them in the chat where you got the link.",
    share: "Share", copy: "Copy the answers", copied: "Copied. Now paste them in the chat.", copyFail: "Copying did not work: press and hold the text below and copy it.",
    preview: "What you are about to send", clear: "Delete the answers from this device", cleared: "Deleted.",
    kept: "Your answers stay on this device until you send them. You can close the page and carry on later.",
    empty: "Answer at least one question and the text to send appears here.", none: "(no answer)", report: "Test of {name}",
  },
};

export const nameOf = (test, lang) => (lang === "en" && test.nameEn) || test.name;

const filled = (v) => String(v ?? "").trim();
export const taskDone = (task, a, i) => Boolean(filled(a[`t${i}`]) || (task.rate && a[`r${i}`] !== undefined));
export const isEmpty = (a) => !Object.values(a).some((v) => filled(v));

/** The plain text a tester sends: every question with its answer, so it reads on its own in a chat. */
export function report(id, lang, a, day) {
  const test = TESTS[id], x = TEXT[lang], c = test[lang];
  const out = [`${x.report.replace("{name}", nameOf(test, lang))} · ${day}`];
  if (filled(a.who)) out.push(filled(a.who));
  c.tasks.forEach((task, i) => {
    out.push("", `${i + 1}. ${task.goal}`);
    if (task.rate) out.push(`${x.rateQ} ${x.rate[a[`r${i}`]] ?? x.none}`);
    out.push(task.ask, `> ${filled(a[`t${i}`]) || x.none}`);
  });
  out.push("", c.extra, `> ${filled(a.extra) || x.none}`, "", x.change, `> ${filled(a.change) || x.none}`,
    "", `${x.deviceQ} ${x.device[a.device] ?? x.none}`);
  return out.join("\n");
}
