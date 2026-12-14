/**
 * @fileoverview Locul unic unde apare pop-up-ul de la super admin (de ex. un anunț de eveniment).
 *
 * CUM FUNCȚIONEAZĂ
 * Serverul numără rezervările fiecărui student. Super adminul alege „la fiecare N rezervări”. După fiecare
 * rezervare reușită cerem `GET /popup/next`: serverul răspunde cu pop-up-ul doar dacă numărul de
 * rezervări al studentului e multiplu de N.
 *
 * DE CE UN „HOST” SEPARAT?
 * Înainte, doar pagina de orar cerea pop-up-ul. Rezervările făcute cu „Pornește acum” la uscătoare creșteau
 * și ele numărul de pe server, dar nimeni nu verifica apoi pop-up-ul. Dacă a N-a rezervare era un uscător,
 * pop-up-ul se pierdea până la următorul multiplu: părea că apare „cu una mai târziu”.
 * Acum orice loc care face o rezervare cheamă `checkPromoPopup()` (din `./promoPopup.js`), iar componenta asta, montată o singură
 * dată în `AppShell`, afișează fereastra. Merge și când dialogul care a făcut rezervarea s-a închis deja.
 */
import { useEffect, useState } from 'react';
import PopupModal from '@rares/components/popups/PopupModal/PopupModal';
import { SHOW_EVENT } from './promoPopup';

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function PromoPopupHost() {
  const [popup, setPopup] = useState(null);

  useEffect(() => {
    const onShow = (e) => setPopup(e.detail);
    window.addEventListener(SHOW_EVENT, onShow);
    return () => window.removeEventListener(SHOW_EVENT, onShow);
  }, []);

  if (!popup) return null;
  return <PopupModal html={popup.html} title={popup.title} onClose={() => setPopup(null)} />;
}
