import { useLingua } from '../i18n/LinguaChiaro.jsx'
import { etichettaCategoria, lavoroTradotto } from '../i18n/contenuti.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CATEGORIE, LAVORI } from '../components/portfolio/lavori.js'
import { LogoConBolle } from '../components/portfolio/LogoConBolle.jsx'

/* ============================================================================
   LAVORI — lato chiaro.
   Un blocco grande per ogni lavoro, con le stesse regole del sito scuro:
   come anteprima c'è il logo del cliente su un colore di sfondo (con la mascotte
   o le bolle, dove previsto), non lo screenshot del sito. "Leggi di più" apre la
   descrizione completa. Mentre si scorre, l'anteprima scivola dentro la cornice
   e il titolo si muove nel senso opposto.
   I lavori vengono da `components/portfolio/lavori.js`: il contenuto è uno solo.
   ========================================================================== */

const EASE = [0.16, 1, 0.3, 1]

// Il sito scuro, una delle due versioni di questo sito, come lavoro: l'anteprima confronta i due stili.
// Il link porta alla home di adesso; quando i due lati si scambieranno, si aggiorna solo `link`.
const SITO_SCURO = {
  id: 'sito-scuro',
  titolo: 'Il lato scuro',
  categoria: ['web', 'grafica'],
  anno: '2026',
  descrizione:
    'Due versioni dello stesso sito, per mostrare come il design cambia l’intenzione di un sito senza toccarne i contenuti. Muovi il mouse sull’anteprima per vedere la differenza, poi entra nel lato scuro e confronta i dettagli: bottoni, titoli e movimenti.',
  confronto: true,
  // ricarica la pagina con ?loader: così il lato scuro mostra sempre il suo caricamento (percentuale, scintille, pannelli)
  stessaScheda: true,
  link: `${import.meta.env.BASE_URL}?loader#/scuro`,
  testoLink: 'Apri il lato scuro',
  completa: {
    intro:
      'Due versioni dello stesso sito, fatte per mostrare una cosa: con gli stessi contenuti, il design basta a cambiare l’intenzione. Il lato scuro è tecnologico e brillante, il lato chiaro è artigianale e calmo. Cambiano stile, forme e movimento, non le parole.',
    punti: [
      ['Lato scuro', 'Fondo nero, vetro e riflessi, angoli morbidi, un solo colore verde acqua e un cubo 3D che segue il mouse.'],
      ['Lato chiaro', 'Carta e inchiostro, angoli vivi, titoli enormi in contorno e in pieno, linee a matita e un cubo che mostra le sue facce con lo scroll.'],
      ['Stessi contenuti', 'Servizi, lavori e contatti sono gli stessi: cambia solo il modo di raccontarli, così la manutenzione resta una sola.'],
      ['Si passa con un clic', 'Il bottone “Apri il lato scuro” porta al lato scuro, e da lì il bottone “Sito principale” riporta qui.'],
    ],
  },
}

// Ordine in pagina, in due gruppi con la loro etichetta: prima i siti web (l'ottica, il lavoro più particolare, per prima),
// poi brand e social. Ogni gruppo ricomincia da 01.
const GRUPPI = [
  { id: 'siti', ids: ['ottica-mati', 'le-terrazze-sul-mondo', 'identitario', 'sito-scuro'] },
  { id: 'brand', ids: ['baggo', 'identitario-instagram'] },
]
const trova = (id) => (id === 'sito-scuro' ? SITO_SCURO : LAVORI.find((l) => l.id === id))
const ELENCO = GRUPPI.flatMap((g) => g.ids.map(trova)).filter(Boolean)

const etichetta = (cat, lingua = 'it') => {
  const lista = Array.isArray(cat) ? cat : [cat]
  return lista.map((id) => etichettaCategoria(id, CATEGORIE.find((c) => c.id === id)?.label ?? id, lingua)).join(' · ')
}

/** Link esterno (scheda nuova) oppure interno al sito. */
function Collegamento({ lavoro, children, ...resto }) {
  if (lavoro.interno) {
    return (
      <Link to={lavoro.link} {...resto}>
        {children}
      </Link>
    )
  }
  if (lavoro.stessaScheda) {
    return (
      <a href={lavoro.link} {...resto}>
        {children}
      </a>
    )
  }
  return (
    <a href={lavoro.link} target="_blank" rel="noopener noreferrer" {...resto}>
      {children}
    </a>
  )
}

