/**
 * @fileoverview Încărcarea paginilor „la cerere” (code splitting), cu o reîncercare la versiune nouă.
 *
 * DE CE?
 * Fără asta, tot codul aplicației (inclusiv panoul de admin, pe care un student nu-l deschide niciodată)
 * stă într-un singur fișier JavaScript mare, descărcat la prima vizită. Cu `React.lazy`, Vite pune fiecare
 * pagină într-un fișier separat, descărcat abia când userul intră pe ea. Prima încărcare e mai rapidă.
 * Bonus de securitate: codul panoului de admin nu ajunge deloc în browserul celor care nu sunt admini.
 * (Securitatea reală rămâne pe server, care verifică rolul la fiecare cerere.)
 *
 * CUM SE FOLOSEȘTE
 * `const AdminPanel = lazyPage(() => import('@rares/pages/AdminPanel/AdminPanel'));`
 * apoi `<AdminPanel />` ca orice componentă, într-un `<Suspense fallback={...}>`. `Suspense` arată
 * `fallback` cât timp fișierul paginii se descarcă.
 *
 * VERSIUNE NOUĂ PE SERVER
 * La fiecare build fișierele primesc nume noi (`AdminPanel-a1b2c3.js`). Dacă userul avea aplicația deschisă
 * dinainte de o actualizare, numele vechi nu mai există pe server și importul eșuează. Atunci reîncărcăm
 * pagina O SINGURĂ DATĂ (ținem minte în `sessionStorage`, ca să nu intrăm într-o buclă de reîncărcări).
 */
import { lazy } from 'react';

const RELOAD_FLAG = 'lazy-page-reloaded';

/**
 * Eroarea aruncată de browser când nu poate descărca un fișier JavaScript cerut cu `import()`.
 *
 * @param {unknown} error
 * @returns {boolean}
 */
export const isChunkLoadError = (error) =>
  error instanceof Error &&
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
    error.message,
  );

/**
 * Reîncarcă pagina, dar doar dacă nu am făcut-o deja în ultimul minut.
 *
 * @returns {boolean} `true` dacă pagina se reîncarcă.
 */
export const reloadOnceForNewVersion = () => {
  const last = Number(sessionStorage.getItem(RELOAD_FLAG) || 0);
  if (Date.now() - last < 60_000) return false;
  sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
  window.location.reload();
  return true;
};

/**
 * `React.lazy` cu reîncercarea de mai sus și cu descărcare în avans (`preload`).
 *
 * DE CE `preload`?
 * La o navigare, React Router ține pagina veche pe ecran până e gata cea nouă. Dacă fișierul paginii noi
 * abia acum se descarcă (pe o conexiune de telefon poate dura câteva secunde), aplicația pare blocată: ai
 * apăsat, dar nu se întâmplă nimic. Cu `Pagina.preload()` fișierul se descarcă din timp, în fundal, iar
 * la apăsare pagina apare imediat.
 *
 * Descărcarea se face o singură dată: `preload` și afișarea paginii folosesc aceeași promisiune (`pending`).
 *
 * @template {import('react').ComponentType<any>} T
 * @param {() => Promise<{ default: T }>} load Funcția `() => import('...')`.
 * @returns {import('react').LazyExoticComponent<T> & { preload: () => Promise<{ default: T }> }}
 */
export const lazyPage = (load) => {
  let pending = null;
  const get = () => {
    if (!pending) {
      pending = load().catch((error) => {
        pending = null;
        if (isChunkLoadError(error) && reloadOnceForNewVersion()) {
          // Pagina se reîncarcă; promisiunea nu se mai termină, ca să nu clipească ecranul de eroare.
          return new Promise(() => {});
        }
        throw error;
      });
    }
    return pending;
  };
  const Page = lazy(get);
  Page.preload = () => get().catch(() => undefined);
  return Page;
};
