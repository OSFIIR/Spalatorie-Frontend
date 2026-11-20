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
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      proxy: {
        '/api': { target, changeOrigin: true },
        '/ws': { target, changeOrigin: true, ws: true },
      },
    },
  }
})
