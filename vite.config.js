import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* Assistente AI, solo in locale: risponde su /api/assistente con lo stesso codice che online gira su Cloudflare
   (worker/src/assistente.js). Le chiavi stanno in `.env.local` come ANTHROPIC_API_KEY (Claude) e GEMINI_API_KEY
   (riserva), senza VITE_, così non finiscono mai nel sito. Senza nessuna chiave risponde con un testo di prova. */
function assistenteLocale(chiavi) {
  const chiave = chiavi.GEMINI_API_KEY || chiavi.ANTHROPIC_API_KEY
  return {
    name: 'assistente-locale',
    configureServer(server) {
      server.middlewares.use('/api/assistente', async (req, res) => {
        const pezzi = []
        for await (const p of req) pezzi.push(p)
        const corpo = Buffer.concat(pezzi).toString()
        res.setHeader('Content-Type', 'application/json')
        if (!chiave) {
          res.end(JSON.stringify({ testo: '[Prova in locale, senza chiave] Qui comparirà la risposta vera dell’assistente.' }))
          return
        }
        const { gestisci } = await server.ssrLoadModule('/worker/src/assistente.js')
        const r = await gestisci(new Request('http://localhost/api/assistente', { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/json' } }), chiavi)
        res.statusCode = r.status
        res.end(await r.text())
      })
    },
  }
}

// Tailwind v4 gira come plugin Vite: nessun postcss.config necessario.
export default defineConfig(({ mode }) => ({
  // Percorsi relativi: il sito funziona sia su dominio proprio sia su
  // GitHub Pages dentro una sottocartella (username.github.io/nome-repo/).
  base: './',
  plugins: [react(), tailwindcss(), assistenteLocale(loadEnv(mode, process.cwd(), ''))],
  server: {
    // Porta dedicata: la 5173 (default di Vite) è già usata da un altro progetto.
    port: 5180,
    // strictPort: se la 5180 è occupata Vite si ferma con un errore, invece di
    // scivolare in silenzio su un'altra porta e farci guardare il sito sbagliato.
    strictPort: true,
    host: true, // espone in rete locale, per provare il sito dal telefono
  },
}))
