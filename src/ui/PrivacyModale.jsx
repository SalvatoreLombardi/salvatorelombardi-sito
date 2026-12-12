import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import '@fontsource-variable/bodoni-moda'
import '@fontsource-variable/bodoni-moda/wght-italic.css'
import { EMAIL, TELEFONO_LEGGIBILE } from '../components/contatti/dati'
import { useLingua } from '../i18n/LinguaChiaro.jsx'
import './privacy-modale.css'

/* ============================================================================
   PRIVACY E COOKIE — finestra sopra la pagina, con lo stile del sito principale.
   Si apre dallo stesso punto in entrambi i lati del sito (chiara nel sito principale, scura nel sito scuro) (vedi LinkPrivacy in
   ./LinkPrivacy.jsx) e, chiudendola, si resta dov'era.
   Informativa ai sensi degli artt. 13-14 del GDPR (Reg. UE 2016/679) e
   cookie policy (art. 122 Codice privacy, linee guida del Garante 10/06/2021).

   Se cambia qualcosa nel sito (nuovo strumento, nuovo fornitore, analytics, assistente AI,
   newsletter, mail con Resend) AGGIORNA QUESTA PAGINA e la data qui sotto.
   Riferimento: documenti/competenze-privacy-gdpr.md
   ========================================================================== */

const ULTIMO_AGGIORNAMENTO = '12 dicembre 2026'
const EASE = [0.16, 1, 0.3, 1]

function Sezione({ titolo, children }) {
  return (
    <section className="pv-sezione">
      <h3>{titolo}</h3>
      <div>{children}</div>
    </section>
  )
}

function Elenco({ voci }) {
  return (
    <ul>
      {voci.map((voce, i) => (
        <li key={i}>{voce}</li>
      ))}
    </ul>
  )
}

