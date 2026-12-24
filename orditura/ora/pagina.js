/** La pagina del costo di un'ora. Nessuna richiesta di rete: quello che si scrive resta nella memoria del browser. */
import { SPESE, FONTI, INPS, INAIL, ASSENZE, ASSENZE_TITOLARE, CONTROLLATE_IL } from './regole.js'
import { conto, numero } from './calcolo.js'

const CASSETTO = 'orditura-ora'
const INDIRIZZO = 'https://d0m3n1c0x.github.io/orditura/ora/'
const T = {
  titolo: ['Quanto ti costa un\'ora di lavoro?', 'What does an hour of work cost you?'],
  sotto: ['Dalla paga in busta al prezzo da chiedere al cliente. Bastano i cedolini e le bollette.', 'From the gross wage to the price to ask your customer. Payslips and bills are all you need.'],
  patti: ['Gratis e senza iscrizione. Quello che scrivi resta su questo dispositivo: non lo riceve nessuno, nemmeno noi.', 'Free, no sign-up. What you write stays on this device: nobody receives it, not even us.'],
  esempio: ['Guarda un esempio', 'See an example'], vuota: ['Cancella tutto', 'Clear everything'],
  persone: ['Chi ci lavora?', 'Who works there?'], personeN: ['Conta anche te, e chi sta solo in ufficio.', 'Include yourself, and anyone who only works in the office.'],
  nome: ['Nome', 'Name'], persona: ['Persona', 'Person'], togli: ['Togli', 'Remove'],
  piuD: ['Aggiungi un dipendente', 'Add an employee'], piuT: ['Aggiungi il titolare', 'Add the owner'], titolare: ['Titolare o socio artigiano', 'Owner or partner'], dipendente: ['Dipendente', 'Employee'],
  meseD: ['Paga lorda al mese (€)', 'Gross monthly pay (€)'], meseT: ['Quanto deve restarti al mese (€)', 'What you want to keep monthly (€)'],
  meseTN: ['Pagati i contributi, prima delle tasse.', 'After social contributions, before tax.'],
  mensilita: ['Mensilità', 'Monthly payments'], ore: ['Ore a settimana', 'Hours a week'],
  vendute: ['Su 8 ore, quante finiscono su un lavoro pagato?', 'Of 8 hours, how many go into paid jobs?'],
  venduteN: ['Togli preventivi, pulizie, attese, viaggi non pagati. Chi sta in ufficio: 0.', 'Leave out quotes, cleaning, waiting, unpaid travel. Office staff: 0.'],
  giorni: ['Giorni pagati e non lavorati in un anno', 'Paid days off work in a year'],
  giorniD: ['Ferie, permessi, festività, malattia e corsi. 62 è la media del ministero per gli operai metalmeccanici.', 'Holidays, leave, public holidays, sickness and training. 62 is the ministry\'s average for metalworkers in Italy.'],
  giorniT: ['36 è una nostra proposta: quattro settimane di ferie, le festività e cinque giorni fra malattia e corsi.', '36 is our suggestion: four weeks of holiday, public holidays and five days for sickness and training.'],
  spese: ['Che cosa paghi ogni mese?', 'What do you pay every month?'], speseN: ['In euro, senza IVA. Se una spesa è annuale, dividila per 12. Non mettere i materiali: quelli si aggiungono al singolo lavoro.', 'In euro, excluding VAT. Divide yearly bills by 12. Leave materials out: they belong to each job.'],
  prezzo: ['Il tuo prezzo', 'Your price'], guadagno: ['Di 100 € incassati, quanti devono restare all\'azienda?', 'Of every €100 earned, how much should the business keep?'],
  guadagnoN: ['Servono per gli imprevisti e per cambiare le macchine.', 'It covers surprises and new machines.'], oggi: ['Quanto fai pagare oggi un\'ora? (€)', 'What do you charge for an hour today? (€)'], oggiN: ['Facoltativo, senza IVA.', 'Optional, excluding VAT.'],
  perc: ['Contributi dei dipendenti', 'Employer contributions'], inps: ['INPS a carico dell\'azienda (%)', 'Social security, employer share (%)'], inail: ['INAIL (%)', 'Accident insurance (%)'],
  percN: ['Sono le percentuali dell\'industria metalmeccanica. Per un artigiano o un altro mestiere cambiano: chiedi le tue al consulente del lavoro.', 'These are the Italian metal industry\'s rates. They differ for small craft firms and other trades: ask your payroll advisor for yours.'],
  esito: ['Il risultato', 'The result'], niente: ['Aggiungi chi ci lavora e la sua paga: il conto compare qui.', 'Add who works there and what they earn: the figures appear here.'],
  nessuna: ['Nessuno ha ore su lavori pagati: così non c\'è un prezzo che basti.', 'Nobody has hours on paid jobs: no price would be enough.'],
  chiedi: ['Un\'ora da chiedere al cliente, senza IVA', 'An hour to charge the customer, excluding VAT'],
  sottoC: ['Sotto questo prezzo ci perdi', 'Below this you lose money'], perOrditura: ['Solo paga e contributi, per ogni ora in officina', 'Pay and contributions only, per hour in the workshop'],
  scala: ['Da dove viene', 'Where it comes from'],
  g: { paga: ['La paga di un\'ora', 'An hour\'s pay'], carico: ['Contributi, tredicesima e TFR', 'Contributions, 13th month, severance'], assenze: ['Ferie, festività e malattia', 'Holidays and sickness'], tempo: ['Ore che nessun cliente paga', 'Hours no customer pays for'], spese: ['Spese dell\'azienda', 'Running costs'], guadagno: ['Quello che resta all\'azienda', 'What the business keeps'] },
  gn: { paga: ['Quello che si legge in busta', 'What the payslip says'], carico: ['Li paghi insieme a ogni ora', 'You pay them with every hour'], assenze: ['Li paghi, ma nessuno è in officina', 'Paid, but nobody is in the workshop'], tempo: ['Preventivi, pulizie, attese, ufficio', 'Quotes, cleaning, waiting, office'], spese: ['Divise per le ore vendute', 'Spread over the hours you sell'], guadagno: ['Imprevisti e macchine nuove', 'Surprises and new machines'] },
  manda: ['Passa il calcolo a un collega', 'Share this calculator'], mandaN: ['Si manda solo il link, non i tuoi numeri.', 'Only the link is shared, not your figures.'], copiato: ['Link copiato', 'Link copied'], stampa: ['Stampa', 'Print'],
  sicuro: ['Cancello tutto quello che hai scritto?', 'Delete everything you wrote?'], si: ['Sì, cancella', 'Yes, delete'], no: ['No, tieni', 'No, keep it'],
  poi: ['E sul prossimo lavoro, quante ore ci vogliono davvero?', 'And the next job: how many hours will it really take?'], poiN: ['Con Orditura ognuno segna le ore dal telefono, e vedi se il prezzo fatto al cliente le copre.', 'With Orditura everyone records hours on the phone, and you see whether the quoted price covers them.'], demo: ['Prova la demo', 'Try the demo'],
  scad: ['Controlla anche le scadenze di sicurezza', 'Check your safety dates too'],
  avviso: ['È una stima per ragionare sui prezzi, non un cedolino. Non conta straordinari, sgravi, tasse sul reddito e regime forfettario. I contributi del titolare sono quelli di un artigiano nel 2026. Numeri controllati il', 'An estimate to think about prices, not a payslip. It leaves out overtime, reliefs, income tax and the flat-rate scheme. The owner\'s contributions are those of an Italian craftsman in 2026. Figures checked on'],
  fonti: ['Fonti', 'Sources'], vedi: ['Vedi il prezzo', 'See the price'], lingua: ['English', 'Italiano'],
  storto: ['Scrivi un numero, per esempio 1.850,50.', 'Enter a number, for example 1850.50.'],
  salvaNo: ['Questo browser non conserva i dati: se chiudi la pagina si perdono.', 'This browser does not keep data: it is lost when you close the page.']
}

