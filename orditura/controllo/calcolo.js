/** I conti della pagina: funzioni pure, le stesse che girano nelle prove. Le date sono testo AAAA-MM-GG. */
import { PERSONALI, AZIENDALI } from './regole.js'

/** Quanti giorni prima una scadenza passa da «in regola» a «in arrivo». */
export const PRESTO = 90

const iso = (d) => d.toISOString().slice(0, 10)
const giorno = (s) => new Date(s + 'T00:00:00Z')

export function valida (s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false
  const d = giorno(s)
  return !isNaN(d) && iso(d) === s && s >= '1970-01-01'
}

/** Il 31 agosto più sei mesi è l'ultimo di febbraio, non il 3 marzo. */
export function piuMesi (s, mesi) {
  const [a, m, g] = s.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m - 1 + mesi + 1, 0)).getUTCDate()
  return iso(new Date(Date.UTC(a, m - 1 + mesi, Math.min(g, ultimo))))
}

export const giorniFra = (da, a) => Math.round((giorno(a) - giorno(da)) / 864e5)

/** stato: scaduta, mai, cerca (data non saputa), presto, ok. */
export function valuta (regola, voce, oggi) {
  const mesi = regola.scelte?.includes(Number(voce.mesi)) ? Number(voce.mesi) : regola.mesi
  if (voce.mai) {
    if (regola.entro && regola.entro >= oggi) return { stato: giorniFra(oggi, regola.entro) <= PRESTO ? 'presto' : 'ok', mai: true, entro: regola.entro, mesi }
    return { stato: 'mai', mai: true, entro: null, mesi }
  }
  if (!valida(voce.data) || voce.data > oggi) return { stato: 'cerca', entro: null, mesi }
  const entro = piuMesi(voce.data, mesi)
  return { stato: entro < oggi ? 'scaduta' : giorniFra(oggi, entro) <= PRESTO ? 'presto' : 'ok', entro, mesi }
}

const PESO = { scaduta: 0, mai: 1, cerca: 2, presto: 3, ok: 4 }

export function elenco (dati, oggi) {
  const righe = []
  for (const p of dati.persone) {
    for (const [k, r] of Object.entries(PERSONALI)) {
      if (p.voci[k]) righe.push({ id: `${p.id}-${k}`, regola: r, chi: p.nome, ...valuta(r, p.voci[k], oggi) })
    }
  }
  for (const m of dati.azienda) righe.push({ id: m.id, regola: AZIENDALI[m.tipo], cosa: m.nome, ...valuta(AZIENDALI[m.tipo], m, oggi) })
  return righe.sort((a, b) => PESO[a.stato] - PESO[b.stato] || String(a.entro).localeCompare(String(b.entro)))
}

const testo = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** Le righe del formato non superano 75 byte: si va a capo senza spezzare una lettera accentata. */
function piega (riga) {
  const enc = new TextEncoder(); let fuori = ''; let n = 0
  for (const c of riga) {
    const b = enc.encode(c).length
    if (n + b > 74) { fuori += '\r\n '; n = 1 }
    fuori += c; n += b
  }
  return fuori
}

/** Un calendario con le scadenze future, un avviso un mese prima e uno una settimana prima. */
export function calendario (eventi, adesso) {
  const timbro = adesso.toISOString().replace(/[-:]|\.\d+/g, '')
  const righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orditura//Controllo scadenze//IT', 'CALSCALE:GREGORIAN']
  for (const e of eventi) {
    const da = e.giorno.replaceAll('-', ''); const a = iso(new Date(+giorno(e.giorno) + 864e5)).replaceAll('-', '')
    righe.push('BEGIN:VEVENT', `UID:${e.id}@controllo.orditura`, `DTSTAMP:${timbro}`, `DTSTART;VALUE=DATE:${da}`, `DTEND;VALUE=DATE:${a}`,
      `SUMMARY:${testo(e.titolo)}`, `DESCRIPTION:${testo(e.nota)}`, 'TRANSP:TRANSPARENT')
    for (const g of [30, 7]) righe.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${testo(e.titolo)}`, `TRIGGER:-P${g}D`, 'END:VALARM')
    righe.push('END:VEVENT')
  }
  righe.push('END:VCALENDAR')
  return righe.map(piega).join('\r\n') + '\r\n'
}
