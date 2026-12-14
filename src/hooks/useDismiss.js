/**
 * @fileoverview Hook care închide un meniu sau o fereastră la click în afara ei sau la tasta Escape.
 *
 * CE E UN `ref`?
 * `useRef()` creează o „cutie” în care React pune elementul HTML real (`<div ref={ref}>`).
 * Cu `ref.current.contains(e.target)` aflăm dacă click-ul a fost în interiorul elementului.
 *
 * DE CE ASCULTĂM PE `document`?
 * Un click în afara meniului nu ajunge la meniu. Ascultăm pe tot documentul și verificăm noi unde a fost.
 * Ascultătorii se pun doar cât timp meniul e deschis (`open`) și se scot la închidere (cleanup).
 */
import { useEffect } from 'react';

/**
 * @param {{ current: HTMLElement | null }} ref Elementul meniului.
 * @param {boolean} open Dacă meniul e deschis acum.
 * @param {() => void} onClose Ce să facă la închidere (de obicei `setOpen(false)`).
 *
 * @example
 * const ref = useRef(null);
 * const [open, setOpen] = useState(false);
 * useDismiss(ref, open, () => setOpen(false));
 * return <div ref={ref}>...</div>;
 */
export function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ref, open, onClose]);
}
