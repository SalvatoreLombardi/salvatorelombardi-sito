// Cose in comune: da quali siti si accettano le richieste e come si risponde.
export const ORIGINI = [
  'https://salvatorelombardi.com',
  'https://www.salvatorelombardi.com',
  'http://localhost:5173',
  'http://localhost:5180',
]

export const cors = (req) => {
  const origine = req.headers.get('origin')
  return {
    'Access-Control-Allow-Origin': origine && ORIGINI.includes(origine) ? origine : ORIGINI[0],
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

/** Risposta JSON con le intestazioni giuste. */
export const rispondi = (req, corpo, stato = 200) =>
  new Response(JSON.stringify(corpo), { status: stato, headers: { ...cors(req), 'Content-Type': 'application/json' } })

/** Legge un valore di configurazione: dai segreti di Cloudflare, o dall'ambiente quando gira in locale con Vite. */
export const leggiEnv = (env, nome) => env?.[nome] ?? globalThis.process?.env?.[nome]