const el = (id) => document.getElementById(id)
const e = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const nuovoId = () => 'p' + Math.random().toString(36).slice(2, 10)
const pulito = () => ({ persone: [], spese: {}, guadagno: '10', oggi: '', inps: '', inail: '' })
const chiesta = new URLSearchParams(location.search).get('l')
let lingua = chiesta || (navigator.language?.startsWith('it') ? 'it' : 'en')
let dati = pulito(); let salva = true; let chiedi = false; let guardia

const testo = (x) => typeof x === 'string' ? x.slice(0, 60) : ''
/** Ciò che è in memoria può venire da una versione vecchia: si tiene solo quello che si riconosce. */
function leggi () {
  let v; try { v = JSON.parse(localStorage.getItem(CASSETTO)) } catch { return }
  if (!v || typeof v !== 'object') return
  if (['it', 'en'].includes(v.lingua) && !chiesta) lingua = v.lingua
  for (const k of ['guadagno', 'oggi', 'inps', 'inail']) if (typeof v[k] === 'string') dati[k] = testo(v[k])
  for (const k of Object.keys(SPESE)) if (v.spese?.[k]) dati.spese[k] = testo(v.spese[k])
  dati.persone = (Array.isArray(v.persone) ? v.persone : []).map(p => ({ id: nuovoId(), titolare: !!p?.titolare, ...Object.fromEntries(['nome', 'mese', 'mensilita', 'ore', 'vendute', 'giorni'].map(k => [k, testo(p?.[k])])) }))
}
function scrivi () { try { localStorage.setItem(CASSETTO, JSON.stringify({ ...dati, lingua })) } catch { salva = false } }

