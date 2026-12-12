// Riceve la richiesta di preventivo dal configuratore e ti manda un'email (con Resend). Non salva nulla.
// Segreti: RESEND_API_KEY e EMAIL_DESTINATARIO (con l'indirizzo di prova di Resend, "onboarding@resend.dev",
// l'email può arrivare solo all'indirizzo con cui hai creato l'account Resend).
// Facoltativi: EMAIL_MITTENTE (per esempio 'Sito <sito@tuodominio.it>', dopo aver verificato il dominio su Resend).
// Titoli delle domande e etichette delle risposte vengono dallo stesso file del configuratore: restano sempre allineati.
import { TITOLI_CAMPI, ETICHETTE } from '../../src/components/configuratore/steps.js'
import { leggiEnv } from './comune.js'

const MAX_BYTE = 20_000 // dimensione massima della richiesta
const MAX_CAMPO = 500 // lunghezza massima di una risposta
const CAMPI_TESTO = ['tipo_progetto', 'stile', 'palette', 'angoli', 'foto', 'testi', 'logo']

const esc = (v) => String(v ?? '—').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// Un valore in forma leggibile: "vetrina" diventa "Sito vetrina", un elenco diventa una lista
const leggibile = (v) => (Array.isArray(v) ? v.map(leggibile).join(', ') : ETICHETTE[String(v)] ?? String(v ?? '—'))

const testo = (v, max = MAX_CAMPO) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Controlla i dati ricevuti e li ripulisce. Restituisce { r } se vanno bene, { errore } altrimenti. */
export function controlla(dati) {
  if (!dati || typeof dati !== 'object') return { errore: 'richiesta' }
  const nome = testo(dati.nome, 120)
  const email = testo(dati.email, 200)
  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { errore: 'richiesta' }
  const r = { nome, email }
  for (const campo of CAMPI_TESTO) r[campo] = testo(dati[campo], 80)
  r.dettagli = {}
  if (dati.dettagli && typeof dati.dettagli === 'object' && !Array.isArray(dati.dettagli)) {
    for (const [chiave, valore] of Object.entries(dati.dettagli).slice(0, 40)) {
      if (Array.isArray(valore)) r.dettagli[chiave.slice(0, 60)] = valore.slice(0, 20).map((x) => testo(x, 80))
      else if (typeof valore === 'string') r.dettagli[chiave.slice(0, 60)] = testo(valore)
    }
  }
  return { r }
}

/** L'email: oggetto e testo HTML. */
export function costruisciEmail(r) {
  const righe = [
    ['Nome', r.nome],
    ['Email', r.email],
    ['Tipo progetto', r.tipo_progetto],
    ['Stile', r.stile],
    ['Palette', r.palette],
    ['Angoli', r.angoli],
    ['Foto', r.foto],
    ['Testi', r.testi],
    ['Logo', r.logo],
  ]
  // Le risposte specifiche di sito, video o social stanno in `dettagli`: tutte, con il titolo della domanda
  const dettagli = Object.entries(r.dettagli ?? {}).map(([nome, valore]) => [(TITOLI_CAMPI[nome] ?? nome).replace(/ \(.*\)$/, ''), valore])
  const tabella = (elenco) => elenco.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(leggibile(v))}</td></tr>`).join('')
  const html = `<h2>Nuova richiesta di preventivo</h2>
<table cellpadding="6">${tabella(righe)}</table>
${dettagli.length ? `<h3>Risposte alle domande</h3><table cellpadding="6">${tabella(dettagli)}</table>` : ''}`
  return { oggetto: `Nuovo preventivo da ${r.nome.replace(/[\r\n]+/g, ' ')}`, html }
}

export async function gestisci(req, env = {}) {
  const rispondi = (corpo, stato = 200) => new Response(JSON.stringify(corpo), { status: stato, headers: { 'Content-Type': 'application/json' } })
  if (req.method !== 'POST') return rispondi({ errore: 'metodo' }, 405)

  const grezzo = await req.text()
  if (grezzo.length > MAX_BYTE) return rispondi({ errore: 'richiesta' }, 413)
  let dati
  try {
    dati = JSON.parse(grezzo)
  } catch {
    return rispondi({ errore: 'richiesta' }, 400)
  }
  const { r, errore } = controlla(dati)
  if (errore) return rispondi({ errore }, 400)

  const chiave = leggiEnv(env, 'RESEND_API_KEY')
  const destinatario = leggiEnv(env, 'EMAIL_DESTINATARIO')
  if (!chiave || !destinatario) {
    console.error('Preventivo: mancano RESEND_API_KEY o EMAIL_DESTINATARIO')
    return rispondi({ errore: 'non-collegato' }, 503)
  }

  const { oggetto, html } = costruisciEmail(r)
  try {
    const risposta = await fetch(leggiEnv(env, 'RESEND_URL') ?? 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chiave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: leggiEnv(env, 'EMAIL_MITTENTE') ?? 'Sito <onboarding@resend.dev>',
        to: [destinatario],
        reply_to: r.email,
        subject: oggetto,
        html,
      }),
    })
    if (!risposta.ok) {
      console.error('Resend', risposta.status) // solo il codice: niente dati personali nei registri
      return rispondi({ errore: 'invio' }, 502)
    }
    return rispondi({ ok: true })
  } catch (e) {
    console.error('Resend', e instanceof Error ? e.message : 'errore')
    return rispondi({ errore: 'invio' }, 502)
  }
}
