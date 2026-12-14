/**
 * @fileoverview Punctul de intrare al designului principal (cel din `front-main-copie`).
 * Îl încarcă `main.jsx` doar când e ales acest design, deci stilurile lui globale nu se amestecă
 * cu ale designului Rares.
 */
import '@/styles/global.scss';

export { default } from './App.jsx';
