/**
 * @fileoverview Comutatorul de design: alege care dintre cele două interfețe se încarcă.
 *
 * CE SUNT CELE DOUĂ INTERFEȚE?
 * Proiectul conține două aplicații React complete, cu aceeași logică și aceleași pagini, dar cu alt aspect:
 *   - `main`: interfața din `front-main-copie`, în `src/` (importurile cu `@/`);
 *   - `rares`: interfața din `raresUI`, în `src/rares/` (importurile cu `@rares/`).
 *
 * DE CE SE ALEGE LA PORNIRE, NU PE FIECARE COMPONENTĂ?
 * Fiecare interfață are propriile stiluri globale (culori, fonturi, reguli pentru `body`). Dacă le-am
 * încărca pe amândouă, s-ar amesteca. De aceea `main.jsx` încarcă o singură aplicație, după valoarea
 * salvată aici, iar schimbarea designului reîncarcă pagina.
 *
 * Alegerea e doar locală: se ține în `localStorage` (memoria browserului), nu ajunge la backend.
 */

/** Cheia din `localStorage` unde se ține designul ales. */
const STORAGE_KEY = 'ui-design';

/** Designurile posibile, cu numele afișat în admin. */
export const DESIGNS = [
  { id: 'main', label: 'Design principal' },
  { id: 'rares', label: 'Design Rares' },
];

/** @returns {'main' | 'rares'} Designul ales acum (implicit cel principal). */
export function getDesign() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'rares' ? 'rares' : 'main';
  } catch {
    // `localStorage` poate fi blocat (ex. navigare privată strictă): rămânem pe designul principal.
    return 'main';
  }
}

/**
 * Salvează designul ales și reîncarcă pagina, ca `main.jsx` să pornească cealaltă interfață.
 * @param {'main' | 'rares'} design
 */
export function setDesign(design) {
  if (design === getDesign()) return;
  try {
    localStorage.setItem(STORAGE_KEY, design);
  } catch {
    return;
  }
  window.location.reload();
}
