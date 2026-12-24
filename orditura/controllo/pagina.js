/** La pagina del controllo. Nessuna richiesta di rete: quello che si scrive resta nella memoria del browser. */
import { PERSONALI, AZIENDALI, MESTIERI, CONTROLLATE_IL } from './regole.js'
import { elenco, calendario, giorniFra, piuMesi } from './calcolo.js'

const CASSETTO = 'orditura-controllo'
const INDIRIZZO = 'https://d0m3n1c0x.github.io/orditura/controllo/'
const T = {
  titolo: ['Che cosa è scaduto nella tua officina?', 'What has expired in your workshop?'],
  sotto: ['Corsi, visite mediche, estintori e macchine. Scrivi chi lavora da te e lo vedi subito.', 'Training, health checks, extinguishers and machines. List who works for you and see it at once.'],
  patti: ['Gratis e senza iscrizione. Quello che scrivi resta su questo dispositivo: non lo riceve nessuno, nemmeno noi.', 'Free, no sign-up. What you write stays on this device: nobody receives it, not even us.'],
  esempio: ['Guarda un esempio', 'See an example'], vuota: ['Cancella tutto', 'Clear everything'],
  mestiere: ['Che lavoro fate?', 'What do you do?'], persone: ['Chi ci lavora?', 'Who works there?'],
  personeN: ['Conta anche te. Basta il nome o le iniziali.', 'Include yourself. A first name or initials will do.'],
  nome: ['Nome', 'Name'], persona: ['Persona', 'Person'], incarichi: ['Che cosa fa in più?', 'Any extra duties?'],
  aggiungi: ['Aggiungi una persona', 'Add a person'], togli: ['Togli', 'Remove'],
  mai: ['Mai fatto', 'Never done'], ogni: ['Ogni quanto', 'How often'],
  azienda: ['Che cosa c\'è in azienda?', 'What is on site?'], aziendaN: ['Le date sono sui cartellini e sui verbali.', 'Dates are on the tags and reports.'],
  aggM: ['Aggiungi', 'Add'], esito: ['Il risultato', 'The result'],
  daFare: ['Da fare subito', 'Do now'], cercare: ['Data da cercare', 'Date to find'], arrivo: ['Nei prossimi 90 giorni', 'In the next 90 days'], posto: ['A posto', 'In order'],
  niente: ['Aggiungi una persona e qui compare che cosa controllare.', 'Add a person and what to check appears here.'],
  tuttoOk: ['Tutto a posto. Mettilo in calendario, così resta così.', 'All in order. Put it in your calendar to keep it that way.'],
  cal: ['Mettile in calendario', 'Add to calendar'], calN: ['Con un avviso un mese prima e uno una settimana prima.', 'With a reminder a month and a week before.'],
  stampa: ['Stampa', 'Print'], manda: ['Passa il controllo a un collega', 'Share this check'], mandaN: ['Si manda solo il link, non i tuoi dati.', 'Only the link is shared, not your data.'],
  copiato: ['Link copiato', 'Link copied'], scaricato: ['Calendario scaricato: aprilo per aggiungere le scadenze', 'Calendar downloaded: open it to add the dates'],
  sicuro: ['Cancello tutto quello che hai scritto?', 'Delete everything you wrote?'], si: ['Sì, cancella', 'Yes, delete'], no: ['No, tieni', 'No, keep it'],
  poi: ['Vuoi che se ne ricordi qualcun altro?', 'Want someone else to remember?'],
  poiN: ['Orditura tiene le scadenze insieme a ferie, turni e documenti, e avvisa la persona giusta prima che sia tardi.', 'Orditura keeps these dates with leave, shifts and documents, and warns the right person in time.'],
  demo: ['Prova la demo', 'Try the demo'],
  ora: ['Calcola anche quanto ti costa un\'ora di lavoro', 'Work out what an hour of work costs you'],
  avviso: ['È un promemoria, non una consulenza. Che cosa serve davvero lo decidono il tuo RSPP e il medico competente. Regole controllate il', 'This is a reminder, not advice. Your safety officer and company doctor decide what is really needed. Italian rules, checked on'],
  perche: ['Perché', 'Why'], vedi: ['Vedi il risultato', 'See the result'], lingua: ['English', 'Italiano'],
  scad: ['Scaduto da', 'Expired'], oggi: ['Scade oggi', 'Due today'], entroIl: ['Entro il', 'By'], maiFatto: ['Mai fatto', 'Never done'], manca: ['Manca la data', 'Date missing'],
  futura: ['Questa data è nel futuro: scrivi quella dell\'ultima volta.', 'That date is in the future: enter the last time it was done.'],
  salvaNo: ['Questo browser non conserva i dati: se chiudi la pagina si perdono.', 'This browser does not keep data: it is lost when you close the page.']
}

