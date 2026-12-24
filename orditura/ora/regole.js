/** I numeri che non decide chi usa la pagina, ognuno con la sua fonte. Quando cambiano si correggono qui. */
export const CONTROLLATE_IL = '2026-12-24'

export const FONTI = {
  ministero: ['Ministero del Lavoro, decreto direttoriale 82 del 5 ottobre 2026, operai dell\'industria metalmeccanica, giugno 2026', 'https://lavoro.gov.it/temi-e-priorita-rapporti-di-lavoro-e-relazioni-industriali/focus/tabelle-operai-All-DD-82-del-05102026'],
  inps: ['Circolare INPS n. 14 del 9 febbraio 2026, letta su Euroconference', 'https://www.ecnews.it/lavoro/imposte-contributi-e-premi/contributi-e-premi/artigiani-commercianti-valori-contributivi-anno-2026/']
}

/** Settimane di un anno, come nelle tabelle del ministero: 40 ore per 52,2 settimane fanno 2088 ore. */
export const SETTIMANE = 52.2

/** Dipendenti: percentuali sulla retribuzione. Sono quelle dell'industria metalmeccanica, e chi usa la pagina le può cambiare. */
export const INPS = 31.58
export const INAIL = 4.417
/** Art. 2120 del codice civile: ogni anno si mette da parte la retribuzione divisa per 13,5. */
export const TFR = 13.5

/** Giorni pagati e non lavorati: 20 di ferie, 11 festività, 13 di permessi, 13 di malattia, 5 fra assemblee e formazione. */
export const ASSENZE = 62
/** Per il titolare non c'è una tabella: quattro settimane di ferie, le festività e cinque giorni fra malattia e corsi. */
export const ASSENZE_TITOLARE = 36

/** Contributi del titolare artigiano, anno 2026. */
export const ARTIGIANI = { minimale: 18808, minimo: 4521.36, maternita: 7.44, aliquota: 0.24, soglia: 56224, oltre: 0.25, massimale: 122295 }

export const SPESE = {
  affitto: ['Affitto o mutuo del capannone', 'Rent or mortgage'],
  energia: ['Luce, gas e acqua', 'Power, gas and water'],
  macchine: ['Macchine: rate, leasing, manutenzione', 'Machines: instalments, leases, upkeep'],
  furgoni: ['Furgoni e carburante', 'Vans and fuel'],
  consumo: ['Dischi, punte, gas di saldatura', 'Discs, bits, welding gas'],
  assicura: ['Assicurazioni, compresa l\'INAIL del titolare', 'Insurance, including the owner\'s accident cover'],
  studio: ['Commercialista e consulente del lavoro', 'Accountant and payroll advisor'],
  sicurezza: ['Corsi, visite, abiti da lavoro', 'Training, health checks, workwear'],
  altro: ['Telefono, programmi, banca, altro', 'Phone, software, bank, other']
}