/** Anteprima: lo stesso contenuto nei due stili, scuro sopra e chiaro sotto, divisi da una linea che segue il mouse. */
function ConfrontoStili() {
  const { t } = useLingua()
  const cf = t.lavori.confronto
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const cornice = el.closest('.h-lv-cornice')
    const ridotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let punta = null // posizione scelta dal mouse (0-100); finché è null la linea va avanti e indietro da sola, quasi da un bordo all'altro, così si scopre tutto
    let x = 50
    let frame = 0
    const muovi = (e) => {
      const r = cornice.getBoundingClientRect()
      punta = Math.min(Math.max(((e.clientX - r.left) / r.width) * 100, 0), 100)
    }
    const esci = () => (punta = null)
    cornice.addEventListener('pointermove', muovi)
    cornice.addEventListener('pointerleave', esci)
    const t0 = performance.now()
    const giro = (ora) => {
      frame = requestAnimationFrame(giro)
      const bersaglio = punta ?? (ridotto ? 50 : 50 + Math.sin((ora - t0) / 1800) * 22)
      x += (bersaglio - x) * 0.09
      el.style.setProperty('--x', `${x.toFixed(2)}%`)
    }
    frame = requestAnimationFrame(giro)
    return () => {
      cancelAnimationFrame(frame)
      cornice.removeEventListener('pointermove', muovi)
      cornice.removeEventListener('pointerleave', esci)
    }
  }, [])
  return (
    <div ref={ref} className="h-cf" aria-hidden="true">
      <div className="h-cf-chiaro">
        <p className="h-cf-frase">
          {cf.chiaroFrase[0]}
          <br />
          {cf.chiaroFrase[1]}
        </p>
        <span className="h-cf-bottone">{cf.parliamone}</span>
        <span className="h-cf-etichetta h-cf-etichetta-dx">{cf.chiaro}</span>
      </div>
      <div className="h-cf-scuro">
        <p className="h-cf-frase">
          {cf.scuroFrase[0]}
          <br />
          <span>{cf.scuroFrase[1]}</span>
        </p>
        <span className="h-cf-bottone">{cf.parliamone}</span>
        <span className="h-cf-etichetta">{cf.scuro}</span>
      </div>
      <span className="h-cf-linea" />
    </div>
  )
}

// Alcuni loghi sono quadrati con molto bianco intorno: si ingrandiscono per riempire meglio la cornice
const INGRANDISCI_LOGO = { 'le-terrazze-sul-mondo': 1.22 }

const LARGHEZZA_VIRTUALE = 1440
const LARGHEZZA_VIRTUALE_PICCOLA = 1200 // nelle cornici strette (telefono): ancora da computer (sopra 1100 px) ma con meno pixel da disegnare
const COLORI_FASCE = ['#a8dbd3', '#2f4a6b', '#f0e8bd', '#6fa3b5', '#4a7d92'] // le stesse fasce dell'animazione
const LARGHEZZA_FASCIA = 54

/** Aspetta che la scena 3D dell'animazione abbia fatto il primo disegno (la pagina dell'animazione lo segna con
    `__scenaPronta`), poi dà un attimo di respiro e chiama `fatto`. Dopo 8 secondi parte comunque. */
function aspettaScena(iframe, fatto) {
  const inizio = Date.now()
  const controlla = () => {
    let pronta = false
    try { pronta = !!iframe.contentWindow?.__scenaPronta } catch { pronta = true }
    if (pronta || Date.now() - inizio > 8000) setTimeout(fatto, 100)
    else setTimeout(controlla, 100)
  }
  controlla()
}

/** Dove si trova un elemento rispetto allo schermo: `vicina` = entro 900 px (si può già caricare), `dentro` = almeno metà visibile.
    Misura la posizione a mano (non con IntersectionObserver): la cornice parte "tagliata" dall'effetto di comparsa e l'osservatore la darebbe per invisibile. */
function useVista(ref) {
  const [stato, setStato] = useState({ vicina: false, dentro: false })
  useEffect(() => {
    let raf = 0
    const misura = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const vicina = r.bottom > -900 && r.top < vh + 900
      const visibile = Math.min(r.bottom, vh) - Math.max(r.top, 0)
      const dentro = r.height > 0 && visibile / r.height >= 0.5
      setStato((v) => (v.vicina === vicina && v.dentro === dentro ? v : { vicina, dentro }))
    }
    const su = () => { if (!raf) raf = requestAnimationFrame(misura) }
    misura()
    window.addEventListener('scroll', su, { passive: true })
    window.addEventListener('resize', su)
    return () => { window.removeEventListener('scroll', su); window.removeEventListener('resize', su); cancelAnimationFrame(raf) }
  }, [ref])
  return stato
}