const el = (id) => document.getElementById(id)
const e = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const nuovoId = () => Math.random().toString(36).slice(2, 10)

const pulito = () => ({ persone: [], azienda: [], mestiere: '' })
let lingua = new URLSearchParams(location.search).get('l') || (navigator.language?.startsWith('it') ? 'it' : 'en')
let dati = pulito(); let guardia; let salva = true; let chiedi = false

/** Ciò che è in memoria può venire da una versione vecchia: si tiene solo quello che si riconosce. */
function leggi () {
  let v; try { v = JSON.parse(localStorage.getItem(CASSETTO)) } catch { return }
  if (!v || typeof v !== 'object') return
  if (v.lingua && !new URLSearchParams(location.search).get('l')) lingua = v.lingua
  const voce = (x) => ({ data: String(x?.data || ''), mai: !!x?.mai, mesi: Number(x?.mesi) || undefined })
  dati = {
    mestiere: MESTIERI[v.mestiere] ? v.mestiere : '',
    persone: (Array.isArray(v.persone) ? v.persone : []).map(p => ({ id: String(p.id || nuovoId()), nome: String(p.nome || ''),
      voci: Object.fromEntries(Object.entries(p.voci || {}).filter(([k]) => PERSONALI[k]).map(([k, x]) => [k, voce(x)])) })),
    azienda: (Array.isArray(v.azienda) ? v.azienda : []).filter(m => AZIENDALI[m.tipo]).map(m => ({ id: String(m.id || nuovoId()), tipo: m.tipo, nome: String(m.nome || ''), ...voce(m) }))
  }
}
function scrivi () { try { localStorage.setItem(CASSETTO, JSON.stringify({ ...dati, lingua })) } catch { salva = false } }

