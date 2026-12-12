// Servizio del sito (Cloudflare Workers). Due indirizzi, entrambi con POST:
//   /preventivo  riceve il configuratore e manda l'email
//   /assistente  risponde alla chat dell'assistente AI
import { ORIGINI, cors, rispondi } from './comune.js'
import { gestisci as preventivo } from './preventivo.js'
import { gestisci as assistente } from './assistente.js'

/** Aggiunge le intestazioni CORS a una risposta. */
const conCors = (req, r) => {
  const h = new Headers(r.headers)
  for (const [k, v] of Object.entries(cors(req))) h.set(k, v)
  return new Response(r.body, { status: r.status, headers: h })
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) })
    if (req.method !== 'POST') return rispondi(req, { errore: 'metodo' }, 405)

    // Solo il sito: le richieste che non arrivano da una sua pagina si rifiutano
    const origine = req.headers.get('origin')
    if (!origine || !ORIGINI.includes(origine)) return rispondi(req, { errore: 'origine' }, 403)

    const ip = req.headers.get('cf-connecting-ip') ?? 'sconosciuto'
    const percorso = url.pathname.replace(/\/+$/, '')
    const limite = percorso === '/preventivo' ? env.LIMITE_MODULO : percorso === '/assistente' ? env.LIMITE_CHAT : null
    if (limite) {
      const { success } = await limite.limit({ key: ip })
      if (!success) return rispondi(req, { errore: 'limite' }, 429)
    }

    if (percorso === '/preventivo') return conCors(req, await preventivo(req, env))
    if (percorso === '/assistente') return conCors(req, await assistente(req, env))
    return rispondi(req, { errore: 'non-trovato' }, 404)
  },
}
