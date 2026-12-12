/* ============================================================================
   POSIZIONE DELLA PAGINA
   Quando si aggiorna la pagina (F5) il sito torna dov'era. Quando invece lo si
   apre da zero (link, nuova scheda) parte dall'inizio.
   La posizione si salva nella sessione della scheda (sessionStorage), non resta
   per sempre.
   ========================================================================== */
const CHIAVE = 'sl-posizione'
const caricatoAlle = Date.now()
let inCorso = false

const hashAttuale = () => location.hash || '#/'

// Letta subito, prima che qualsiasi scorrimento la possa sovrascrivere
const salvata = (() => {
  try {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') return 0
    const s = JSON.parse(sessionStorage.getItem(CHIAVE) || 'null')
    return s && s.h === hashAttuale() ? Number(s.y) || 0 : 0
  } catch {
    return 0
  }
})()

/** Salva la posizione mentre si scorre. Da chiamare una volta sola all'avvio. */
export function salvaPosizione() {
  let raf = 0
  const salva = () => {
    raf = 0
    if (inCorso) return
    try {
      sessionStorage.setItem(CHIAVE, JSON.stringify({ h: hashAttuale(), y: Math.round(window.scrollY) }))
    } catch {
      /* spazio non disponibile: pazienza */
    }
  }
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(salva) }, { passive: true })
}

/** Dove tornare dopo un aggiornamento della pagina (0 = in cima). Vale solo nei primi secondi dopo il caricamento. */
export function posizioneDaRipristinare() {
  return Date.now() - caricatoAlle < 5000 ? salvata : 0
}

/** Scorre fino a `y`, riprovando per qualche secondo finché la pagina è diventata abbastanza alta. */
export function ripristina(y) {
  inCorso = true
  const fine = Date.now() + 3500
  const prova = () => {
    window.scrollTo(0, y)
    if (Math.abs(window.scrollY - y) > 2 && Date.now() < fine) requestAnimationFrame(prova)
    else inCorso = false
  }
  prova()
}
