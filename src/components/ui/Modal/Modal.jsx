/**
 * @fileoverview Fereastra pop-up (modală) comună a aplicației, construită pe elementul HTML nativ `<dialog>`.
 *
 * DE CE `<dialog>` ȘI NU UN `<div>`?
 * Înainte, fiecare fereastră era un `<div>` peste pagină, iar comportamentul unei ferestre adevărate îl
 * scriam noi, de mână (hook-ul `useDialogFocus`, un ascultător pentru Escape în fiecare componentă,
 * blocarea derulării pe `<body>`). Browserul are însă un element făcut exact pentru asta: `<dialog>`.
 * Deschis cu `dialog.showModal()`, browserul face singur:
 *   - pune fereastra deasupra a tot („top layer”), indiferent de `z-index` sau de părinți cu `overflow`;
 *   - face restul paginii „inert”: nu se mai poate da click sau Tab pe ce e în spate;
 *   - mută focusul în fereastră și, la închidere, îl întoarce pe butonul care a deschis-o;
 *   - închide la Escape și la gestul „înapoi” de pe telefon (prin evenimentul `cancel`);
 *   - spune cititoarelor de ecran că e o fereastră modală (fără `role="dialog"` sau `aria-modal`).
 *
 * CUM SE FOLOSEȘTE
 * Componenta se pune pe pagină doar cât timp fereastra trebuie să fie deschisă, ca înainte:
 *   {open && (
 *     <Modal className="confirm-dialog" label="Anulezi rezervarea?" onClose={() => setOpen(false)}>
 *       <div className="confirm-dialog__box">…conținutul…</div>
 *     </Modal>
 *   )}
 * `className` e clasa vechiului fundal (ex. `confirm-dialog`): `<dialog>`-ul ocupă tot ecranul și îi
 * ține locul, deci stilurile existente (fundalul întunecat, centrarea cutiei) rămân valabile.
 *
 * DE CE NU FOLOSIM `closedby="any"` PENTRU CLICK PE FUNDAL?
 * Atributul încă nu merge în Safari (iPhone). Tratăm click-ul pe fundal noi (vezi `handleClick`), la fel în
 * toate browserele.
 */
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './Modal.scss';

/**
 * @param {object} props
 * @param {string} [props.className] Clasa fundalului (vechiul `<div>` de peste pagină). Stilurile ei se aplică pe `<dialog>`.
 * @param {() => void} [props.onClose] Ce se întâmplă la Escape, la „înapoi” pe telefon sau la click pe fundal
 *   (de obicei părintele scoate fereastra de pe pagină).
 * @param {boolean} [props.dismissable] `false` = Escape și click-ul pe fundal nu închid fereastra (ex. cât timp se salvează).
 * @param {string} [props.label] Numele ferestrei pentru cititoarele de ecran, când nu are un titlu vizibil legat cu `labelledBy`.
 * @param {string} [props.labelledBy] `id`-ul titlului vizibil al ferestrei (`aria-labelledby`).
 * @param {import('react').ReactNode} props.children Cutia ferestrei, cu tot conținutul ei.
 */
const Modal = ({ className = '', onClose, dismissable = true, label, labelledBy, children, ...rest }) => {
  const dialogRef = useRef(null);
  // Ținem ultimele valori în „cutii” (`ref`), ca ascultătorii de mai jos să le vadă mereu pe cele noi,
  // fără să redeschidem fereastra la fiecare schimbare de props.
  const onCloseRef = useRef(onClose);
  const dismissableRef = useRef(dismissable);
  onCloseRef.current = onClose;
  dismissableRef.current = dismissable;

  // Unde a început apăsarea: închidem la click pe fundal doar dacă și apăsarea, și ridicarea degetului
  // au fost pe fundal. Altfel, o selecție de text care pornește în fereastră și se termină pe fundal ar
  // închide-o din greșeală.
  const pressedOnBackdrop = useRef(false);

  // `useLayoutEffect` (nu `useEffect`): rulează înainte ca browserul să deseneze, deci fereastra apare
  // direct deschisă, fără un cadru în care să fie vizibilă, dar încă nemodală.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();

    // Elementul marcat cu `data-autofocus` primește focusul (altfel browserul îl dă primului buton/câmp).
    const preferred = dialog.querySelector('[data-autofocus]');
    if (preferred instanceof HTMLElement) preferred.focus({ preventScroll: true });

    // La scoaterea de pe pagină închidem fereastra corect, cu `close()`: abia așa browserul întoarce
    // focusul pe butonul care a deschis-o.
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  /**
   * Escape sau „înapoi” pe telefon. Oprim închiderea făcută de browser (`preventDefault`) și lăsăm
   * părintele să decidă: el scoate fereastra de pe pagină (uneori după o animație de închidere).
   * @param {Event} e
   */
  const handleCancel = (e) => {
    e.preventDefault();
    if (dismissableRef.current) onCloseRef.current?.();
  };

  /**
   * Plasă de siguranță: unele browsere închid totuși fereastra la al doilea Escape apăsat repede.
   * Dacă s-a închis așa, cât timp componenta e încă pe pagină, anunțăm părintele (sau o redeschidem,
   * dacă acum nu are voie să se închidă).
   */
  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    // Ignorăm evenimentul dacă fereastra a dispărut deja de pe pagină sau e iar deschisă. Al doilea caz apare
    // în modul de dezvoltare: React montează componenta, o demontează și o montează la loc (ca să prindă
    // greșeli), iar evenimentul `close` al primei închideri ajunge abia după redeschidere.
    if (!dialog || !dialog.isConnected || dialog.open) return;
    if (dismissableRef.current) onCloseRef.current?.();
    else if (!dialog.open) dialog.showModal();
  };

  /** Click pe fundal: ținta e chiar `<dialog>`-ul (fundalul), nu cutia sau ceva din ea. */
  const handlePointerDown = (e) => {
    pressedOnBackdrop.current = e.target === e.currentTarget;
  };
  const handleClick = (e) => {
    const onBackdrop = pressedOnBackdrop.current && e.target === e.currentTarget;
    pressedOnBackdrop.current = false;
    if (onBackdrop && dismissableRef.current) onCloseRef.current?.();
  };

  // `createPortal` pune fereastra direct în `<body>`. Pentru „top layer” n-ar fi nevoie, dar așa fereastra
  // nu moștenește fontul, culoarea sau alte stiluri de la componenta în care e scrisă în cod.
  return createPortal(
    <dialog
      ref={dialogRef}
      className={`modal ${className}`.trim()}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      {...rest}
    >
      {children}
    </dialog>,
    document.body,
  );
};

export default Modal;
