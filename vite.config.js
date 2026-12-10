/**
 * @fileoverview Configurația Vite pentru panoul de super admin.
 *
 * - Rulează pe portul 5174 (`strictPort`: dacă e ocupat, se oprește în loc să aleagă alt port),
 *   ca să nu se ciocnească cu aplicația principală de pe 5173.
 * - `@` înseamnă folderul `src` (vezi și `jsconfig.json`).
 * - În dezvoltare, `/api` și conexiunea live `/ws` sunt trimise mai departe la backend (`VITE_PROXY_TARGET`, implicit localhost:8080).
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
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': { target, changeOrigin: true },
        '/ws': { target, changeOrigin: true, ws: true },
      },
    },
  }
})
