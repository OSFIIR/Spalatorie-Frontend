/**
 * @fileoverview Punctul de pornire al aplicației.
 *
 * CE SE ÎNTÂMPLĂ CÂND DESCHIZI SITE-UL?
 * 1. Browserul încarcă `index.html` (din rădăcina proiectului). Acolo e un singur `<div id="root">`
 *    și un `<script src="/src/main.jsx">`.
 * 2. Vite transformă JSX-ul în JavaScript normal și rulează acest fișier.
 * 3. `createRoot(...).render(<App />)` îi spune lui React: „desenează componenta App în div-ul root”.
 *    De aici încolo, React se ocupă de tot ce se vede în pagină.
 *
 * Stilurile globale (`styles/global.scss`: teme, reguli de bază, fundal) se importă o singură dată, aici.
 */
import { createRoot } from 'react-dom/client';
import '@/styles/global.scss';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Instalarea PWA rămâne opțională; aplicația web continuă să funcționeze normal.
    });
  });
}
