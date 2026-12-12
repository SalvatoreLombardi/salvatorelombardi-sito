import { API_URL, apiAttiva } from './api.js'

/** L'assistente è acceso solo dove VITE_ASSISTENTE è impostata (in locale; online è acceso dal deploy). */
export const ASSISTENTE_ATTIVO = Boolean(import.meta.env.VITE_ASSISTENTE)

/* ============================================================================
   ASSISTENTE AI — chiamata al server.
   Online la richiesta va al servizio del sito su Cloudflare (cartella `worker/`),
   che tiene le chiavi di Claude e Gemini; in locale la serve Vite su
   /api/assistente (vite.config.js).
   Restituisce { testo } oppure { errore }: il sito non si rompe mai, al massimo
   l'assistente dice che non è disponibile.
   ========================================================================== */
export async function chiediAssistente(messaggi) {
  try {
    const indirizzo = import.meta.env.DEV ? '/api/assistente' : apiAttiva ? `${API_URL}/assistente` : null
    if (!indirizzo) return { errore: 'non-disponibile' }
    const r = await fetch(indirizzo, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messaggi }) })
    if (r.status === 429) return { errore: 'limite' }
    const dati = await r.json()
    return dati && (dati.testo || dati.errore) ? dati : { errore: 'non-disponibile' }
  } catch {
    return { errore: 'non-disponibile' }
  }
}