export default function PrivacyModale({ aperta, chiudi, scuro = false }) {
  const { t } = useLingua()
  const ridotto = useReducedMotion()
  const pannello = useRef(null)
  useEffect(() => {
    if (!aperta) return
    const suTasto = (e) => e.key === 'Escape' && chiudi()
    const prima = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', suTasto)
    pannello.current?.focus()
    return () => {
      window.removeEventListener('keydown', suTasto)
      document.body.style.overflow = prima
    }
  }, [aperta, chiudi])

  return (
    <AnimatePresence>
      {aperta && (
        <motion.div
          className={`pv-mod ${scuro ? 'pv-scuro' : ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: ridotto ? 0 : 0.35 }}
        >
          <div className="pv-fondo" onClick={chiudi} aria-hidden="true" />
          <motion.div
            ref={pannello}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Privacy e cookie"
            className="pv-pannello"
            initial={ridotto ? false : { clipPath: 'inset(100% 0 0 0)' }}
            animate={{ clipPath: 'inset(0% 0 0 0)' }}
            exit={ridotto ? undefined : { clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: ridotto ? 0 : 0.7, ease: EASE }}
          >
            <button type="button" className="pv-chiudi" onClick={chiudi}>
              {t.lavori.chiudi}
            </button>
            <p className="pv-meta">Ultimo aggiornamento: {ULTIMO_AGGIORNAMENTO}</p>
            <h2 className="pv-titolo">Privacy e cookie</h2>

    <p className="pv-intro">
              Qui spiego, in modo semplice, quali dati personali tratta questo sito, perché, per quanto tempo e
              come puoi controllarli. Il sito non usa cookie di profilazione né strumenti di statistica.
            </p>

            <Sezione titolo="1. Chi è il titolare del trattamento">
              <p>
                Il titolare è <strong>Salvatore Lombardi</strong>, Gravina in Puglia (BA),
                Italia. Per qualsiasi richiesta sui tuoi dati:
              </p>
              <Elenco
                voci={[
                  <>
                    email:{' '}
                    <a href={`mailto:${EMAIL}`}>
                      {EMAIL}
                    </a>
                  </>,
                  <>telefono: {TELEFONO_LEGGIBILE}</>,
                ]}
              />
              <p>Non è stato nominato un responsabile della protezione dei dati (DPO), perché non è obbligatorio.</p>
            </Sezione>

            <Sezione titolo="2. Quali dati raccolgo, perché e con quale base giuridica">
              <p className="pv-sub">Richiesta di preventivo (configuratore)</p>
              <Elenco
                voci={[
                  'Dati: le risposte che scegli (tipo di progetto, stile, colori, ecc.), il tuo nome e la tua email.',
                  'Finalità: rispondere alla tua richiesta e inviarti un preventivo.',
                  'Base giuridica: misure precontrattuali adottate su tua richiesta (art. 6, par. 1, lett. b GDPR). Non serve il tuo consenso per questo.',
                  'Se non fornisci nome ed email non posso rispondere: sono i soli dati obbligatori.',
                ]}
              />
              <p className="pv-sub">Contatti diretti (telefono, WhatsApp, email)</p>
              <Elenco
                voci={[
                  'Dati: quelli che mi comunichi tu (numero, nome, contenuto del messaggio).',
                  'Finalità: risponderti. Base giuridica: la tua richiesta (art. 6, par. 1, lett. b) o il mio legittimo interesse a rispondere ai messaggi ricevuti (lett. f).',
                  'Se usi WhatsApp, il servizio è di Meta, che tratta i dati secondo la propria informativa: io non ne sono il titolare.',
                ]}
              />
              <p className="pv-sub">Assistente automatico (chat)</p>
              <Elenco
                voci={[
                  'Dati: le domande che scrivi nella chat e le risposte generate. Ti chiedo di non scrivere dati personali (nome, telefono, email, dati di salute): per quelli usa il configuratore o i contatti. Per limitare gli abusi il servizio considera anche, per breve tempo, il tuo indirizzo IP.',
                  'Finalità: rispondere alle tue domande sui miei servizi. Base giuridica: la tua richiesta di informazioni (art. 6, par. 1, lett. b) o il mio legittimo interesse a presentare i miei servizi e a proteggere il servizio da usi impropri (lett. f).',
                  'Le risposte sono generate da un sistema di intelligenza artificiale e possono contenere errori: per qualsiasi preventivo o impegno vale solo quanto ti confermo io. Non prendo decisioni su di te basate su questo strumento.',
                  'Io non salvo le conversazioni. Le domande vengono inviate al servizio di intelligenza artificiale indicato nella sezione 3, che le tratta secondo i propri termini.',
                ]}
              />
              <p className="pv-sub">Dati tecnici di navigazione</p>
              <Elenco
                voci={[
                  'Il servizio di hosting (GitHub Pages) registra negli archivi del server dati tecnici come indirizzo IP, data e ora, e pagina richiesta, per far funzionare e proteggere il servizio.',
                  'Io non uso questi dati e non ho strumenti di analisi delle visite.',
                ]}
              />
              <p>Non prendo decisioni basate su trattamenti automatizzati né faccio profilazione.</p>
            </Sezione>

            <Sezione titolo="3. A chi vengono comunicati i dati">
              <p>Per far funzionare il sito mi appoggio a questi fornitori, che trattano i dati per mio conto:</p>
              <Elenco
                voci={[
                  'Cloudflare: gestisce il nome di dominio ed esegue il piccolo servizio del sito che riceve le richieste del configuratore e le domande della chat e le inoltra (all\'email o al servizio di intelligenza artificiale) senza conservarle. Società con sede negli Stati Uniti, con una rete di server in molti paesi.',
                  'Resend: invia a me l\'email con la tua richiesta di preventivo. Società con sede negli Stati Uniti. Può conservare per un periodo limitato i registri e il contenuto dell\'invio, secondo i propri termini.',
                  'Anthropic (Claude): genera le risposte dell\'assistente automatico, solo se usi la chat. Società con sede negli Stati Uniti. Secondo i termini commerciali di Anthropic, i contenuti inviati tramite API non vengono usati per addestrare i suoi modelli e possono essere conservati per un periodo limitato. Le domande passano dal servizio del sito su Cloudflare, che non le conserva.',
                  'Google (Gemini API): solo come riserva, se il servizio di Anthropic non risponde, genera lui la risposta dell\'assistente. Società con sede negli Stati Uniti. Secondo i termini d\'uso della Gemini API, per chi si trova nello Spazio economico europeo i contenuti inviati non vengono usati per migliorare i prodotti di Google.',
                  'GitHub (GitHub Pages): ospita il sito. Società con sede negli Stati Uniti.',
                ]}
              />
              <p>
                Non vendo né cedo i tuoi dati a nessuno. Posso comunicarli ad autorità solo se la legge lo impone.
              </p>
            </Sezione>

            <Sezione titolo="4. Trasferimenti fuori dall'Unione Europea">
              <p>
                I fornitori indicati sopra hanno sede negli Stati Uniti, quindi i dati che invii con il configuratore,
                le domande che scrivi nella chat e alcuni dati tecnici (per esempio l'indirizzo IP nei registri di accesso)
                possono essere trattati anche lì, con le garanzie previste dal GDPR: decisione di adeguatezza
                (EU-US Data Privacy Framework) o clausole contrattuali standard.
              </p>
            </Sezione>

            <Sezione titolo="5. Per quanto tempo conservo i dati">
              <Elenco
                voci={[
                  'Richieste di preventivo (arrivano nella mia casella email, non c\'è un archivio sul sito) che non diventano un lavoro: 12 mesi dall\'invio, poi le cancello.',
                  'Se nasce un lavoro insieme: per tutta la durata del rapporto e poi per i tempi che la legge impone per i documenti amministrativi e fiscali.',
                  'Messaggi ricevuti per email o WhatsApp: fino a 12 mesi dall\'ultimo scambio, salvo che serva conservarli per un rapporto in corso.',
                  'Conversazioni con l\'assistente automatico: non le conservo. Il fornitore del servizio di intelligenza artificiale può tenerle per un periodo limitato, secondo i suoi termini.',
                ]}
              />
            </Sezione>

            <Sezione titolo="6. I tuoi diritti">
              <p>Puoi chiedermi in qualsiasi momento di:</p>
              <Elenco
                voci={[
                  'sapere quali dati ho su di te e ottenerne una copia (accesso);',
                  'correggerli (rettifica) o cancellarli;',
                  'limitare il trattamento o opporti;',
                  'riceverli in un formato leggibile (portabilità).',
                ]}
              />
              <p>
                Scrivimi a{' '}
                <a href={`mailto:${EMAIL}`}>
                  {EMAIL}
                </a>
                : ti rispondo entro un mese. Se ritieni che i tuoi dati siano trattati in modo non corretto, hai il
                diritto di presentare reclamo al{' '}
                <a
                  href="https://www.garanteprivacy.it"
                  target="_blank"
                  rel="noreferrer"
                >
                  Garante per la protezione dei dati personali
                </a>
                .
              </p>
            </Sezione>

            <Sezione titolo="7. Cookie e strumenti simili">
              <p>
                Questo sito <strong>non usa cookie di profilazione, né di pubblicità, né
                strumenti di statistica</strong>. Per questo non compare nessun banner da accettare.
              </p>
              <p className="pv-sub">Strumenti tecnici (non serve il consenso)</p>
              <Elenco
                voci={[
                  'Memoria della sessione del browser (sessionStorage): un piccolo segno che ricorda di aver già mostrato l\'animazione d\'ingresso, così non la rivedi a ogni pagina. Si cancella quando chiudi la scheda e non contiene dati personali.',
                ]}
              />
              <p className="pv-sub">Contenuti di terze parti (solo se decidi tu)</p>
              <p>
                I video della sezione Video sono ospitati da Instagram (Meta). Finché non premi "Carica il video"
                non viene contattato nessun server di Instagram. Dopo il tuo clic, Instagram può ricevere il tuo
                indirizzo IP e impostare i propri cookie, secondo la{' '}
                <a
                  href="https://privacycenter.instagram.com/policy"
                  target="_blank"
                  rel="noreferrer"
                >
                  sua informativa
                </a>
                . Io non ho controllo su quei cookie.
              </p>
              <p>
                Quando premi "Carica il video", il tuo browser si collega a Instagram (Meta Platforms Ireland
                Limited, Merrion Road, Dublin 4, D04 X2K5, Irlanda). Per la raccolta e la trasmissione di questi
                dati, che avviene a causa dell'incorporamento del video nel mio sito, io e Meta siamo
                corresponsabili; per tutto ciò che Meta fa dopo, il titolare è Meta e valgono le sue informative.
                Questo passaggio avviene solo con il tuo clic, che vale come consenso, e puoi scegliere di non
                farlo senza perdere nulla del resto del sito.
              </p>
              <p className="pv-sub">Caratteri tipografici</p>
              <p>
                Il carattere del sito (Inter) è servito direttamente da questo sito, senza chiamate a Google.
              </p>
              <p className="pv-sub">Link ad altri siti</p>
              <p>
                Il sito contiene link a progetti e profili esterni (per esempio i lavori in portfolio e WhatsApp).
                Quando li apri passi su siti con la loro informativa.
              </p>
            </Sezione>

            <Sezione titolo="8. Modifiche">
              <p>
                Se cambia qualcosa (per esempio aggiungo strumenti di statistica o una newsletter), aggiorno questa
                pagina e la data in alto. Per la newsletter o altre comunicazioni promozionali chiederò sempre un
                consenso separato e facoltativo.
              </p>
            </Sezione>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