const L = (coppia) => coppia[lingua === 'it' ? 0 : 1]
const t = (k) => L(T[k])
const cifra = (n, d = 2) => new Intl.NumberFormat(lingua === 'it' ? 'it-IT' : 'en-GB', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).format(n)
const virgola = (n) => lingua === 'it' ? String(n).replace('.', ',') : String(n)
const dataL = (s) => new Intl.DateTimeFormat(lingua === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z'))

const nuova = (titolare, x = {}) => ({ id: nuovoId(), titolare, nome: '', mese: '', mensilita: '13', ore: titolare ? '45' : '40', vendute: titolare ? '4' : '6.5', giorni: String(titolare ? ASSENZE_TITOLARE : ASSENZE), ...x })

const storto = (v) => v.trim() !== '' && numero(v) === null
function campo (id, etichetta, valore, attr, { nota = '', esempio = '' } = {}) {
  return `<div><label for="${id}">${etichetta}</label><input id="${id}" inputmode="decimal" autocomplete="off" maxlength="14" value="${e(valore)}" placeholder="${esempio}" ${attr} aria-describedby="${id}-e${nota ? ` ${id}-n` : ''}"${storto(valore) ? ' aria-invalid="true"' : ''}>
    <p class="storta" id="${id}-e"${storto(valore) ? '' : ' hidden'}>${t('storto')}</p>${nota ? `<p class="hint" id="${id}-n">${nota}</p>` : ''}</div>`
}
const ORE = Array.from({ length: 17 }, (_, i) => i / 2)

function scheda (p, i) {
  const nome = p.nome || `${t('persona')} ${i + 1}`; const a = (k) => `data-p="${p.id}" data-k="${k}"`
  return `<fieldset class="scheda"><legend class="vh">${e(nome)}</legend>
    <div class="testa"><div><label for="${p.id}-nome">${t('nome')}</label><input id="${p.id}-nome" maxlength="60" autocomplete="off" value="${e(p.nome)}" placeholder="${t('persona')} ${i + 1}" ${a('nome')}></div>
    <button type="button" class="btn ghost" data-via="${p.id}" aria-label="${t('togli')} ${e(nome)}">${t('togli')}</button></div>
    <p class="fa">${t(p.titolare ? 'titolare' : 'dipendente')}</p>
    <div class="coppie">${campo(`${p.id}-mese`, t(p.titolare ? 'meseT' : 'meseD'), p.mese, a('mese'), { esempio: lingua === 'it' ? '1.900' : '1900' })}
      ${p.titolare ? '' : `<div><label for="${p.id}-mens">${t('mensilita')}</label><select id="${p.id}-mens" ${a('mensilita')}>${[12, 13, 14].map(n => `<option ${Number(p.mensilita) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`}
      ${campo(`${p.id}-ore`, t('ore'), p.ore, a('ore'))}</div>
    ${p.titolare ? `<p class="hint">${t('meseTN')}</p>` : ''}
    <div class="coppie"><div><label for="${p.id}-vend">${t('vendute')}</label><select id="${p.id}-vend" ${a('vendute')} aria-describedby="${p.id}-vn">${ORE.map(n => `<option value="${n}" ${Number(p.vendute) === n ? 'selected' : ''}>${virgola(n)}</option>`).join('')}</select><p class="hint" id="${p.id}-vn">${t('venduteN')}</p></div></div>
    <details><summary>${t('giorni')}: <span id="${p.id}-gg">${e(p.giorni)}</span></summary><div class="coppie">${campo(`${p.id}-giorni`, t('giorni'), p.giorni, a('giorni'), { nota: t(p.titolare ? 'giorniT' : 'giorniD') })}</div></details></fieldset>`
}

function calcola () {
  return conto({
    persone: dati.persone.map(p => ({ titolare: p.titolare, mese: numero(p.mese), mensilita: numero(p.mensilita), ore: numero(p.ore), vendute: Number(p.vendute), giorni: numero(p.giorni) })),
    spese: Object.keys(SPESE).map(k => numero(dati.spese[k])), guadagno: numero(dati.guadagno) ?? 0, oggi: numero(dati.oggi),
    inps: numero(dati.inps) ?? INPS, inail: numero(dati.inail) ?? INAIL
  })
}

function risultato () {
  const c = calcola()
  el('salto').hidden = !c
  if (!c) {
    const pronte = dati.persone.some(p => numero(p.mese) > 0)
    el('esito').innerHTML = `<p class="vuoto">${t(pronte && dati.persone.every(p => Number(p.vendute) === 0) ? 'nessuna' : 'niente')}</p>`
    return
  }
  let fin = 0
  const passi = Object.entries(c.gradini).filter(([k, v]) => k === 'paga' || Math.abs(v) >= 0.005)
  const scala = passi.map(([k, v]) => {
    const da = fin; fin += v
    return `<li><b>${L(T.g[k])}</b><span class="q">${k === 'paga' ? '' : '+ '}${cifra(v)}</span><span class="come">${L(T.gn[k])}</span><span class="barra2" aria-hidden="true"><i data-l="${da / c.prezzo * 100}"></i><i data-l="${v / c.prezzo * 100}"></i></span></li>`
  }).join('')
  const s = c.scarto
  const giudizio = !s ? '' : s.ora < 0
    ? `<p class="notice danger">${lingua === 'it' ? `Oggi perdi ${cifra(-s.ora)} per ogni ora venduta: circa ${cifra(-s.anno, 0)} l'anno.` : `Today you lose ${cifra(-s.ora)} on every hour you sell: about ${cifra(-s.anno, 0)} a year.`}</p>`
    : `<p class="notice ok">${lingua === 'it' ? `Oggi copri i costi, e ti restano ${cifra(s.ora)} per ogni ora venduta: circa ${cifra(s.anno, 0)} l'anno.` : `Today you cover your costs and keep ${cifra(s.ora)} on every hour you sell: about ${cifra(s.anno, 0)} a year.`}</p>`
  el('esito').innerHTML = `<div class="prezzone"><p>${t('chiedi')}</p><div class="v">${cifra(c.prezzo)}</div></div>
    <div class="due"><div class="stat"><div class="k">${t('sottoC')}</div><div class="v">${cifra(c.pareggio)}</div></div><div class="stat"><div class="k">${t('perOrditura')}</div><div class="v">${cifra(c.lavoro)}</div></div></div>
    ${c.mancano ? `<p class="notice warn">${lingua === 'it' ? (c.mancano === 1 ? 'Una persona è fuori dal conto: manca la paga o qualche numero non torna.' : `${c.mancano} persone sono fuori dal conto: manca la paga o qualche numero non torna.`) : `${c.mancano === 1 ? 'One person is' : c.mancano + ' people are'} left out: pay is missing or a number looks wrong.`}</p>` : ''}
    ${giudizio}${!c.generali ? `<p class="notice warn">${lingua === 'it' ? 'Mancano le spese dell\'azienda: il prezzo vero è più alto.' : 'Running costs are missing: the real price is higher.'}</p>` : ''}
    <h3>${t('scala')}</h3><ol class="scala">${scala}<li class="fine"><b>${t('prezzo')}</b><span class="q">${cifra(c.prezzo)}</span></li></ol>
    <p class="nota">${lingua === 'it' ? `In un anno vendi circa ${Math.round(c.vendute).toLocaleString('it-IT', { useGrouping: 'always' })} ore.` : `You sell about ${Math.round(c.vendute).toLocaleString('en-GB')} hours a year.`}</p>
    <div class="azioni"><button type="button" class="btn" id="stampa">${t('stampa')}</button></div>`
  // La CSP non lascia scrivere stili nell'HTML: le larghezze si mettono da qui.
  for (const i of el('esito').querySelectorAll('[data-l]')) i.style.width = i.dataset.l + '%'
  el('salto').textContent = `${t('vedi')}: ${cifra(c.prezzo)}`
}

function disegna (fuoco) {
  document.documentElement.lang = lingua; document.title = t('titolo') + ' · Orditura'
  const pieno = dati.persone.length > 0 || Object.values(dati.spese).some(Boolean)
  const aperti = new Set([...document.querySelectorAll('details[open] input')].map(i => i.id))
  el('pagina').innerHTML = `
  <header class="cima"><div class="largo"><div class="barra"><a class="segno" href="../"><img src="../icons/icona-180.png" width="30" height="30" alt=""> Orditura</a>
    <button type="button" class="btn sm" id="lingua" lang="${lingua === 'it' ? 'en' : 'it'}">${t('lingua')}</button></div>
    <h1>${t('titolo')}</h1><p class="sotto">${t('sotto')}</p><p class="patti">${t('patti')}</p>
    <div class="row">${pieno ? '' : `<button type="button" class="btn" id="esempio">${t('esempio')}</button>`}</div></div></header>
  <main class="largo corpo"><div class="domande">${salva ? '' : `<p class="notice warn">${t('salvaNo')}</p>`}
    <section><h2><i>1</i>${t('persone')}</h2><p class="muted">${t('personeN')}</p>${dati.persone.map(scheda).join('')}
      <div class="row"><button type="button" class="btn ${dati.persone.length ? '' : 'primary'}" id="piuD">${t('piuD')}</button><button type="button" class="btn" id="piuT">${t('piuT')}</button></div></section>
    <section><h2><i>2</i>${t('spese')}</h2><p class="muted">${t('speseN')}</p><div class="scheda"><div class="coppie">${Object.entries(SPESE).map(([k, x]) => campo(`s-${k}`, L(x), dati.spese[k] || '', `data-s2="${k}"`)).join('')}</div></div></section>
    <section><h2><i>3</i>${t('prezzo')}</h2><div class="scheda"><div class="coppie">${campo('guadagno', t('guadagno'), dati.guadagno, 'data-d="guadagno"', { nota: t('guadagnoN') })}${campo('oggi', t('oggi'), dati.oggi, 'data-d="oggi"', { nota: t('oggiN') })}</div>
      <details><summary>${t('perc')}</summary><div class="coppie">${campo('inps', t('inps'), dati.inps || virgola(INPS), 'data-d="inps"')}${campo('inail', t('inail'), dati.inail || virgola(INAIL), 'data-d="inail"')}</div><p class="hint">${t('percN')}</p></details></div></section></div>
    <section class="risultato" id="risultato" tabindex="-1" aria-labelledby="ris-t"><h2 id="ris-t">${t('esito')}</h2><div id="esito"></div>
      ${pieno ? (chiedi ? `<div class="notice danger"><p>${t('sicuro')}</p><div class="row"><button type="button" class="btn danger" id="vuota-si">${t('si')}</button><button type="button" class="btn" id="vuota-no">${t('no')}</button></div></div>` : `<button type="button" class="btn ghost" id="vuota">${t('vuota')}</button>`) : ''}</section></main>
  <aside class="poi"><div class="largo"><div><h2>${t('poi')}</h2><p>${t('poiN')}</p></div><a class="btn primary" href="../">${t('demo')}</a></div></aside>
  <footer class="largo piede"><div class="row"><button type="button" class="btn" id="manda">${t('manda')}</button><small>${t('mandaN')}</small></div>
    <p><a class="btn" href="../controllo/?l=${lingua}">${t('scad')}</a></p>
    <p class="tiny">${t('avviso')} ${dataL(CONTROLLATE_IL)}. ${t('fonti')}: ${Object.values(FONTI).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${e(n)}</a>`).join('; ')}.</p></footer>
  <a class="btn primary salto" id="salto" href="#risultato" hidden></a>`
  for (const id of aperti) { const d = el(id)?.closest('details'); if (d) d.open = true }
  risultato()
  guardia?.disconnect()
  guardia = new IntersectionObserver(([x]) => el('salto').classList.toggle('via', x.isIntersecting)); guardia.observe(el('risultato'))
  if (fuoco) el(fuoco)?.focus()
}

let orologio
function di (s) { const v = el('voce'); v.textContent = s; v.classList.add('su'); clearTimeout(orologio); orologio = setTimeout(() => v.classList.remove('su'), 4000) }

const azioni = {
  lingua () { lingua = lingua === 'it' ? 'en' : 'it'; return 'lingua' },
  esempio () {
    dati = { ...pulito(), oggi: '38', persone: [nuova(true, { nome: 'Giorgio', mese: '2500' }), nuova(false, { nome: 'Marco', mese: '2250' }), nuova(false, { nome: 'Samir', mese: '1950' }), nuova(false, { nome: 'Lucia', mese: '1050', ore: '20', vendute: '0' })],
      spese: { affitto: '1400', energia: '650', macchine: '900', furgoni: '480', consumo: '350', assicura: '320', studio: '420', sicurezza: '150', altro: '180' } }
    requestAnimationFrame(() => el('risultato').scrollIntoView({ block: 'start' })); return 'risultato'
  },
  piuD () { const p = nuova(false); dati.persone.push(p); return `${p.id}-nome` },
  piuT () { const p = nuova(true); dati.persone.push(p); return `${p.id}-nome` },
  vuota () { chiedi = true; return 'vuota-no' },
  'vuota-no' () { chiedi = false; return 'vuota' },
  'vuota-si' () { chiedi = false; dati = pulito(); scrollTo(0, 0); return 'esempio' }
}

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return
  if (b.id === 'stampa') return print()
  if (b.id === 'manda') {
    try { if (navigator.share) return await navigator.share({ title: t('titolo'), url: INDIRIZZO }); await navigator.clipboard.writeText(INDIRIZZO); di(t('copiato')) } catch (x) { if (x.name !== 'AbortError') di(INDIRIZZO) }
    return
  }
  let fuoco
  if (azioni[b.id]) fuoco = azioni[b.id]()
  else if (b.dataset.via) { dati.persone = dati.persone.filter(p => p.id !== b.dataset.via); fuoco = 'piuD' } else return
  scrivi(); disegna(fuoco)
})

document.addEventListener('input', (ev) => {
  const x = ev.target; const { p, k, s2, d } = x.dataset
  if (p) dati.persone.find(y => y.id === p)[k] = x.value; else if (s2) dati.spese[s2] = x.value; else if (d) dati[d] = x.value; else return
  if (k === 'giorni') el(`${p}-gg`).textContent = x.value
  // L'errore si dice subito solo se sparisce; quando nasce si aspetta che la persona abbia finito di scrivere.
  if (!storto(x.value)) segna(x)
  scrivi(); risultato()
})
function segna (x) {
  const m = el(`${x.id}-e`); if (!m) return
  const male = storto(x.value); m.hidden = !male; if (male) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid')
}
document.addEventListener('change', (ev) => segna(ev.target))

leggi(); disegna()
