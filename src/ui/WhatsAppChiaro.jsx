import { useEffect, useState } from 'react'
import { useLingua } from '../i18n/LinguaChiaro.jsx'
import { TELEFONO_INTL } from '../components/contatti/dati.jsx'

/* ============================================================================
   WHATSAPP — lato chiaro. Prende il posto della freccia "torna su".
   Lo stesso cerchio disegnato a mano degli altri pulsanti, con dentro il
   fumetto e la cornetta di WhatsApp, a linea sottile: cambia colore da solo (chiaro sul fondo scuro, scuro
   sul fondo chiaro). Apre WhatsApp con un messaggio già scritto.
   Compare dopo aver scrollato oltre la prima schermata. Il numero sta in
   components/contatti/dati.jsx.
   ========================================================================== */
const SOGLIA = 500

export function WhatsAppChiaro() {
  const { t } = useLingua()
  const [visibile, setVisibile] = useState(false)
  useEffect(() => {
    const controlla = () => setVisibile(window.scrollY > SOGLIA)
    controlla()
    window.addEventListener('scroll', controlla, { passive: true })
    return () => window.removeEventListener('scroll', controlla)
  }, [])

  const indirizzo = `https://wa.me/${TELEFONO_INTL.replace('+', '')}?text=${encodeURIComponent(t.whatsapp.messaggio)}`
  return (
    <a
      href={indirizzo}
      target="_blank"
      rel="noreferrer"
      className={`h-su h-wa ${visibile ? 'h-su-visibile' : ''}`}
      aria-label={t.whatsapp.etichetta}
      tabIndex={visibile ? 0 : -1}
      data-cursore=""
    >
      <svg viewBox="0 0 256 256" aria-hidden="true">
        <path d="M128 20C188 19 235 67 236 126C237 186 189 235 130 236C70 237 21 190 20 130C18 71 67 21 128 20Z" />
      </svg>
      <svg viewBox="0 0 256 256" aria-hidden="true">
        <path d="M128 65C162 64 190 92 190 126C191 160 163 188 129 188C118 188 108 185 99 180L65 190L75 157C69 148 66 137 66 126C65 92 94 65 128 65Z" />
        <path d="M101 94C98 94 95 96 93 100C89 107 91 116 95 123C105 141 119 154 138 161C146 164 154 162 159 156C161 153 162 149 161 146C160 145 148 139 144 138C142 137 141 138 139 141L135 146C134 147 132 147 130 146C120 141 112 134 107 125C106 123 107 121 108 120L113 114C114 112 114 110 113 108L108 96C107 94 104 94 101 94Z" />
      </svg>
    </a>
  )
}
