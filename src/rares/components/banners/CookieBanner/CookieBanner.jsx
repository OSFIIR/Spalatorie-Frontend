/**
 * @fileoverview Bannerul de cookie-uri: o bandă simplă, lipită de marginea de jos.
 *
 * CUM ARATĂ
 * Pe toată lățimea ecranului, jos: în stânga un titlu scurt și o frază (cu link spre detalii în termeni),
 * în dreapta două butoane de aceeași mărime, „Refuz” și „Accept”. Refuzul e la fel de ușor ca acceptarea,
 * așa cum cere legea. Pe telefon textul e deasupra, iar butoanele dedesubt, unul lângă altul.
 *
 * MODIFICAREA ALEGERII
 * Linkul „Personalizează” deschide, în aceeași bandă, câte un comutator pentru fiecare categorie
 * (statistici, hartă de click-uri). Butoanele devin atunci „Refuz tot” și „Salvează alegerea”.
 * Din „Setări cookie” (subsol) sau din pagina de termeni, banda se deschide direct cu comutatoarele,
 * poziționate pe alegerea salvată, ca userul să o poată schimba. Un „×” închide fără să salveze.
 *
 * CÂND APARE?
 * - La prima vizită, dacă nu există încă o alegere salvată (vezi `analytics/consent.js`).
 * - Oricând, din „Setări cookie” (evenimentul `OPEN_SETTINGS`).
 * - Dacă în `.env` nu e configurat niciun serviciu (`VITE_GA_ID` / `VITE_CLARITY_ID` goale), nu avem ce
 *   cere: bannerul nu apare singur. Deschis din „Setări cookie”, spune doar că folosim cookie-urile necesare.
 *
 * Componenta mai face un lucru: la pornire și la fiecare schimbare cheamă `applyConsent`, care încarcă sau
 * oprește scripturile Google / Microsoft. E montată o singură dată, în `App.jsx`, deci funcționează pe toate
 * paginile, inclusiv login.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronDown, FiChevronUp, FiX } from 'react-icons/fi';
import ToggleSwitch from '@rares/components/forms/ToggleSwitch/ToggleSwitch';
import {
  AVAILABLE,
  CONSENT_CHANGED,
  HAS_OPTIONAL_COOKIES,
  OPEN_SETTINGS,
  readConsent,
  saveConsent,
} from '@rares/analytics/consent';
import { applyConsent } from '@rares/analytics/trackers';
import './CookieBanner.scss';
import { t } from '@rares/i18n/i18n';

/** Categoriile opționale, cu textul afișat lângă comutator. Apar doar cele configurate în `.env`. */
const CATEGORIES = [
  {
    key: 'analytics',
    title: 'Statistici (Google Analytics)',
    text: 'Câte persoane folosesc aplicația și ce pagini deschid. Oprit: nu se trimite nimic către Google.',
  },
  {
    key: 'heatmap',
    title: 'Hartă de click-uri (Microsoft Clarity)',
    text: 'Unde se apasă și cât se derulează, cu textele ascunse. Oprit: nu se înregistrează nimic.',
  },
].filter((c) => AVAILABLE[c.key]);

/**
 * Alegerea salvată, ca obiect pentru comutatoare (oprit dacă nu s-a ales încă).
 *
 * @returns {{ analytics: boolean, heatmap: boolean }}
 */
