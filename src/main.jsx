/**
 * @fileoverview Punctul de pornire al panoului de super admin.
 *
 * `index.html` (din rădăcina proiectului) încarcă acest fișier, care desenează aplicația în `<div id="root">`.
 * Providerii învelesc aplicația: `BrowserRouter` (adrese, navigare) și `SessionProvider` (cine e logat).
 * `StrictMode` rulează unele verificări în plus doar în dezvoltare (ex. efecte pornite de două ori,
 * ca să prindă cleanup-urile lipsă).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { SessionProvider } from '@/context/SessionProvider';
import App from './App';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@/styles/global.scss';
import '@/styles/app.scss';

const CHUNK_RELOAD_KEY = 'superadmin:chunk-reload-at';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

window.addEventListener('vite:preloadError', (event) => {
  const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY));
  if (Number.isFinite(lastReload) && Date.now() - lastReload < CHUNK_RELOAD_COOLDOWN_MS) return;

  sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);