/** Animazione in diretta del sito di un cliente, dentro la cornice. Gira in una pagina a parte (iframe) alla
    larghezza di un computer e viene rimpicciolita per stare nella cornice: così il disegno resta quello da desktop
    anche su telefono. L'iframe non riceve clic né rotella: lo scorrimento della pagina non si blocca.
    Si carica prima che la scheda arrivi in vista e resta ferma sulla prima scena (fasce e occhiali al centro);
    parte quando la scheda è davvero visibile e si mette in pausa quando esce. */
function AnimazioneIncorporata({ lavoro }) {
  const ref = useRef(null)
  const iframeRef = useRef(null)
  const ridotto = useReducedMotion()
  const { vicina, dentro } = useVista(ref)
  const [misura, setMisura] = useState({ l: 0, a: 0 })
  const [indirizzo, setIndirizzo] = useState(null) // c'è solo quando l'animazione è montata
  const [pronta, setPronta] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const aggiorna = () => setMisura({ l: el.clientWidth, a: el.clientHeight })
    aggiorna()
    const ro = new ResizeObserver(aggiorna)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Nelle cornici strette (telefono) la pagina dell'animazione è un po' meno larga: meno pixel da disegnare
  const larghezzaVirtuale = misura.l > 0 && misura.l < 600 ? LARGHEZZA_VIRTUALE_PICCOLA : LARGHEZZA_VIRTUALE
  const scala = misura.l / larghezzaVirtuale
  const altezzaVirtuale = scala ? misura.a / scala : 0
  const w = LARGHEZZA_FASCIA * scala
  const tessera = `linear-gradient(90deg, ${COLORI_FASCE.map((c, i) => `${c} ${(i * w).toFixed(2)}px ${((i + 1) * w).toFixed(2)}px`).join(', ')})`

  // Si monta solo quando la scheda è vicina e lo scorrimento si è fermato un attimo (non mentre scorri col dito): caricarla
  // a metà scorrimento fa scattare la pagina. Quando la scheda è lontana si smonta del tutto.
  useEffect(() => {
    if (ridotto || scala <= 0) return
    if (!vicina) { setIndirizzo(null); return }
    if (indirizzo) return
    // Densità dei pixel dell'animazione: quanti ne servono davvero per la cornice (non di più), così sul telefono pesa poco
    const d = Math.max(1, scala * (window.devicePixelRatio || 1)).toFixed(2)
    const apri = () => setIndirizzo(`${lavoro.animazione}?attesa&d=${d}`)
    let t = setTimeout(apri, 350)
    const su = () => { clearTimeout(t); t = setTimeout(apri, 350) }
    window.addEventListener('scroll', su, { passive: true })
    return () => { clearTimeout(t); window.removeEventListener('scroll', su) }
  }, [vicina, ridotto, scala, indirizzo, lavoro.animazione])
  useEffect(() => { if (!indirizzo) setPronta(false) }, [indirizzo])

  // via e pausa: l'animazione parte dalla prima scena quando la scheda è in vista e si ferma del tutto quando esce
  useEffect(() => {
    if (!pronta) return
    try { iframeRef.current?.contentWindow?.dispatchEvent(new Event(dentro ? 'avvia-giro' : 'pausa-giro')) } catch { /* pagina non raggiungibile */ }
  }, [dentro, pronta])
  return (
    <div
      ref={ref}
      className="h-lv-anim"
      // Finché l'animazione non è pronta si vedono le fasce, ferme e allineate al bordo destro come quelle dell'animazione
      style={ridotto ? undefined : { backgroundImage: tessera, backgroundSize: `${5 * w}px 100%`, backgroundPosition: 'right top', backgroundRepeat: 'repeat-x' }}
    >
      {ridotto && lavoro.immagine && <img className="h-lv-foto" src={lavoro.immagine} alt={lavoro.titolo} loading="lazy" />}
      {indirizzo && (
        <iframe
          ref={iframeRef}
          src={indirizzo}
          title={lavoro.titolo}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={(e) => aspettaScena(e.currentTarget, () => setPronta(true))}
          style={{ width: larghezzaVirtuale, height: altezzaVirtuale, transform: `scale(${scala})`, opacity: pronta ? 1 : 0 }}
        />
      )}
    </div>
  )
}