const L = (coppia) => coppia[lingua === 'it' ? 0 : 1]
const t = (k) => L(T[k])
const dataL = (s) => new Intl.DateTimeFormat(lingua === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z'))
const ognuno = (m) => lingua === 'it' ? (m === 12 ? 'Ogni anno' : m % 12 ? `Ogni ${m} mesi` : `Ogni ${m / 12} anni`) : (m === 12 ? 'Every year' : m % 12 ? `Every ${m} months` : `Every ${m / 12} years`)
function daQuanto (g) {
  const [n, u] = g >= 730 ? [Math.floor(g / 365), 0] : g >= 60 ? [Math.floor(g / 30.4), 1] : [g, 2]
  const nomi = lingua === 'it' ? [['anno', 'anni'], ['mese', 'mesi'], ['giorno', 'giorni']] : [['year', 'years'], ['month', 'months'], ['day', 'days']]
  const s = `${n} ${nomi[u][n === 1 ? 0 : 1]}`
  return lingua === 'it' ? `${t('scad')} ${s}` : `${t('scad')} ${s} ago`
}

const nuovaPersona = (nome = '', extra = {}) => ({ id: nuovoId(), nome, voci: { corso: { data: '' }, visita: { data: '' }, ...extra } })
const cosa = (tipo, nome) => ({ id: nuovoId(), tipo, nome, data: '' })

function campo (r, v, id, dove, titolo = true) {
  const futura = v.data > oggi()
  return `<div class="campo">${titolo ? `<div class="chi">${e(L(r.nome))}</div>` : ''}
    <div class="riga"><div><label for="${id}-d">${e(L(r.data))}</label><input type="date" id="${id}-d" max="${oggi()}" min="1970-01-01" value="${e(v.data)}" ${v.mai ? 'disabled' : ''} data-campo="data" ${dove}></div>
    ${r.scelte ? `<div><label for="${id}-m">${t('ogni')}</label><select id="${id}-m" data-campo="mesi" ${dove}>${r.scelte.map(m => `<option value="${m}" ${(v.mesi || r.mesi) === m ? 'selected' : ''}>${ognuno(m)}</option>`).join('')}</select></div>` : ''}
    <label class="spunta"><input type="checkbox" id="${id}-n" data-campo="mai" ${v.mai ? 'checked' : ''} ${dove}> ${t('mai')}</label></div>
    ${futura && !v.mai ? `<p class="storta">${t('futura')}</p>` : ''}</div>`
}

const chip = (id, su, testo, attr) => `<button type="button" class="chip" id="${id}" aria-pressed="${su}" ${attr}>${e(testo)}</button>`

function scheda (p, i) {
  const titolo = p.nome || `${t('persona')} ${i + 1}`
  return `<fieldset class="scheda"><legend class="vh">${e(titolo)}</legend>
    <div class="testa"><div><label for="${p.id}-nome">${t('nome')}</label><input id="${p.id}-nome" maxlength="60" autocomplete="off" value="${e(p.nome)}" placeholder="${t('persona')} ${i + 1}" data-nome="${p.id}"></div>
    <button type="button" class="btn ghost" data-via="${p.id}" aria-label="${t('togli')} ${e(titolo)}">${t('togli')}</button></div>
    <p class="domanda" id="${p.id}-q">${t('incarichi')}</p><div class="chips" role="group" aria-labelledby="${p.id}-q">
    ${Object.entries(PERSONALI).filter(([, r]) => r.chip).map(([k, r]) => chip(`${p.id}-c-${k}`, !!p.voci[k], L(r.chip), `data-chip="${k}" data-p="${p.id}"`)).join('')}</div>
    ${Object.entries(PERSONALI).filter(([k]) => p.voci[k]).map(([k, r]) => campo(r, p.voci[k], `${p.id}-${k}`, `data-p="${p.id}" data-k="${k}"`)).join('')}</fieldset>`
}

function schedaCosa (m) {
  const r = AZIENDALI[m.tipo]; const nome = m.nome || L(r.nome)
  return `<fieldset class="scheda"><legend class="vh">${e(nome)}</legend>
    <div class="testa">${m.tipo === 'estintori' ? `<h3>${e(nome)}</h3>` : `<div><label for="${m.id}-nome">${t('nome')}</label><input id="${m.id}-nome" maxlength="60" autocomplete="off" value="${e(m.nome)}" placeholder="${e(L(r.nome))}" data-nome="${m.id}"></div>`}
    <button type="button" class="btn ghost" data-via="${m.id}" aria-label="${t('togli')} ${e(nome)}">${t('togli')}</button></div>
    ${campo(r, m, m.id, `data-m="${m.id}"`, m.tipo !== 'estintori')}</fieldset>`
}

const quando = (r) => r.stato === 'scaduta' ? daQuanto(giorniFra(r.entro, oggi())) : r.stato === 'cerca' ? t('manca') : r.entro === oggi() ? t('oggi') : r.entro ? `${t('entroIl')} ${dataL(r.entro)}` : t('maiFatto')

function riga (r) {
  const urgente = r.stato === 'scaduta' || r.stato === 'mai'
  return `<li class="${urgente ? 'rosso' : r.stato === 'ok' ? 'verde' : 'giallo'}"><b>${e(r.cosa || L(r.regola.nome))}</b>${r.chi !== undefined ? `<span class="di">${e(r.chi || t('persona'))}</span>` : ''}
    <span class="quando">${quando(r)}</span>${r.mai ? `<span class="nota">${e(L(r.regola.mai))}</span>` : ''}
    <details><summary>${t('perche')}</summary><p>${e(L(r.regola.perche))} <a href="${r.regola.fonte[1]}" target="_blank" rel="noopener">${e(r.regola.fonte[0])}</a></p></details></li>`
}

function risultato () {
  const righe = elenco(conNomi(), oggi())
  const g = (stati) => righe.filter(r => stati.includes(r.stato))
  const [fare, cerca, presto, ok] = [g(['scaduta', 'mai']), g(['cerca']), g(['presto']), g(['ok'])]
  const blocco = (k, l) => l.length ? `<h3>${t(k)}</h3><ul class="righe">${l.map(riga).join('')}</ul>` : ''
  el('esito').innerHTML = !righe.length ? `<p class="vuoto">${t('niente')}</p>` : `
    <div class="conti"><div class="stat ${fare.length ? 'danger' : ''}"><div class="v">${fare.length}</div><div class="k">${t('daFare')}</div></div>
    <div class="stat ${cerca.length + presto.length ? 'alert' : ''}"><div class="v">${cerca.length + presto.length}</div><div class="k">${lingua === 'it' ? 'Da guardare' : 'To look at'}</div></div>
    <div class="stat bene"><div class="v">${ok.length}</div><div class="k">${t('posto')}</div></div></div>
    ${ok.length === righe.length ? `<p class="notice ok">${t('tuttoOk')}</p>` : ''}
    ${blocco('daFare', fare)}${blocco('cercare', cerca)}${blocco('arrivo', presto)}${blocco('posto', ok)}
    <div class="azioni">${righe.some(r => r.entro >= oggi()) ? `<button type="button" class="btn primary" id="cal">${t('cal')}</button><small>${t('calN')}</small>` : ''}
    <button type="button" class="btn" id="stampa">${t('stampa')}</button></div>`
  el('salto').hidden = !righe.length
  el('salto').textContent = `${t('vedi')}: ${fare.length} ${t('daFare').toLowerCase()}`
}

/** Chi non ha ancora un nome si chiama «Persona 2», nel risultato come nella scheda. */
const conNomi = () => ({ ...dati, persone: dati.persone.map((p, i) => ({ ...p, nome: p.nome || `${t('persona')} ${i + 1}` })) })

function disegna (fuoco) {
  document.documentElement.lang = lingua; document.title = t('titolo') + ' · Orditura'
  const pieno = dati.persone.length + dati.azienda.length > 0
  el('pagina').innerHTML = `
  <header class="cima"><div class="largo"><div class="barra"><a class="segno" href="../"><img src="../icons/icona-180.png" width="30" height="30" alt=""> Orditura</a>
    <button type="button" class="btn sm" id="lingua" lang="${lingua === 'it' ? 'en' : 'it'}">${t('lingua')}</button></div>
    <h1>${t('titolo')}</h1><p class="sotto">${t('sotto')}</p><p class="patti">${t('patti')}</p>
    <div class="row">${pieno ? '' : `<button type="button" class="btn" id="esempio">${t('esempio')}</button>`}</div></div></header>
  <main class="largo corpo"><div class="domande">
    ${salva ? '' : `<p class="notice warn">${t('salvaNo')}</p>`}
    <section><h2><i>1</i>${t('mestiere')}</h2><div class="chips" role="group" aria-label="${t('mestiere')}">${Object.entries(MESTIERI).map(([k, m]) => chip(`m-${k}`, dati.mestiere === k, L(m.nome), `data-mestiere="${k}"`)).join('')}</div></section>
    <section><h2><i>2</i>${t('persone')}</h2><p class="muted">${t('personeN')}</p>${dati.persone.map(scheda).join('')}
      <button type="button" class="btn ${dati.persone.length ? '' : 'primary'}" id="piu">${t('aggiungi')}</button></section>
    <section><h2><i>3</i>${t('azienda')}</h2><p class="muted">${t('aziendaN')}</p>${dati.azienda.map(schedaCosa).join('')}
      <div class="chips" role="group" aria-label="${t('aggM')}">${Object.entries(AZIENDALI).filter(([k]) => k !== 'estintori' || !dati.azienda.some(m => m.tipo === k)).map(([k, r]) => `<button type="button" class="chip piu" id="a-${k}" data-cosa="${k}">+ ${e(L(r.nome))}</button>`).join('')}</div></section>
    </div>
    <section class="risultato" id="risultato" tabindex="-1" aria-labelledby="ris-t"><h2 id="ris-t">${t('esito')}</h2><div id="esito"></div>
      ${pieno ? (chiedi ? `<div class="notice danger"><p>${t('sicuro')}</p><div class="row"><button type="button" class="btn danger" id="vuota-si">${t('si')}</button><button type="button" class="btn" id="vuota-no">${t('no')}</button></div></div>` : `<button type="button" class="btn ghost" id="vuota">${t('vuota')}</button>`) : ''}</section></main>
  <aside class="poi"><div class="largo"><div><h2>${t('poi')}</h2><p>${t('poiN')}</p></div><a class="btn primary" href="../">${t('demo')}</a></div></aside>
  <footer class="largo piede"><div class="row"><button type="button" class="btn" id="manda">${t('manda')}</button><small>${t('mandaN')}</small></div>
    <p><a class="btn" href="../ora/?l=${lingua}">${t('ora')}</a></p>
    <p class="tiny">${t('avviso')} ${dataL(CONTROLLATE_IL)}.</p></footer>
  <a class="btn primary salto" id="salto" href="#risultato" hidden></a>`
  risultato()
  // Il pulsante in basso serve finché il risultato non si vede.
  guardia?.disconnect()
  guardia = new IntersectionObserver(([x]) => el('salto').classList.toggle('via', x.isIntersecting)); guardia.observe(el('risultato'))
  if (fuoco) el(fuoco)?.focus()
}

function esempio () {
  const fa = (mesi) => piuMesi(oggi(), -mesi)
  const p = (nome, voci) => ({ id: nuovoId(), nome, voci })
  dati = {
    mestiere: 'metallo',
    persone: [
      p('Giorgio', { titolare: { mai: true, data: '' }, incendio: { data: fa(58) } }),
      p('Samir', { corso: { data: fa(31) }, visita: { data: fa(13) }, mezzi: { data: fa(22) } }),
      p('Elena', { corso: { data: '' }, visita: { data: fa(4) }, soccorso: { data: fa(39) } })],
    azienda: [{ ...cosa('estintori', ''), data: fa(4) }, { ...cosa('gru', L(['Carroponte', 'Overhead crane'])), data: fa(9), mesi: 12 }]
  }
}

function scarica (nome, tipo, contenuto) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenuto], { type: tipo })); a.download = nome
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
let orologio
function di (s) { const v = el('voce'); v.textContent = s; v.classList.add('su'); clearTimeout(orologio); orologio = setTimeout(() => v.classList.remove('su'), 4000) }

