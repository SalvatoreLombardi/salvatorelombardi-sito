/* Link "Privacy": apre la finestra della privacy sopra la pagina, senza cambiare pagina.
   Funziona uguale nel sito chiaro e in quello scuro. Con clic centrale o "apri in nuova scheda"
   resta l'indirizzo #/privacy, che apre il sito con la finestra già aperta. */
export function apriPrivacy() {
  window.dispatchEvent(new Event('apri-privacy'))
}

export function LinkPrivacy({ children, onClick, ...resto }) {
  return (
    <a
      href="#/privacy"
      {...resto}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        apriPrivacy()
      }}
    >
      {children}
    </a>
  )
}
