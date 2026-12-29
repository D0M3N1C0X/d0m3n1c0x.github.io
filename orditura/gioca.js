// Il lettore della demo: mostra pagine già registrate e ricorda, in questa scheda, che cosa si è già provato.
import { componi } from './componi.js'

const scena = document.getElementById('scena'); const finestra = document.getElementById('finestra'); const voce = document.getElementById('voce')
const TESTI = {
  it: {
    titolo: 'Orditura, la demo', h: 'Entra in officina', intro: 'Una piccola azienda inventata, vista da cinque persone. Scegli chi essere: nessun codice, nessuna iscrizione.',
    giri: 'Nove cose da provare', chi: 'Oppure scegli chi essere', gratis: 'Gratis, per la tua officina', controllo: 'Controlla le scadenze di sicurezza', ora: 'Calcola quanto ti costa un\'ora di lavoro', altra: 'English', nota: (g) => `Persone, azienda e importi sono inventati. La demo è ferma al ${g}. Quello che provi resta in questa scheda.`,
    g1: 'Chiedi un giorno di ferie come Samir e rispondi come Giorgio', g2: 'Approva una nota spese e guardala arrivare al consulente', g3: 'Sistema la visita medica scaduta', g4: 'Segna le ore su un lavoro come Samir e guarda che cosa resta come Giorgio', g5: 'Rimetti in funzione il tornio fermo', g6: 'Firma con il dito la consegna della maschera per saldare', g7: 'Guarda chi può usare le macchine, e a chi manca un corso', g8: 'Prepara il fascicolo per un’ispezione', g9: 'Prepara il primo giorno di Chiara', disegna: 'Prima disegna una firma nel riquadro. Resta solo in questa scheda.',
    striscia: (g) => `Demo al ${g}`, fuori: 'Questa pagina non è nella demo.', filtro: 'Nella demo la ricerca è spenta. Le schede e i mesi si possono aprire.', azione: 'Questa azione nella demo è spenta. Con Orditura vera funziona.',
    spesa: 'Nella demo puoi provare ad approvarla. Per dire di no, Orditura chiede di scrivere il motivo.', fascicolo: 'Qui Orditura scarica un archivio con il riepilogo in PDF, gli attestati e le ricevute firmate. Nella demo il file non c’è.', rete: 'Nella demo questa pagina si può solo guardare. Con Orditura vera si scrive anche senza rete, e parte quando torna.', foglio: 'Qui Orditura scarica il foglio, pronto per Excel. Nella demo il file non c’è.',
    domanda: 'Nella demo l’assistente risponde alle domande già pronte, qui sotto.', azienda: 'Nella demo si apre solo Bertelli Meccanica.', ripristino: 'Dati ripristinati.', fermo: 'Nella demo questi campi sono già compilati.',
    si: 'Conferma', no: 'Annulla', chiudi: 'Chiudi', errore: 'Non riesco a caricare la demo. Controlla la connessione e riprova.', riprova: 'Riprova'
  },
  en: {
    titolo: 'Orditura, the demo', h: 'Step into the workshop', intro: 'A small made-up company, seen by five people. Pick who to be: no codes, no sign-up.',
    giri: 'Nine things to try', chi: 'Or pick who to be', gratis: 'Free, for your own workshop', controllo: 'Check your safety dates', ora: 'Work out what an hour of work costs you', altra: 'Italiano', nota: (g) => `People, company and amounts are made up. The demo is frozen on ${g}. What you try stays in this tab.`,
    g1: 'Ask for a day off as Samir and answer as Giorgio', g2: 'Approve an expense claim and see it reach the payroll advisor', g3: 'Sort out the overdue medical check', g4: 'Record hours on a job as Samir and see what is left as Giorgio', g5: 'Put the stopped lathe back in use', g6: 'Sign for a welding mask with your finger', g7: 'See who can use the machines, and who is missing a course', g8: 'Prepare the file for an inspection', g9: 'Prepare Chiara’s first day', disegna: 'Draw a signature in the box first. It stays in this tab only.',
    striscia: (g) => `Demo, ${g}`, fuori: 'This page is not in the demo.', filtro: 'Search is off in the demo. Tabs and months do open.', azione: 'This action is off in the demo. It works in the real Orditura.',
    spesa: 'In the demo you can try approving it. To say no, Orditura asks you to write the reason.', fascicolo: 'Here Orditura downloads an archive with a PDF summary, the certificates and the signed receipts. The demo has no file.', rete: 'In the demo you can only look at this page. In the real Orditura you can write with no signal, and it goes out when it is back.', foglio: 'Here Orditura downloads the sheet, ready for Excel. The demo has no file.',
    domanda: 'In the demo the assistant answers the ready-made questions below.', azienda: 'Only Bertelli Meccanica opens in the demo.', ripristino: 'Demo data restored.', fermo: 'In the demo these fields are already filled in.',
    si: 'Confirm', no: 'Cancel', chiudi: 'Close', errore: 'The demo could not load. Check your connection and try again.', riprova: 'Try again'
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const scatola = { leggi () { try { return JSON.parse(sessionStorage.getItem('orditura-demo')) } catch { return null } }, scrivi (x) { try { sessionStorage.setItem('orditura-demo', JSON.stringify(x)) } catch { /* si gioca lo stesso, solo senza memoria */ } } }

let comune; const viste = new Map()
let ora = { r: null, l: navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en', s: null, p: '/' }
const T = () => TESTI[ora.l]
const prendi = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json() }
const vista = (r = ora.r, l = ora.l) => {
  const k = `${r}-${l}`
  if (!viste.has(k)) viste.set(k, prendi(`dati/${k}.json`).catch((e) => { viste.delete(k); throw e }))
  return viste.get(k)
}
const data = () => comune.giorno.split('-').reverse().join('/')

let orologio
function avvisa (testo) { voce.textContent = testo; voce.hidden = false; clearTimeout(orologio); orologio = setTimeout(() => { voce.hidden = true }, 5200) }

/** Una domanda dentro la pagina: true se la persona conferma. */
function chiedi (html, conferma) {
  finestra.innerHTML = `<div class="dentro">${html}<div class="row">${conferma ? `<button class="btn" value="">${T().no}</button><button class="btn primary" value="si">${T().si}</button>` : `<button class="btn primary" value="">${T().chiudi}</button>`}</div></div>`
  finestra.showModal()
  return new Promise((resolve) => {
    finestra.onclick = (e) => { const b = e.target.closest('button'); if (b) finestra.close(b.value); else if (e.target === finestra) finestra.close('') }
    finestra.oncancel = () => { finestra.returnValue = '' }
    finestra.onclose = () => resolve(finestra.returnValue === 'si')
  })
}

function porta () {
  const t = T(); const l = ora.l
  document.title = t.titolo; document.documentElement.lang = l; document.body.dataset.s = 'home'
  scena.innerHTML = `<main class="auth porta"><div class="tessuto" aria-hidden="true">${comune.tessuto}</div><div class="card"><div class="body">
    <div class="testa"><div class="brand">${comune.marchio}<b>orditura</b></div><button type="button" class="btn sm" data-lingua="${l === 'it' ? 'en' : 'it'}" lang="${l === 'it' ? 'en' : 'it'}">${t.altra}</button></div>
    <h1>${t.h}</h1><p class="muted">${t.intro}</p>
    <h2>${t.giri}</h2><ul class="giri"><li><a href="/assenze/nuova" data-chi="dipendente">${t.g1}</a></li><li><a href="/spese" data-chi="titolare">${t.g2}</a></li><li><a href="/scadenze" data-chi="titolare">${t.g3}</a></li><li><a href="/lavori/mie" data-chi="dipendente">${t.g4}</a></li><li><a href="/macchine" data-chi="titolare">${t.g5}</a></li><li><a href="/consegne/mie" data-chi="dipendente">${t.g6}</a></li><li><a href="/abilitazioni" data-chi="titolare">${t.g7}</a></li><li><a href="/fascicolo" data-chi="titolare">${t.g8}</a></li><li><a href="/onboarding" data-chi="titolare">${t.g9}</a></li></ul>
    <h2>${t.chi}</h2><div class="elenco">${comune.persone.map((p) => `<a class="btn persona" href="/" data-chi="${p.chiave}">${p.ico}<span><b>${esc(p[l].nome)}</b><span>${esc(p[l].desc)}</span></span></a>`).join('')}</div>
    <h2>${t.gratis}</h2><div class="elenco"><a class="btn persona" href="ora/?l=${l}"><b>${t.ora}</b></a><a class="btn persona" href="controllo/?l=${l}"><b>${t.controllo}</b></a></div>
    <p class="tiny">${t.nota(data())}</p></div></div></main>`
}

const attive = () => comune.mosse.filter((m) => m.r[ora.r] && Object.entries(m.da).every(([a, v]) => ora.s[a] === v))

/** I moduli che la demo sa registrare arrivano già compilati: quello che si vede è quello che è stato provato. */
function prepara (nota) {
  for (const l of scena.querySelectorAll('ul[data-primi]')) [...l.children].slice(+l.dataset.primi).forEach((x) => x.remove())
  for (const f of scena.querySelectorAll('form')) {
    const m = attive().find((x) => x.corpo && x.p === f.getAttribute('action'))
    if (!m) continue
    for (const c of f.querySelectorAll('input:not([type=hidden]),select,textarea')) {
      if (c.name in m.corpo) c.value = m.corpo[c.name]
      if (c.tagName === 'SELECT') { for (const o of c.options) o.disabled = !o.selected } else c.readOnly = true
      c.dataset.fermo = ''; c.title = T().fermo
    }
  }
  const pagina = scena.querySelector('.page')
  if (nota && pagina) {
    const d = document.createElement('div'); d.className = 'notice ' + nota.tono; d.setAttribute('role', 'status'); d.innerHTML = nota.testo
    if (nota.dopo) d.insertAdjacentHTML('beforeend', `<a class="btn sm dopo" href="${nota.dopo.dove}" data-chi="${nota.dopo.ruolo}">${nota.dopo[ora.l]}</a>`)
    pagina.prepend(d)
  }
  const b = scena.querySelector('.demo-strip b'); if (b) b.textContent = T().striscia(data())
  for (const t of scena.querySelectorAll('.trama-scorri')) { const g = t.querySelector('.giorno.oggi'); if (g && t.scrollWidth > t.clientWidth) t.scrollLeft = g.offsetLeft - t.clientWidth / 2 }
}

async function mostra (nota = null) {
  if (!ora.r) { porta(); scatola.scrivi(ora); return true }
  const v = await vista()
  let p = ora.p; for (let i = 0; i < 5 && v.pagine[p]?.v; i++) p = v.pagine[p].v
  const x = v.pagine[p]; const html = x?.c ? componi(x.c, v.testi, ora.s) : ''
  if (!html) return false
  ora.p = p
  document.title = x.t; document.documentElement.lang = ora.l; document.body.dataset.s = x.s
  scena.innerHTML = html; prepara(nota); firma(); scatola.scrivi(ora)
  return true
}

/** Il riquadro della firma: si disegna davvero, e il segno resta nella scheda di chi prova. */
let tratti = []
function firma () {
  tratti = []
  const zona = scena.querySelector('[data-firma]'); const tela = zona?.querySelector('canvas'); const g = tela?.getContext('2d')
  const mia = ora.firma?.p === ora.p && scena.querySelector('svg.firma path'); if (mia) mia.setAttribute('d', ora.firma.d)
  if (!g) return
  zona.hidden = false; g.strokeStyle = '#13211d'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'
  let filo = null
  const punto = (e) => { const r = tela.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 600), Math.round((e.clientY - r.top) / r.height * 200)] }
  tela.onpointerdown = (e) => { if (!e.isPrimary || e.button) return; e.preventDefault(); tela.setPointerCapture(e.pointerId); tratti.push(filo = [punto(e)]) }
  tela.onpointermove = (e) => { if (!filo) return; const a = filo.at(-1); const b = punto(e); filo.push(b); g.beginPath(); g.moveTo(a[0] * 2, a[1] * 2); g.lineTo(b[0] * 2, b[1] * 2); g.stroke() }
  tela.onpointerup = tela.onpointercancel = () => { filo = null }
  zona.querySelector('[data-rifai]').onclick = () => { tratti = []; g.clearRect(0, 0, tela.width, tela.height) }
}

