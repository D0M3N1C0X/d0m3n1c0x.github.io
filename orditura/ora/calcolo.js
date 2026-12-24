/** I conti della pagina: funzioni pure, le stesse che girano nelle prove. Tutto in euro e in ore all'anno. */
import { SETTIMANE, INPS, INAIL, TFR, ARTIGIANI as A } from './regole.js'

/** «1.850,50», «1850.5» e «1.850» come li scrive chiunque. Vuoto o sbagliato: null, mai zero per caso. */
export function numero (s) {
  let v = String(s ?? '').replace(/[\s€%]/g, '')
  if (!v) return null
  if (v.includes(',') && v.includes('.')) v = v.lastIndexOf(',') > v.lastIndexOf('.') ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '')
  else if (v.includes(',')) v = v.replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '')
  return /^\d+(\.\d+)?$/.test(v) ? Number(v) : null
}

/** Contributi del titolare artigiano su un reddito annuo. */
export function contributiTitolare (reddito) {
  if (reddito <= A.minimale) return A.minimo
  const y = Math.min(reddito, A.massimale)
  return A.maternita + Math.min(y, A.soglia) * A.aliquota + Math.max(0, y - A.soglia) * A.oltre
}

/** Il reddito che serve perché, pagati i contributi, resti quello voluto. Cresce sempre: si trova dimezzando. */
export function redditoPer (resta) {
  let [a, b] = [resta, resta * 2 + 20000]
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (m - contributiTitolare(m) < resta) a = m; else b = m }
  return b
}

/** Una persona in un anno: null se manca qualcosa per fare il conto. */
export function persona (p, { inps = INPS, inail = INAIL } = {}) {
  const { mese, ore, giorni, vendute } = p
  if (![mese, ore, giorni, vendute].every(Number.isFinite) || mese <= 0 || ore <= 0 || ore > 80 || vendute < 0 || vendute > 8) return null
  const pagate = ore * SETTIMANE
  const presenti = pagate - giorni * ore / 5
  if (presenti <= 0) return null
  const base = mese * 12
  let carico
  if (p.titolare) carico = contributiTitolare(redditoPer(base))
  else {
    const annua = mese * (p.mensilita || 13)
    carico = annua - base + annua * (inps + inail) / 100 + annua / TFR
  }
  return { pagate, presenti, vendute: presenti * vendute / 8, base, carico, costo: base + carico }
}

/**
 * Il conto dell'officina. `gradini` porta dalla paga scritta in busta al prezzo da chiedere: ogni passo è
 * la differenza fra due divisioni, così la somma torna sempre.
 */
export function conto ({ persone, spese = [], guadagno = 0, oggi = null, inps, inail }) {
  const righe = persone.map(p => persona(p, { inps, inail }))
  const buone = righe.filter(Boolean)
  const somma = (k) => buone.reduce((n, r) => n + r[k], 0)
  const vendute = somma('vendute')
  if (!buone.length || vendute <= 0 || guadagno < 0 || guadagno >= 100) return null
  const [pagate, presenti, base, costo] = ['pagate', 'presenti', 'base', 'costo'].map(somma)
  const generali = spese.reduce((n, x) => n + (x || 0), 0) * 12
  const pareggio = (costo + generali) / vendute
  const prezzo = pareggio / (1 - guadagno / 100)
  const gradini = { paga: base / pagate, carico: (costo - base) / pagate, assenze: costo / presenti - costo / pagate, tempo: costo / vendute - costo / presenti, spese: generali / vendute, guadagno: prezzo - pareggio }
  return { righe, mancano: righe.length - buone.length, vendute, generali, costo, pareggio, prezzo, lavoro: costo / presenti, gradini, scarto: oggi > 0 ? { ora: oggi - pareggio, anno: (oggi - pareggio) * vendute } : null }
}