/** Anteprima: logo su colore di sfondo, come nelle card del sito scuro. */
function Anteprima({ lavoro }) {
  if (lavoro.animazione) return <AnimazioneIncorporata lavoro={lavoro} />
  if (lavoro.confronto) return <ConfrontoStili />

  if (lavoro.effetto === 'bolle') return <LogoConBolle lavoro={lavoro} />
  if (lavoro.logo) {
    return (
      <div className={`h-lv-logo ${lavoro.mascotte ? 'h-lv-logo-mascotte' : ''} ${INGRANDISCI_LOGO[lavoro.id] ? 'h-lv-logo-grande' : ''}`} style={{ backgroundColor: lavoro.sfondo }}>
        <img
          src={lavoro.logo}
          alt={lavoro.titolo}
          loading="lazy"
          style={INGRANDISCI_LOGO[lavoro.id] ? { transform: `scale(${INGRANDISCI_LOGO[lavoro.id]})` } : undefined}
        />
        {lavoro.mascotte && <img className="h-lv-mascotte" src={lavoro.mascotte} alt="" aria-hidden="true" loading="lazy" />}
      </div>
    )
  }
  return lavoro.immagine ? <img className="h-lv-foto" src={lavoro.immagine} alt={lavoro.titolo} loading="lazy" /> : null
}

function Lavoro({ lavoro, indice, apri }) {
  const { t, lingua } = useLingua()
  const ref = useRef(null)
  const cornice = useRef(null)
  const ridotto = useReducedMotion()
  const visibile = useInView(cornice, { once: true, margin: '0px 0px -20% 0px' })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const verso = indice % 2 === 0 ? 1 : -1
  const xTitolo = useTransform(scrollYProgress, [0, 1], [`${3 * verso}vw`, `${-3 * verso}vw`])
  const yAnteprima = useTransform(scrollYProgress, [0, 1], ['-5%', '5%'])
  const pari = indice % 2 === 0

  return (
    <article ref={ref} className={`h-lv ${pari ? '' : 'h-lv-inverso'}`}>
      <motion.h4
        className="h-lv-titolo"
        // I titoli lunghi si rimpiccioliscono per restare dentro lo schermo
        style={{ '--fs': `min(8.6vw, ${(150 / lavoro.titolo.length).toFixed(2)}vw)`, ...(ridotto ? {} : { x: xTitolo }) }}
      >
        {lavoro.titolo}
      </motion.h4>

      <motion.div
        ref={cornice}
        className="h-lv-cornice"
        style={{ backgroundColor: lavoro.sfondo }}
        initial={ridotto ? false : { clipPath: 'inset(100% 0 0 0)' }}
        animate={{ clipPath: visibile || ridotto ? 'inset(0% 0 0 0)' : 'inset(100% 0 0 0)' }}
        transition={{ duration: 1.3, ease: EASE }}
      >
        <motion.div className="h-lv-interno" // con la mascotte l'anteprima resta ferma, altrimenti lo scorrimento le taglia piedi e braccia
          style={ridotto || lavoro.mascotte || lavoro.confronto || lavoro.animazione ? undefined : { y: yAnteprima, scale: 1.12 }}>
          <Anteprima lavoro={lavoro} />
        </motion.div>
        {lavoro.link && (
          <Collegamento
            lavoro={lavoro}
            className="h-lv-apri"
            data-cursore=""
            aria-label={`${lavoro.testoLink ?? t.lavori.visita}: ${lavoro.titolo}`}
          />
        )}
      </motion.div>

      <div className="h-lv-info">
        <span className="h-lv-numero" aria-hidden="true">
          0{indice + 1}
        </span>
        <p className="h-lv-meta">
          {etichetta(lavoro.categoria, lingua)} · {lavoro.anno}
        </p>
        <p className="h-lv-testo">{lavoro.descrizione}</p>
        <div className="h-lv-azioni">
          {lavoro.completa && (
            <button type="button" className="h-lv-piu" onClick={() => apri(lavoro)}>
              {t.lavori.leggiDiPiu} <span aria-hidden="true">→</span>
            </button>
          )}
          {lavoro.link && (
            <Collegamento lavoro={lavoro} className="h-lv-link">
              {lavoro.testoLink ?? t.lavori.visita} <span aria-hidden="true">{lavoro.interno || lavoro.stessaScheda ? '→' : '↗'}</span>
            </Collegamento>
          )}
        </div>
      </div>
    </article>
  )
}