/** Va da qualche parte; se la pagina non c'è resta dov'è e lo dice. */
async function vai (cambi, { nota = null, ricorda = true } = {}) {
  const prima = { ...ora }; ora = { ...ora, ...cambi }
  try {
    if (!await mostra(nota)) { ora = prima; avvisa(T().fuori); return }
  } catch { ora = prima; avvisa(T().errore); return }
  voce.hidden = true
  if (ricorda) { try { history.pushState({ r: ora.r, l: ora.l, p: ora.p }, '') } catch { /* il tasto indietro non è indispensabile */ } }
  scrollTo({ top: 0, behavior: 'instant' })
  const h = scena.querySelector('h1'); if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }) }
}
addEventListener('popstate', (e) => { if (e.state) vai(e.state, { ricorda: false }) })

scena.addEventListener('click', async (e) => {
  const lingua = e.target.closest('[data-lingua]')
  if (lingua) return vai({ l: lingua.dataset.lingua })
  const a = e.target.closest('a[href]'); if (!a) return
  const h = a.getAttribute('href'); if (!h.startsWith('/')) return
  e.preventDefault()
  if (a.dataset.chi) return vai({ r: a.dataset.chi, p: h })
  let m
  if ((m = /^\/demo\/ruolo\/(\w+)/.exec(h))) return vai({ r: m[1], p: '/' })
  if ((m = /^\/(?:demo\/)?lingua\/(it|en)/.exec(h))) return vai({ l: m[1] })
  if (h === '/demo/ripristina') return vai({ s: comune.inizio, firma: null, p: '/' }, { nota: { tono: 'ok', testo: T().ripristino } })
  if (h === '/esci' || h === '/demo') return vai({ r: null, p: '/' })
  if (/\.(csv|xlsx|zip)(\?|$)/.test(h)) return avvisa(T().foglio)
  const p = h.split('#')[0]; const x = (await vista().catch(() => null))?.pagine[p]
  if (x?.f) return x.f.length ? chiedi(`<div class="foglio">${x.f.map((r) => `<p>${esc(r)}</p>`).join('')}</div>`) : avvisa(T().fuori)
  vai({ p })
})

