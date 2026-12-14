/**
 * @fileoverview Bara de jos care anunță că s-a pierdut conexiunea live și că orarul poate fi vechi.
 *
 * DE CE?
 * Orarul se actualizează singur prin WebSocket. Dacă conexiunea cade, userul ar vedea un orar vechi fără
 * să știe (de ex. un interval „liber” care tocmai a fost rezervat). Bara îi spune asta, numără secundele
 * până la următoarea încercare și îi dă un buton „Reîncearcă acum”.
 *
 * CÂND APARE?
 * - Nu imediat: așteptăm 2 secunde (`SHOW_AFTER`). O conexiune care se reface singură într-o clipă nu
 *   trebuie să facă bara să clipească.
 * - „Fără internet”: când browserul zice că nu ai rețea deloc.
 * - Când conexiunea revine, arătăm 2 secunde „Conectat din nou” și apoi bara dispare.
 *
 * `role="status"` + `aria-live="polite"`: cititoarele de ecran anunță schimbarea textului fără să
 * întrerupă ce citeau.
 */
import { useEffect, useRef, useState } from 'react';
import { FiCheckCircle, FiRefreshCw, FiWifiOff } from 'react-icons/fi';
import { useConnectionState } from '@rares/live/connectionStatus';
import { retryLiveNow } from '@rares/live/socket';
import './ConnectionStatus.scss';
import { t } from '@rares/i18n/i18n';

/** După cât timp de deconectare apare bara, în ms. */
const SHOW_AFTER = 2000;
/** Cât rămâne vizibil mesajul „Conectat din nou”, în ms. */
const BACK_ONLINE_FOR = 2000;

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function ConnectionStatus() {
  const { status, nextRetryAt } = useConnectionState();
  const lost = status === 'reconnecting' || status === 'offline';

  /** `'hidden'` | `'lost'` | `'back'` — ce arată bara acum. */
  const [view, setView] = useState('hidden');
  const [now, setNow] = useState(() => Date.now());
  const wasShown = useRef(false);

  useEffect(() => {
    if (lost) {
      const timer = setTimeout(() => {
        wasShown.current = true;
        setView('lost');
      }, SHOW_AFTER);
      return () => clearTimeout(timer);
    }
    if (status === 'connected' && wasShown.current) {
      wasShown.current = false;
      setView('back');
      const timer = setTimeout(() => setView('hidden'), BACK_ONLINE_FOR);
      return () => clearTimeout(timer);
    }
    wasShown.current = false;
    setView('hidden');
    return undefined;
  }, [lost, status]);

  // Ceasul pentru „încercăm din nou în 8 s”: avansează o dată pe secundă cât e vizibilă bara.
  useEffect(() => {
    if (view !== 'lost') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [view]);

  if (view === 'hidden') return null;

  if (view === 'back') {
    return (
      <div className="conn-status conn-status--ok" role="status" aria-live="polite">
        <FiCheckCircle aria-hidden="true" />
        <span>{t('Conectat din nou. Orarul e la zi.')}</span>
      </div>
    );
  }

  const seconds = nextRetryAt ? Math.max(0, Math.ceil((nextRetryAt - now) / 1000)) : 0;
  const offline = status === 'offline';

  return (
    <div className="conn-status" role="status" aria-live="polite">
      <FiWifiOff aria-hidden="true" />
      <span className="conn-status__text">
        {offline ? t('Nu ai conexiune la internet.') : t('Conexiunea live s-a pierdut.')}{' '}
        <span className="conn-status__sub">
          Orarul poate fi vechi.{' '}
          {offline
            ? t('Ne reconectăm singuri când revine rețeaua.')
            : seconds > 0
              ? t('Încercăm din nou în {seconds} s.', { seconds })
              : t('Ne reconectăm...')}
        </span>
      </span>
      {!offline && (
        <button type="button" className="conn-status__btn" onClick={retryLiveNow}>
          <FiRefreshCw aria-hidden="true" /> {t('Reîncearcă acum')}
        </button>
      )}
    </div>
  );
}
