/**
 * @fileoverview Pagina „Înregistrează-ți căminul” (`/camin-nou`), sub formă de formular pe pași (wizard).
 *
 * DE CE PE PAȘI?
 * Formularul are ~25 de câmpuri și câteva explicații lungi (parola de aplicație Gmail, limitele de emailuri).
 * Pe o singură pagină ar fi copleșitor. Împărțit în 6 pași, fiecare cu un singur subiect, userul se
 * concentrează pe puține lucruri odată și primește erorile chiar la pasul în care a greșit.
 *
 * CUM E ORGANIZAT
 * - `createCaminModel.js`: valorile inițiale, validarea, ce câmpuri ține fiecare pas, corpul cererii.
 * - `steps/*.jsx`: câte o componentă pentru fiecare pas; primesc același obiect `form`.
 * - pagina de față: ține starea (valori, pas curent), decide când se poate trece mai departe și trimite.
 *
 * FLUXUL
 * 1. „Continuă” validează doar câmpurile pasului curent. Dacă au erori, le afișează și rămâne pe loc.
 * 2. „Înapoi” sau click pe un pas deja parcurs (în `Stepper`) te întoarce fără validare.
 * 3. Pe ultimul pas, după rezumat, adminul bifează acceptarea și citește termenii în fereastra pop-up.
 * 4. „Creează căminul” validează tot. Dacă există o eroare într-un pas anterior, te duce la el.
 * 5. La succes, contul adminului e creat și logat automat, apoi ajunge în aplicație.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { caminApi } from '@rares/api/caminApi';
import { userMessage } from '@rares/api/errors';
import { toast_error } from '@rares/utils/Toasts';
import { joinName } from '@rares/models/userModel';
import { cleanProfile } from '@rares/models/profileModel';
import AuthLayout from '@rares/components/layout/AuthLayout/AuthLayout';
import Stepper from '@rares/components/ui/Stepper/Stepper';
const TURNSTILE_ENABLED =
  import.meta.env.VITE_CAPTCHA_PROVIDER !== 'none' &&
  Boolean(import.meta.env.VITE_CAPTCHA_SITE_KEY || import.meta.env.VITE_TURNSTILE_SITE_KEY);
import { INITIAL, STEPS, stepHasErrors, toCreatePayload, validate } from './createCaminModel';
import AdminStep from './steps/AdminStep';
import CaminStep from './steps/CaminStep';
import EmailStep from './steps/EmailStep';
import RoomsStep from './steps/RoomsStep';
import DocumentsStep from './steps/DocumentsStep';
import ReviewStep from './steps/ReviewStep';
import './CreateCaminPage.scss';
import { t } from '@rares/i18n/i18n';

/** Componenta fiecărui pas, în aceeași ordine ca `STEPS`. */
const STEP_COMPONENTS = [AdminStep, CaminStep, EmailStep, RoomsStep, DocumentsStep];

/**
 * @returns {import('react').JSX.Element}
 */
export default function CreateCaminPage() {
  const { login } = useSession();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL);
  const [step, setStep] = useState(0);
  const [touchedSteps, setTouchedSteps] = useState(() => new Set());
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const bodyRef = useRef(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const first = bodyRef.current?.querySelector(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not(:disabled):not([readonly]), select:not(:disabled), textarea:not(:disabled)',
      );
      first?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [step]);

  const errors = validate(values);
  const isLast = step === STEPS.length - 1;

  /**
   * Erorile de afișat: doar pentru pașii pe care userul a încercat să-i treacă (sau pe care i-a trimis).
   * Așa nu vede mesaje roșii pe câmpuri pe care încă nu le-a completat.
   */
  const visible = Object.fromEntries(
    Object.entries(errors).filter(([field]) =>
      STEPS.some((s, index) => touchedSteps.has(index) && s.fields.includes(field)),
    ),
  );

  /** Marchează un pas ca „încercat”, ca erorile lui să devină vizibile. */
  const touch = (index) => setTouchedSteps((prev) => new Set(prev).add(index));

  /** Obiectul comun primit de fiecare pas. */
  const form = {
    values,
    errors: visible,
    disabled: submitting,
    change: (key) => (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setValues((v) => ({ ...v, [key]: value }));
    },
    set: (patch) => setValues((v) => ({ ...v, ...patch })),
  };

  /**
   * Schimbă pasul și duce pagina sus, ca noul pas să înceapă de la titlu.
   *
   * @param {number} index
   */
  const goTo = (index) => {
    setStep(index);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  /** „Continuă”: trece mai departe doar dacă pasul curent nu are erori. */
  const handleNext = () => {
    touch(step);
    if (stepHasErrors(errors, step)) return;
    goTo(step + 1);
  };

  /** Trimite formularul de pe ultimul pas. */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLast) {
      handleNext();
      return;
    }
    if (submitting) return;

    setTouchedSteps(new Set(STEPS.map((_, index) => index)));
    const firstBad = STEPS.findIndex((_, index) => stepHasErrors(errors, index));
    if (firstBad !== -1) {
      if (firstBad !== step) goTo(firstBad);
      return;
    }

    const profile = cleanProfile(values);
    if (TURNSTILE_ENABLED && !captchaToken) {
      toast_error(t('Te rugăm să confirmi verificarea CAPTCHA.'));
      return;
    }
    setSubmitting(true);
    try {
      const payload = toCreatePayload(values, profile, joinName);
      if (captchaToken) payload.captchaToken = captchaToken;
      await caminApi.create(
        payload,
        values.documents.map((d) => d.file),
      );
      await login(profile.email, values.password);
      navigate('/', { replace: true });
    } catch (err) {
      toast_error(userMessage(err));
      setCaptchaToken(null);
      setCaptchaResetKey((k) => k + 1);
      setSubmitting(false);
    }
  };

  const StepComponent = STEP_COMPONENTS[step];

  return (
    <AuthLayout
      wide
      subtitle={t('Înregistrează un cămin nou')}
      footer={
        <>
          {t('Căminul are deja cont?')} <Link to="/login">{t('Intră în cont')}</Link>
        </>
      }
    >
      <form className="auth-page__card create-camin" onSubmit={handleSubmit} noValidate>
        <Stepper steps={STEPS} current={step} onSelect={goTo} />

        <h2 className="create-camin__title">{t(STEPS[step].title)}</h2>

        <div ref={bodyRef} key={step} className="create-camin__body">
          {isLast ? (
            <ReviewStep
              form={form}
              onEditStep={goTo}
              onCaptchaToken={setCaptchaToken}
              captchaResetKey={captchaResetKey}
            />
          ) : (
            <StepComponent form={form} />
          )}
        </div>

        <div className="create-camin__nav">
          {step > 0 && (
            <button
              type="button"
              className="auth-page__secondary create-camin__back"
              onClick={() => goTo(step - 1)}
              disabled={submitting}
            >
              <FiArrowLeft size={16} aria-hidden="true" /> {t('Înapoi')}
            </button>
          )}
          <button
            type="submit"
            className="auth-page__submit create-camin__next"
            disabled={submitting || (isLast && (!values.accepted || (TURNSTILE_ENABLED && !captchaToken)))}
          >
            {isLast ? (
              submitting ? (
                t('Se creează...')
              ) : (
                t('Creează căminul')
              )
            ) : (
              <>
                {t('Continuă')} <FiArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
