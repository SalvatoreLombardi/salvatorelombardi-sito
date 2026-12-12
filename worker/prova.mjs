// Prove automatiche del servizio, senza internet: usa un finto Resend locale. Si lanciano con `npm run prova` (dentro worker/).
import http from 'node:http'
import assert from 'node:assert/strict'
import worker from './src/index.js'

let arrivata = null
const finto = http.createServer((req, res) => {
  let corpo = ''
  req.on('data', (c) => (corpo += c))
  req.on('end', () => {
    arrivata = { auth: req.headers.authorization, corpo: JSON.parse(corpo) }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"id":"prova"}')
  })
})
await new Promise((ok) => finto.listen(0, ok))
const URL_FINTO = `http://127.0.0.1:${finto.address().port}/emails`

const ok = { success: true }
const env = { RESEND_API_KEY: 'chiave-di-prova', EMAIL_DESTINATARIO: 'io@example.com', RESEND_URL: URL_FINTO, LIMITE_MODULO: { limit: async () => ok }, LIMITE_CHAT: { limit: async () => ok } }
const SITO = 'https://salvatorelombardi.com'
const chiama = (percorso, corpo, { origine = SITO, ambiente = env, metodo = 'POST' } = {}) =>
  worker.fetch(new Request('https://api.salvatorelombardi.com' + percorso, { method: metodo, headers: { 'Content-Type': 'application/json', ...(origine ? { Origin: origine } : {}) }, body: metodo === 'POST' ? JSON.stringify(corpo) : undefined }), ambiente)

const buono = { nome: 'Mario <b>Rossi</b>', email: 'mario@example.com', tipo_progetto: 'vetrina', stile: 'elegante', palette: 'chiara', dettagli: { pagine: 'pagine-3-5', funzioniVetrina: ['f-modulo', 'f-mappa'], lingua: 'it' } }

let n = 0
const prova = async (nome, f) => { await f(); console.log('  ok  ', nome); n++ }

await prova('un preventivo valido manda l\'email giusta', async () => {
  const r = await chiama('/preventivo', buono)
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { ok: true })
  assert.equal(arrivata.auth, 'Bearer chiave-di-prova')
  assert.deepEqual(arrivata.corpo.to, ['io@example.com'])
  assert.equal(arrivata.corpo.reply_to, 'mario@example.com')
  assert.match(arrivata.corpo.subject, /^Nuovo preventivo da Mario/)
  assert.match(arrivata.corpo.html, /Sito vetrina/) // etichetta leggibile
  assert.match(arrivata.corpo.html, /Da 3 a 5 pagine/)
  assert.match(arrivata.corpo.html, /Modulo di contatto, Mappa e orari/)
  assert.doesNotMatch(arrivata.corpo.html, /<b>Rossi/) // il codice scritto dal visitatore non passa
  assert.doesNotMatch(arrivata.corpo.html, /admin/i)
})
await prova('risposta con le intestazioni per il sito', async () => {
  const r = await chiama('/preventivo', buono)
  assert.equal(r.headers.get('access-control-allow-origin'), SITO)
})
await prova('email non valida, nome vuoto, corpo vuoto: errore 400', async () => {
  for (const cattivo of [{ ...buono, email: 'non-una-email' }, { ...buono, nome: '   ' }, {}]) assert.equal((await chiama('/preventivo', cattivo)).status, 400)
})
await prova('richiesta troppo grande: 413', async () => {
  assert.equal((await chiama('/preventivo', { ...buono, dettagli: { x: 'a'.repeat(30000) } })).status, 413)
})
await prova('da un altro sito o senza origine: 403', async () => {
  assert.equal((await chiama('/preventivo', buono, { origine: 'https://sito-cattivo.example' })).status, 403)
  assert.equal((await chiama('/preventivo', buono, { origine: null })).status, 403)
})
await prova('dalla pagina di prova locale va bene', async () => {
  assert.equal((await chiama('/preventivo', buono, { origine: 'http://localhost:5180' })).status, 200)
})
await prova('troppe richieste: 429', async () => {
  const r = await chiama('/preventivo', buono, { ambiente: { ...env, LIMITE_MODULO: { limit: async () => ({ success: false }) } } })
  assert.equal(r.status, 429)
})
await prova('Resend che non risponde bene: 502 (e niente dati nei registri)', async () => {
  const r = await chiama('/preventivo', buono, { ambiente: { ...env, RESEND_URL: URL_FINTO.replace('/emails', '/inesistente-porta-chiusa').replace(/:\d+/, ':1') } })
  assert.equal(r.status, 502)
})
await prova('senza i segreti: 503, non si finge di aver inviato', async () => {
  const r = await chiama('/preventivo', buono, { ambiente: { LIMITE_MODULO: env.LIMITE_MODULO } })
  assert.equal(r.status, 503)
})
await prova('assistente: richiesta sbagliata 400, senza chiavi "non disponibile"', async () => {
  assert.equal((await chiama('/assistente', { messaggi: [] })).status, 400)
  const r = await chiama('/assistente', { messaggi: [{ ruolo: 'utente', testo: 'Ciao' }] }, { ambiente: { LIMITE_CHAT: env.LIMITE_CHAT } })
  assert.deepEqual(await r.json(), { errore: 'non-disponibile' })
})
await prova('percorso sconosciuto 404 e GET rifiutato 405', async () => {
  assert.equal((await chiama('/altro', {})).status, 404)
  assert.equal((await chiama('/preventivo', null, { metodo: 'GET' })).status, 405)
})
await prova('OPTIONS (controllo del browser) risponde 204', async () => {
  assert.equal((await chiama('/preventivo', null, { metodo: 'OPTIONS' })).status, 204)
})

finto.close()
console.log(`\nTutto bene: ${n} prove superate.`)
