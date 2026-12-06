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
 * Stilurile globale (`index.css`) se importă o singură dată, aici.
 */
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@/styles/index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
