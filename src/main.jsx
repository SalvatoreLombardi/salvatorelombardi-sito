import { StrictMode, Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import App from './App.jsx'
import '@fontsource-variable/inter'
import './index.css'
import { LinguaProvider } from './i18n/LinguaChiaro.jsx'
import { salvaPosizione } from './lib/posizione.js'

/* ============================================================================
   ROUTING
   Usiamo HashRouter (indirizzi con #) perché GitHub Pages serve solo file
   statici: con le rotte normali, aprendo /privacy darebbe 404.
   Il sito sta su  /#/
   ========================================================================== */
// La privacy è una finestra sopra la pagina (src/ui/PrivacyModale.jsx), uguale nel sito chiaro e in quello scuro
const PrivacyModale = lazy(() => import('./ui/PrivacyModale.jsx'))
// Lato chiaro: ora è la home del sito (/#/)
const Chiaro = lazy(() => import('./pages/Chiaro.jsx'))
// L'interruttore dell'ingresso (con three.js, pesante) si scarica insieme alla pagina, non dopo:
// così compare subito e non in ritardo. Solo se si apre la home.
import('./ui/InterruttoreChiaro')

// La posizione la gestiamo noi (src/lib/posizione.js): aprendo il sito si parte dall'inizio, aggiornando la pagina si resta dov'era
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
salvaPosizione()

/** Quando si cambia pagina (per esempio dal lato chiaro al lato scuro) si riparte dall'inizio. */
function InCimaAlCambioPagina() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Apre la finestra della privacy (evento 'apri-privacy') e, se si arriva da un vecchio indirizzo #/privacy, la apre sopra la home. */
function PrivacyFinestra() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [aperta, setAperta] = useState(pathname === '/privacy')
  const [caricata, setCaricata] = useState(pathname === '/privacy')
  useEffect(() => {
    const apri = () => {
      setCaricata(true)
      setAperta(true)
    }
    window.addEventListener('apri-privacy', apri)
    return () => window.removeEventListener('apri-privacy', apri)
  }, [])
  useEffect(() => {
    if (pathname === '/privacy') {
      setCaricata(true)
      setAperta(true)
    }
  }, [pathname])
  const chiudi = useCallback(() => {
    setAperta(false)
    if (location.hash.startsWith('#/privacy')) navigate('/', { replace: true })
  }, [navigate])
  return caricata ? <PrivacyModale aperta={aperta} chiudi={chiudi} scuro={pathname === '/scuro'} /> : null
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LinguaProvider>
    <HashRouter>
      <InCimaAlCambioPagina />
      <Suspense fallback={null}>
        <PrivacyFinestra />
      </Suspense>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Chiaro />} />
          {/* Il sito scuro, la prima versione, vive qui: ci si arriva dal lavoro "Il lato scuro" */}
          <Route path="/scuro" element={<App />} />
          <Route path="/privacy" element={<Chiaro />} />
          {/* Il vecchio indirizzo di prova del lato chiaro porta alla home */}
          <Route path="/chiaro" element={<Navigate to="/" replace />} />
          {/* Qualsiasi altro indirizzo riporta al sito */}
          <Route path="*" element={<Chiaro />} />
        </Routes>
      </Suspense>
    </HashRouter>
    </LinguaProvider>
  </StrictMode>,
)