/** Descrizione completa di un lavoro: pannello squadrato sopra la pagina. Si chiude con Esc, fuori o "Chiudi". */
export function ModaleLavoro({ lavoro, chiudi }) {
  const { t, lingua } = useLingua()
  const ridotto = useReducedMotion()
  const pannello = useRef(null)
  useEffect(() => {
    if (!lavoro) return
    const suTasto = (e) => e.key === 'Escape' && chiudi()
    const prima = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', suTasto)
    pannello.current?.focus()
    return () => {
      window.removeEventListener('keydown', suTasto)
      document.body.style.overflow = prima
    }
  }, [lavoro, chiudi])

  return (
    <AnimatePresence>
      {lavoro && (
        <motion.div
          className="h-mod"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: ridotto ? 0 : 0.35 }}
        >
          <div className="h-mod-fondo" onClick={chiudi} aria-hidden="true" />
          <motion.div
            ref={pannello}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={lavoro.titolo}
            className="h-mod-pannello"
            initial={ridotto ? false : { clipPath: 'inset(100% 0 0 0)' }}
            animate={{ clipPath: 'inset(0% 0 0 0)' }}
            exit={ridotto ? undefined : { clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: ridotto ? 0 : 0.7, ease: EASE }}
          >
            <button type="button" className="h-mod-chiudi" onClick={chiudi}>
              {t.lavori.chiudi}
            </button>
            <p className="h-mod-meta">{[lavoro.categoria && etichetta(lavoro.categoria, lingua), lavoro.anno].filter(Boolean).join(' · ')}</p>
            <h3 className="h-mod-titolo">{lavoro.titolo}</h3>
            {lavoro.completa.intro && <p className="h-mod-intro">{lavoro.completa.intro}</p>}
            {lavoro.completa.paragrafi?.map((p) => (
              <p key={p} className="h-mod-intro">
                {p}
              </p>
            ))}
            {lavoro.completa.nota && <p className="h-mod-nota">{lavoro.completa.nota}</p>}
            <ul className="h-mod-punti">
              {lavoro.completa.punti?.map(([titolo, testo]) => (
                <li key={titolo}>
                  <strong>{titolo}</strong>
                  <span>{testo}</span>
                </li>
              ))}
            </ul>
            {lavoro.link && (
              <Collegamento lavoro={lavoro} className="h-mod-bottone">
                {lavoro.testoLink ?? t.lavori.visita} {lavoro.interno || lavoro.stessaScheda ? '→' : '↗'}
              </Collegamento>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function LavoriChiaro() {
  const { t, lingua } = useLingua()
  const intesta = useRef(null)
  const dentro = useInView(intesta, { once: true, margin: '0px 0px -30% 0px' })
  const [aperto, setAperto] = useState(null)
  const chiudi = () => setAperto(null)
  const apertoOriginale = ELENCO.find((l) => l.id === aperto)
  return (
    <section className="h-lvs" id="lavori" aria-labelledby="h-lvs-titolo">
      <h2 id="h-lvs-titolo" ref={intesta} className="h-sv-intesta">
        <span className={`h-sv-riga h-sv-svuota ${dentro ? 'h-sv-scambiato' : ''}`}>
          <span className="h-sv-contorno">{t.lavori.titolo1}</span>
          <span className="h-sv-riempimento">{t.lavori.titolo1}</span>
        </span>
        <span className={`h-sv-riga h-sv-riempi ${dentro ? 'h-sv-scambiato' : ''}`}>
          <span className="h-sv-contorno">{t.lavori.titolo2}</span>
          <span className="h-sv-riempimento">{t.lavori.titolo2}</span>
        </span>
      </h2>

      {GRUPPI.map((g) => (
        <div key={g.id} className="h-lv-blocco">
          <div className="h-lv-gruppo">
            <h3 className="h-lv-gruppo-titolo">{t.lavori.gruppi[g.id].titolo}</h3>
            <p className="h-lv-gruppo-testo">{t.lavori.gruppi[g.id].testo}</p>
          </div>
          <div className="h-lv-elenco">
            {g.ids.map(trova).filter(Boolean).map((lavoro, i) => (
              <Lavoro key={lavoro.id} lavoro={lavoroTradotto(lavoro, lingua)} indice={i} apri={(l) => setAperto(l.id)} />
            ))}
          </div>
        </div>
      ))}

      <ModaleLavoro lavoro={apertoOriginale ? lavoroTradotto(apertoOriginale, lingua) : null} chiudi={chiudi} />
    </section>
  )
}
