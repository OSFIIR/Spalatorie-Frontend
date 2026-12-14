/**
 * @fileoverview Configurația Vite (unealta care pornește serverul de dezvoltare și face build-ul).
 *
 * - `plugins: [react()]`: Vite înțelege JSX și reîncarcă instant componentele modificate (Fast Refresh).
 * - `resolve.alias`: `@` înseamnă folderul `src`. Scrii `import x from '@/api/client'` în loc de
 *   `'../../../api/client'`, oricât de adânc ar fi fișierul. Aceeași regulă e și în `jsconfig.json`,
 *   ca editorul (VS Code) să înțeleagă importurile.
 * - `server.proxy`: în dezvoltare, pagina rulează pe `localhost:5173`, iar backendul pe `localhost:8080`.
 *   Cererile la `/api` și conexiunea `/ws` sunt trimise de Vite mai departe la backend, deci pentru browser
 *   totul pare să vină de pe același server (fără probleme de CORS sau de cookie-uri).
 *   `VITE_PROXY_TARGET` din `.env` permite alt backend.
 * - `@rares`: folderul `src/rares`, cu interfața Rares (vezi `src/designSwitch/designSwitch.js`).
 * - `build.sourcemap: false`: build-ul de producție NU conține hărți spre codul sursă (fișierele `.map`).
 *   Fără ele, în browser (DevTools → Sources) nu apar fișierele din `src/` (componentele, comentariile),
 *   ci doar codul final, comprimat și greu de citit. Atenție: în dezvoltare (`npm run dev`) Vite
 *   servește direct fișierele din `src/`, deci acolo se văd mereu; ce ajunge la utilizatori e build-ul.
 */
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8080'
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@rares': fileURLToPath(new URL('./src/rares', import.meta.url)),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      sourcemap: false,
    },
    server: {
      proxy: {
        '/api': { target, changeOrigin: true },
        '/ws': { target, changeOrigin: true, ws: true },
      },
    },
  }
})