const stessa = (a, b) => { try { return decodeURIComponent(a) === decodeURIComponent(b) } catch { return a === b } }
scena.addEventListener('submit', async (e) => {
  e.preventDefault()
  const f = e.target; const b = e.submitter; const azione = f.getAttribute('action') ?? ora.p
  const campi = new FormData(f); if (b?.name) campi.set(b.name, b.value)
  const v = await vista()
  if ((f.getAttribute('method') ?? 'get').toLowerCase() === 'get') {
    const q = new URLSearchParams([...campi].filter(([, x]) => x)).toString().replaceAll('+', '%20')
    const p = Object.keys(v.pagine).find((k) => stessa(k, azione + (q ? '?' + q : '')))
    return p ? vai({ p }) : avvisa(T().filtro)
  }
  if (azione === '/assistente') {
    const p = Object.keys(v.pagine).find((k) => k.startsWith('POST ') && stessa(k.slice(5), '/assistente?q=' + encodeURIComponent(campi.get('q').trim()).replaceAll('%3F', '?')))
      ?? Object.keys(v.pagine).find((k) => k.startsWith('POST ') && decodeURIComponent(k.split('?q=')[1]) === campi.get('q').trim())
    return p ? vai({ p }) : avvisa(T().domanda)
  }
  if (azione === '/assistente/nuova') return vai({ p: '/assistente' })
  if (azione.startsWith('/scegli-azienda/')) return azione.endsWith(comune.azienda) ? vai({ p: campi.get('dove') || '/' }) : avvisa(T().azienda)
  if (campi.get('esito') === 'rejected') return avvisa(T().spesa)
  if (azione === '/fascicolo/scarica') return avvisa(T().fascicolo)
  if (ora.p === '/senza-rete') return avvisa(T().rete)
  const m = attive().find((x) => x.p === azione)
  if (!m) return avvisa(T().azione)
  if (b?.dataset.confirm && !await chiedi(`<p>${esc(b.dataset.confirm)}</p>`, true)) return
  const disegnata = m.corpo?.tratti && tratti.flat().length > 7
  if (m.corpo?.tratti && !disegnata) return avvisa(T().disegna)
  const casi = m.r[ora.r][ora.l]
  const [, arrivo, avviso] = casi.find(([c]) => Object.entries(c).every(([a, x]) => ora.s[a] === x)) ?? casi[0]
  const s = [...ora.s]; for (const [a, x] of Object.entries(m.a)) s[a] = x
  const dopo = m.dopo && m.dopo.ruolo !== ora.r ? m.dopo : null
  vai({ s, p: arrivo, ...(disegnata ? { firma: { p: arrivo, d: tratti.map((t) => 'M' + t.map((x) => x.join(' ')).join('L')).join('') } } : {}) }, { nota: { tono: 'ok', testo: avviso, dopo } })
})

async function comincia () {
  try {
    comune = await prendi('dati/comune.json'); comune.inizio = Array(comune.assi).fill(0)
    const prima = scatola.leggi()
    if (prima?.s?.length === comune.assi && prima.g === comune.giorno) ora = prima
    else ora = { ...ora, s: comune.inizio, g: comune.giorno }
    const [chi, ...dove] = location.hash.slice(1).split('/')
    if (comune.persone.some((p) => p.chiave === chi) && (ora.r !== chi || dove.length)) { ora.r = chi; ora.p = '/' + dove.join('/') }
    if (!await mostra()) { ora = { ...ora, r: null, p: '/' }; await mostra() }
    try { history.replaceState({ r: ora.r, l: ora.l, p: ora.p }, '') } catch { /* come sopra */ }
  } catch {
    scena.innerHTML = `<p class="attesa" role="alert">${T().errore}<br><br><button type="button" class="btn primary">${T().riprova}</button></p>`
    scena.querySelector('button').onclick = () => comincia()
  }
}
comincia()
