# Servizio del sito (Cloudflare Workers)

Fa due cose, entrambe con POST:
- `/preventivo` riceve il configuratore e ti manda un'email (con Resend). Non salva niente: non c'è nessun database.
- `/assistente` risponde alla chat dell'assistente AI (Claude, con Gemini di riserva).

Indirizzo: `https://sito-api.torbardi.workers.dev`. Il sito lo legge da `VITE_API_URL` (messa dal deploy in `.github/workflows/deploy.yml`).
Accetta solo richieste che arrivano da salvatorelombardi.com (e dalle pagine di prova locali), con un limite al minuto per visitatore.

## Segreti (su Cloudflare: Workers → sito-api → Settings → Variables and secrets)
- `RESEND_API_KEY`: chiave di Resend (resend.com → API Keys, permesso "Sending access").
- `EMAIL_DESTINATARIO`: dove arrivano i preventivi. Con l'indirizzo di prova di Resend deve essere l'email con cui hai creato l'account Resend.
- `ANTHROPIC_API_KEY` (Claude) e `GEMINI_API_KEY` (riserva): le chiavi dell'assistente.
- Facoltativi: `EMAIL_MITTENTE` (dopo aver verificato un dominio su Resend), `ANTHROPIC_MODEL`, `GEMINI_MODEL`.

## Comandi (dentro la cartella `worker/`)
- `npm run prova`: prove automatiche, senza internet.
- `npx wrangler dev`: lo fa girare in locale (servono i segreti in un file `.dev.vars`, che non va su GitHub).
- `npx wrangler deploy`: lo pubblica (serve aver fatto `npx wrangler login`).
- Per cambiare un segreto: dalla pagina di Cloudflare, oppure `npx wrangler secret put NOME`.

Se un giorno cambia l'indirizzo, va aggiornato `VITE_API_URL` in `deploy.yml`.
