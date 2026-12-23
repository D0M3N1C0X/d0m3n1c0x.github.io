/**
 * Che cosa scade, ogni quanto e chi lo dice.
 *
 * Le cadenze sono state controllate il 23 dicembre 2026 sui testi indicati in `fonte`. Dove la legge non dà
 * un numero (visita medica, macchine) la cadenza la decide un altro, il medico o il fabbricante: qui si
 * propone quella più comune e chi usa la pagina la cambia. Quando una norma cambia si corregge solo questo file.
 * I testi sono coppie [italiano, inglese].
 */
export const CONTROLLATE_IL = '2026-12-23'

const ACCORDO = 'https://lavoro.gov.it/temi-e-priorita/salute-e-sicurezza/focus/pagine/accordo-stato-regioni-del-17042025-materia-di-formazione'
const TU = 'https://www.brocardi.it/testo-unico-sicurezza-sul-lavoro/'

/** Le cose che riguardano una persona. `base`: valgono per ogni dipendente, le altre si accendono. */
export const PERSONALI = {
  corso: {
    base: true, mesi: 60,
    nome: ['Corso sulla sicurezza', 'Safety training'],
    data: ['Ultimo corso o aggiornamento', 'Last course or refresher'],
    mai: ['Da fare prima di iniziare a lavorare: non ci sono più 60 giorni di tempo.', 'Due before starting work: the old 60-day window is gone.'],
    perche: ['Ogni lavoratore fa il corso all\'ingresso e l\'aggiornamento ogni cinque anni.', 'Every worker is trained on joining, then refreshed every five years.'],
    fonte: ['Accordo Stato-Regioni 17 aprile 2025', ACCORDO]
  },
  visita: {
    base: true, mesi: 12, scelte: [12, 24, 36, 60],
    nome: ['Visita medica del lavoro', 'Occupational health check'],
    data: ['Ultima visita', 'Last check'],
    mai: ['Chiedi al medico competente se serve: se sì, va fatta prima di iniziare.', 'Ask the company doctor whether it is needed: if so, it comes before starting.'],
    perche: ['Di norma ogni anno, ma la cadenza la decide il medico competente: è scritta sul giudizio di idoneità.', 'Usually yearly, but the company doctor decides: it is written on the fitness certificate.'],
    fonte: ['D.lgs. 81/2008, art. 41', TU + 'titolo-i/capo-iii/sezione-v/art41.html']
  },
  mezzi: {
    mesi: 60,
    chip: ['Usa muletto, gru o piattaforma', 'Drives a forklift, crane or lift'],
    nome: ['Patentino per muletto, gru o piattaforma', 'Forklift, crane or platform licence'],
    data: ['Data sull\'attestato', 'Date on the certificate'],
    mai: ['Senza abilitazione non può usare il mezzo.', 'Without the licence they cannot operate it.'],
    perche: ['L\'abilitazione si rinnova ogni cinque anni. Vale anche per carroponte, trattori, escavatori e caricatori.', 'The licence is renewed every five years. It also covers overhead cranes, tractors, excavators and loaders.'],
    fonte: ['Accordo Stato-Regioni 17 aprile 2025', ACCORDO]
  },
  soccorso: {
    mesi: 36,
    chip: ['Primo soccorso', 'First aid'],
    nome: ['Corso di primo soccorso', 'First aid course'],
    data: ['Ultimo corso o aggiornamento', 'Last course or refresher'],
    mai: ['Va fatto perché l\'incarico valga.', 'Needed for the appointment to count.'],
    perche: ['Chi è incaricato del primo soccorso ripete la parte pratica ogni tre anni.', 'Appointed first aiders repeat the practical part every three years.'],
    fonte: ['D.M. 388/2003, art. 3', 'https://www.unipg.it/files/pagine/448/13_DM_388.PDF']
  },
  incendio: {
    mesi: 60,
    chip: ['Antincendio', 'Fire safety'],
    nome: ['Corso antincendio', 'Fire safety course'],
    data: ['Ultimo corso o aggiornamento', 'Last course or refresher'],
    mai: ['Va fatto perché l\'incarico valga.', 'Needed for the appointment to count.'],
    perche: ['Chi è incaricato dell\'antincendio si aggiorna almeno ogni cinque anni.', 'Appointed fire wardens are refreshed at least every five years.'],
    fonte: ['D.M. 2 settembre 2021, art. 5', 'https://www.unipr.it/sites/default/files/2023-11/DM_02092021_Decreto_GSA.pdf']
  },
  preposto: {
    mesi: 24,
    chip: ['Preposto o capo officina', 'Supervisor or foreman'],
    nome: ['Corso da preposto', 'Supervisor course'],
    data: ['Ultimo corso o aggiornamento', 'Last course or refresher'],
    mai: ['Chi controlla il lavoro degli altri deve fare questo corso.', 'Whoever oversees other people\'s work must take this course.'],
    perche: ['Chi controlla il lavoro degli altri si aggiorna almeno ogni due anni, in presenza.', 'Whoever oversees others is refreshed at least every two years, in person.'],
    fonte: ['D.lgs. 81/2008, art. 37, comma 7-ter', TU + 'titolo-i/capo-iii/sezione-iv/art37.html']
  },
  titolare: {
    mesi: 60, entro: '2027-05-19',
    chip: ['È il titolare', 'Is the owner'],
    nome: ['Corso da datore di lavoro', 'Employer course'],
    data: ['Data sull\'attestato', 'Date on the certificate'],
    mai: ['È un obbligo nuovo per tutti i titolari: c\'è tempo fino a maggio 2027.', 'A new duty for every owner: you have until May 2027.'],
    perche: ['Dal 2025 anche il titolare fa un corso di almeno 16 ore, poi l\'aggiornamento ogni cinque anni.', 'Since 2025 owners also take a course of at least 16 hours, refreshed every five years.'],
    fonte: ['Accordo Stato-Regioni 17 aprile 2025', ACCORDO]
  }
}