const azioni = {
  lingua () {
    const coppie = Object.values(MESTIERI).flatMap(m => m.macchine.map(x => x[1]))
    lingua = lingua === 'it' ? 'en' : 'it'
    // I nomi proposti da noi cambiano lingua, quelli scritti da chi usa la pagina no.
    for (const m of dati.azienda) m.nome = L(coppie.find(c => c.includes(m.nome)) || [m.nome, m.nome])
    return 'lingua'
  },
  esempio () { esempio(); requestAnimationFrame(() => el('risultato').scrollIntoView({ block: 'start' })); return 'risultato' },
  piu () { const p = nuovaPersona(); dati.persone.push(p); return `${p.id}-nome` },
  vuota () { chiedi = true; return 'vuota-no' },
  'vuota-no' () { chiedi = false; return 'vuota' },
  'vuota-si' () { chiedi = false; dati = pulito(); scrollTo(0, 0); return 'esempio' }
}

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return
  const d = b.dataset; let fuoco
  if (b.id === 'stampa') return print()
  if (b.id === 'cal') {
    const eventi = elenco(conNomi(), oggi()).filter(r => r.entro >= oggi()).map(r => ({ id: r.id, giorno: r.entro, titolo: [r.cosa || L(r.regola.nome), r.chi].filter(Boolean).join(': '), nota: `${L(r.regola.perche)} ${r.regola.fonte[0]}` }))
    scarica(lingua === 'it' ? 'scadenze-sicurezza.ics' : 'safety-dates.ics', 'text/calendar', calendario(eventi, new Date()))
    return di(t('scaricato'))
  }
  if (b.id === 'manda') {
    try { if (navigator.share) return await navigator.share({ title: t('titolo'), url: INDIRIZZO }); await navigator.clipboard.writeText(INDIRIZZO); di(t('copiato')) } catch (x) { if (x.name !== 'AbortError') di(INDIRIZZO) }
    return
  }
  if (azioni[b.id]) fuoco = azioni[b.id]()
  else if (d.mestiere) {
    dati.mestiere = d.mestiere; fuoco = b.id
    // Cambiando mestiere si tolgono solo le proposte che nessuno ha ancora toccato.
    dati.azienda = dati.azienda.filter(m => !m.proposta || m.data || m.mai)
    if (!dati.azienda.some(m => m.tipo === 'estintori')) dati.azienda.unshift(cosa('estintori', ''))
    for (const [tipo, nome] of MESTIERI[d.mestiere].macchine) if (!dati.azienda.some(m => m.nome === L(nome))) dati.azienda.push({ ...cosa(tipo, L(nome)), proposta: true })
    if (!dati.persone.length) dati.persone.push(nuovaPersona())
  } else if (d.chip) {
    const v = dati.persone.find(p => p.id === d.p).voci; fuoco = b.id
    if (v[d.chip]) delete v[d.chip]; else v[d.chip] = { data: '' }
    // Il titolare ha il suo corso: quello dei lavoratori e la visita si tolgono, se sono ancora vuoti.
    if (d.chip === 'titolare') for (const k of ['corso', 'visita']) { if (!v.titolare) v[k] ??= { data: '' }; else if (!v[k]?.data && !v[k]?.mai) delete v[k] }
  } else if (d.cosa) { const m = cosa(d.cosa, ''); dati.azienda.push(m); fuoco = d.cosa === 'estintori' ? `${m.id}-d` : `${m.id}-nome` }
  else if (d.via) { dati.persone = dati.persone.filter(p => p.id !== d.via); dati.azienda = dati.azienda.filter(m => m.id !== d.via); fuoco = 'piu' } else return
  scrivi(); disegna(fuoco)
})

document.addEventListener('input', (ev) => {
  const n = ev.target.dataset.nome; if (!n) return
  ;(dati.persone.find(p => p.id === n) || dati.azienda.find(m => m.id === n)).nome = ev.target.value.trim()
  scrivi(); risultato()
})
document.addEventListener('change', (ev) => {
  const { campo: c, p, k, m } = ev.target.dataset; if (!c) return
  const v = m ? dati.azienda.find(x => x.id === m) : dati.persone.find(x => x.id === p).voci[k]
  if (c === 'mai') v.mai = ev.target.checked; else if (c === 'mesi') v.mesi = Number(ev.target.value); else v.data = ev.target.value
  scrivi()
  // Mentre si scrive una data il campo non si ridisegna: su computer si perderebbe la cifra seguente.
  if (c === 'mai') disegna(ev.target.id); else risultato()
})

leggi(); disegna()
