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
 * DOUĂ DESIGNURI
 * Proiectul are două interfețe complete (vezi `designSwitch/designSwitch.js`). Aici citim care e aleasă și
 * încărcăm doar aplicația ei, cu `import()` (import „la cerere”): Vite pune fiecare interfață, cu stilurile
 * ei globale, într-un fișier separat, iar browserul o descarcă doar pe cea folosită.
 */
import { createRoot } from 'react-dom/client';
import { getDesign } from '@/designSwitch/designSwitch';

const loadApp = getDesign() === 'rares' ? () => import('@rares/RaresEntry.jsx') : () => import('@/MainEntry.jsx');

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__pwaInstallPrompt = event;
  window.dispatchEvent(new CustomEvent('pwa-install-available', { detail: event }));
});

window.addEventListener('appinstalled', () => {
  window.__pwaInstallPrompt = null;
  window.__pwaInstalled = true;
  window.dispatchEvent(new CustomEvent('pwa-app-installed'));
});

loadApp().then(({ default: App }) => {
  createRoot(document.getElementById('root')).render(<App />);
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        const announceUpdate = () => window.dispatchEvent(new CustomEvent('pwa-update-ready'));

        if (registration.waiting) announceUpdate();
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) announceUpdate();
          });
        });

        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (sessionStorage.getItem('pwa-update-reloading') === '1') {
            sessionStorage.removeItem('pwa-update-reloading');
            window.location.reload();
          }
        });
      })
      .catch(() => {
        // Instalarea PWA rămâne opțională; aplicația web continuă să funcționeze normal.
      });
  });
}