/** Le cose che riguardano l'azienda. */
export const AZIENDALI = {
  estintori: {
    mesi: 6, base: true,
    nome: ['Estintori', 'Fire extinguishers'],
    data: ['Ultimo controllo', 'Last check'],
    mai: ['Chiama chi fa la manutenzione: la data è sul cartellino dell\'estintore.', 'Call the maintenance firm: the date is on the extinguisher\'s tag.'],
    perche: ['Una persona esperta li controlla almeno ogni sei mesi.', 'A qualified person checks them at least every six months.'],
    fonte: ['D.lgs. 81/2008, allegato IV, punto 4.1.3', 'https://certifico.com/component/acym/archive/5217-vademecum-estintori-controllo-manutenzione-uso-rev-6-0-ottobre-2026']
  },
  gru: {
    mesi: 12, scelte: [12, 24, 36],
    nome: ['Gru, carroponte o paranco oltre 200 kg', 'Crane or hoist above 200 kg'],
    data: ['Ultima verifica', 'Last inspection'],
    mai: ['Chiedi la verifica: senza, la macchina non è in regola.', 'Ask for the inspection: without it the machine is not compliant.'],
    perche: ['La verifica è ogni uno, due o tre anni, secondo il tipo, l\'uso e l\'età: guarda l\'ultimo verbale.', 'Inspected every one, two or three years by type, use and age: see the last report.'],
    fonte: ['D.lgs. 81/2008, art. 71, comma 11 e allegato VII', TU + 'titolo-iii/capo-i/art71.html']
  },
  macchina: {
    mesi: 12, scelte: [3, 6, 12, 24],
    nome: ['Ponte sollevatore, muletto o altra macchina', 'Vehicle lift, forklift or other machine'],
    data: ['Ultimo controllo', 'Last check'],
    mai: ['Fai fare il controllo a una persona competente e conserva il foglio.', 'Have a competent person check it and keep the report.'],
    perche: ['Il controllo si fa quando dice il manuale del fabbricante. I fogli degli ultimi tre anni si conservano.', 'Checked as often as the maker\'s manual says. Keep the reports of the last three years.'],
    fonte: ['D.lgs. 81/2008, art. 71, commi 8 e 9', TU + 'titolo-iii/capo-i/art71.html']
  }
}

/** Il mestiere serve solo a proporre le macchine giuste: poi si tolgono e si aggiungono. */
export const MESTIERI = {
  auto: { nome: ['Autofficina', 'Car repair'], macchine: [['macchina', ['Ponte sollevatore', 'Vehicle lift']], ['macchina', ['Compressore', 'Compressor']]] },
  metallo: { nome: ['Officina meccanica o carpenteria', 'Machine shop or metalwork'], macchine: [['gru', ['Carroponte', 'Overhead crane']], ['macchina', ['Muletto', 'Forklift']]] },
  legno: { nome: ['Falegnameria', 'Joinery'], macchine: [['macchina', ['Sega circolare', 'Table saw']], ['macchina', ['Muletto', 'Forklift']]] },
  impianti: { nome: ['Impiantisti ed edili', 'Installers and builders'], macchine: [['macchina', ['Trabattello e scale', 'Scaffold and ladders']]] },
  altro: { nome: ['Altro', 'Other'], macchine: [] }
}
