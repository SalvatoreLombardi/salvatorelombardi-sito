/* ============================================================================
   SERVIZIO DEL SITO (Cloudflare Workers, cartella `worker/`)
   Riceve i preventivi del configuratore (e manda l'email) e risponde per
   l'assistente AI. L'indirizzo arriva da VITE_API_URL (vedi .env.example).
   Se manca, il sito continua a funzionare e il configuratore avvisa che l'invio
   non è ancora collegato, invece di rompersi.
   ========================================================================== */
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

/** true quando l'indirizzo del servizio è configurato */
export const apiAttiva = API_URL !== ''

/** Manda il preventivo al servizio. Restituisce { ok: true } oppure { errore }. */
export async function inviaPreventivo(richiesta) {
  if (!apiAttiva) return { errore: 'non-collegato' }
  try {
    const r = await fetch(`${API_URL}/preventivo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(richiesta) })
    if (!r.ok) return { errore: 'invio' }
    return { ok: true }
  } catch {
    return { errore: 'invio' }
  }
}