const savedChoice = () => {
  const saved = readConsent();
  return { analytics: saved?.analytics ?? false, heatmap: saved?.heatmap ?? false };
};

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function CookieBanner() {
  /** `'first'` = prima vizită, `'reopened'` = deschis din setări, `null` = ascuns. */
  const [mode, setMode] = useState(() => (HAS_OPTIONAL_COOKIES && !readConsent() ? 'first' : null));
  /** `true` = se văd comutatoarele pe categorii. */
  const [custom, setCustom] = useState(false);
  const [choice, setChoice] = useState(savedChoice);

  useEffect(() => {
    if (HAS_OPTIONAL_COOKIES) applyConsent(readConsent());

    const onChanged = (e) => applyConsent(e.detail);
    const onOpen = () => {
      setChoice(savedChoice());
      setCustom(true);
      setMode('reopened');
    };
    window.addEventListener(CONSENT_CHANGED, onChanged);
    window.addEventListener(OPEN_SETTINGS, onOpen);
    return () => {
      window.removeEventListener(CONSENT_CHANGED, onChanged);
      window.removeEventListener(OPEN_SETTINGS, onOpen);
    };
  }, []);

  if (!mode) return null;

  /** Salvează alegerea și ascunde bannerul. */
  const decide = (next) => {
    saveConsent(next);
    setCustom(false);
    setMode(null);
  };

  /** Închide fără să salveze. La prima vizită bannerul rămâne până se alege ceva. */
  const close = () => {
    setCustom(false);
    setMode(HAS_OPTIONAL_COOKIES && !readConsent() ? 'first' : null);
  };

  /** Pornește sau oprește o categorie (doar în banner; se salvează la „Salvează alegerea”). */
  const toggle = (key) => setChoice((prev) => ({ ...prev, [key]: !prev[key] }));

  const what = AVAILABLE.heatmap ? 'statistici anonime și o hartă a click-urilor' : 'statistici anonime';

  if (!HAS_OPTIONAL_COOKIES) {
    return (
      <div className="cookie-banner" role="region" aria-label={t('Cookie-uri')}>
        <div className="cookie-banner__inner">
          <div className="cookie-banner__content">
            <p className="cookie-banner__title">{t('Cookie-uri')}</p>
            <p className="cookie-banner__text">
              {t(
                'Folosim doar cookie-urile necesare ca să rămâi logat și să-ți ținem minte tema. Nu folosim statistici sau reclame, deci nu ai ce modifica.',
              )}
            </p>
          </div>
          <div className="cookie-banner__actions">
            <button type="button" className="cookie-banner__btn" onClick={close}>
              {t('Am înțeles')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cookie-banner" role="region" aria-label={t('Cookie-uri')}>
      <div className="cookie-banner__inner">
        <div className="cookie-banner__content">
          <p className="cookie-banner__title">{t('Cookie-uri')}</p>
          <p className="cookie-banner__text">
            {t(
              'Folosim {what} ca să îmbunătățim aplicația, doar dacă ești de acord. Dacă refuzi, totul merge la fel.',
              { what: t(what) },
            )}{' '}
            <Link to="/termeni#cookie-uri" onClick={close}>
              {t('Află mai multe')}
            </Link>
          </p>
          <button
            type="button"
            className="cookie-banner__customize"
            onClick={() => setCustom((v) => !v)}
            aria-expanded={custom}
          >
            {t('Personalizează')}
            {custom ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
          </button>
        </div>

        <div className="cookie-banner__actions">
          {custom ? (
            <>
              <button
                type="button"
                className="cookie-banner__btn cookie-banner__btn--outline"
                onClick={() => decide({ analytics: false, heatmap: false })}
              >
                {t('Refuz tot')}
              </button>
              <button type="button" className="cookie-banner__btn" onClick={() => decide(choice)}>
                {t('Salvează alegerea')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="cookie-banner__btn cookie-banner__btn--outline"
                onClick={() => decide({ analytics: false, heatmap: false })}
              >
                {t('Refuz')}
              </button>
              <button
                type="button"
                className="cookie-banner__btn"
                onClick={() => decide({ analytics: true, heatmap: true })}
              >
                {t('Accept')}
              </button>
            </>
          )}
        </div>

        {mode === 'reopened' && (
          <button type="button" className="cookie-banner__close" onClick={close} aria-label={t('Închide')}>
            <FiX size={18} />
          </button>
        )}
      </div>

      {custom && (
        <ul className="cookie-banner__options">
          <li className="cookie-banner__option">
            <div>
              <p className="cookie-banner__option-title">{t('Necesare')}</p>
              <p className="cookie-banner__option-text">
                {t('Te țin logat și îți rețin tema. Fără ele aplicația nu merge.')}
              </p>
            </div>
            <span className="cookie-banner__always">{t('Mereu active')}</span>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.key} className="cookie-banner__option">
              <div>
                <p className="cookie-banner__option-title">{t(c.title)}</p>
                <p className="cookie-banner__option-text">{t(c.text)}</p>
              </div>
              <ToggleSwitch checked={choice[c.key]} onChange={() => toggle(c.key)} label={t(c.title)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
