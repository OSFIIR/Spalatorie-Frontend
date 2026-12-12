/**
 * @fileoverview Pagina de creare cont (`/inregistrare`).
 *
 * FLUX
 * 1. La deschidere cerem lista căminelor existente (`caminApi.names()`), pentru câmpul „Cămin”.
 * 2. Userul completează datele. Regulile sunt în `models/profileModel.js`.
 *    Camera se alege din camerele căminului ales (`useRoomOptions` + `RoomPicker`), de aceea câmpul
 *    „Cămin” stă înaintea câmpului „Cameră”: întâi alegi căminul, apoi îi vezi camerele.
 *    Dacă schimbi căminul, camera aleasă se golește (nu mai e din lista noului cămin).
 * 3. La trimitere, `register` creează contul și face login automat.
 * 4. Contul nou e NEAPROBAT: userul intră în aplicație, vede orarul și un banner, dar nu poate rezerva
 *    până nu-l aprobă un admin al căminului.
 *
 * `let active = true` în `useEffect`: dacă userul părăsește pagina înainte să vină lista de cămine,
 * cleanup-ul pune `active = false` și nu mai setăm state pe o componentă care nu mai există.
 *
 * TIPARUL FORMULARELOR DIN APLICAȚIE (îl vei regăsi în toate formularele)
 * - `values` (state) ține ce a scris userul. Fiecare input are `value={values.x}` și
 *   `onChange={handleChange('x')}`: React e „sursa adevărului”, input-ul doar afișează („input controlat”).
 * - `errors` NU e state: se calculează din `values` la fiecare randare, deci e mereu la zi.
 * - `showErrors` devine `true` abia după primul „Trimite”, ca să nu certăm userul cât încă scrie.
 * - `submitting` blochează butonul cât timp așteptăm serverul (fără trimiteri duble).
 * - `e.preventDefault()` oprește comportamentul implicit al browserului (reîncărcarea paginii la submit).
 * - `noValidate` pe `<form>` dezactivează mesajele native ale browserului; le afișăm pe ale noastre.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { caminApi } from '@/api/caminApi';
import { userMessage } from '@/api/errors';
import { toast_error } from '@/utils/Toasts';
import {
  PROFILE_FIELDS,
  EMPTY_PROFILE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  cleanProfile,
  validateProfile,
  validatePassword,
} from '@/models/profileModel';
import { CAMINE, DEFAULT_CAMIN } from '@/config/env';
import AuthLayout from '@/components/layout/AuthLayout/AuthLayout';
import FormField from '@/components/forms/FormField/FormField';
import TermsDialog from '@/components/legal/TermsDialog/TermsDialog';
import RoomPicker from '@/components/forms/RoomPicker/RoomPicker';
import { useRoomOptions } from '@/hooks/useRoomOptions';
import { matchRoom, roomChoiceError } from '@/models/roomsModel';
import { t } from '@/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
const RegisterPage = () => {
  const { register } = useSession();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    ...EMPTY_PROFILE,
    camin: DEFAULT_CAMIN,
    password: '',
    passwordConfirm: '',
    accepted: false,
    // Bifa pentru noutățile OSFIIR pornește BIFATĂ: cine nu le vrea o debifează singur înainte
    // de a crea contul (sau oricând mai târziu, din profil).
    emailing: true,
  });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [camine, setCamine] = useState(null);
  /** Fereastra cu termenii e deschisă (după ce userul a bifat „Accept termenii”). */
  const [termsOpen, setTermsOpen] = useState(false);

  /**
   * Bifa de acceptare: debifarea merge direct; bifarea deschide întâi termenii, iar bifa se pune doar
   * dacă userul apasă „Accept termenii” în fereastră.
   */
  const handleAcceptChange = (e) => {
    if (e.target.checked) setTermsOpen(true);
    else setValues((v) => ({ ...v, accepted: false }));
  };

  useEffect(() => {
    caminApi
      .names()
      .then((names) => {
        const order = (name) => {
          const i = CAMINE.indexOf(name);
          return i === -1 ? CAMINE.length : i;
        };
        const sorted = [...new Set(names)].sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true }));
        setCamine(sorted);
        setValues((v) => (sorted.includes(v.camin) ? v : { ...v, camin: sorted.length === 1 ? sorted[0] : '' }));
      })
      .catch((err) => {
        setCamine([]);
        toast_error(userMessage(err));
      });
  }, []);

  const camineLoading = camine === null;
  const camineList = camine ?? [];
  const caminChosen = camineList.includes(values.camin);
  const rooms = useRoomOptions(caminChosen ? values.camin : null);

  const roomError = roomChoiceError(values.room, rooms.options);
  const errors = {
    ...validateProfile(values),
    ...(roomError ? { room: roomError } : {}),
    ...validatePassword(values.password, values.passwordConfirm),
    ...(camineList.includes(values.camin) ? {} : { camin: t('Alege căminul.') }),
    ...(values.accepted ? {} : { accepted: t('Trebuie să accepți termenii și condițiile.') }),
  };
  const visibleErrors = showErrors ? errors : {};

  /**
   * Handler `onChange` pentru un câmp. La checkbox citim `checked` (bifat/nebifat), nu `value`.
   *
   * @param {string} key
   */
  const handleChange = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    // Alt cămin = altă listă de camere: camera aleasă înainte nu mai e valabilă.
    setValues((v) => ({ ...v, [key]: value, ...(key === 'camin' && value !== v.camin ? { room: '' } : {}) }));
  };

  /**
   * Validează și creează contul.
   *
   * @param {import('react').FormEvent} e
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        ...cleanProfile(values),
        // Forma exactă din listă („mansardă” → „Mansardă”), ca serverul să recunoască camera.
        room: matchRoom(values.room, rooms.options ?? []) ?? cleanProfile(values).room,
        camin: values.camin,
        accepted: values.accepted,
        emailing: values.emailing,
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      toast_error(userMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      subtitle={t('Creează un cont')}
      footer={<>{t('Ai deja cont?')} <Link to="/login">{t('Intră în cont')}</Link></>}
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        {PROFILE_FIELDS.filter((field) => field.key !== 'room').map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            type={field.type}
            autoComplete={field.autoComplete}
            inputMode={field.inputMode}
            value={values[field.key]}
            onChange={handleChange(field.key)}
            disabled={submitting}
            error={visibleErrors[field.key]}
          />
        ))}

        <div className="form-field">
          <label htmlFor="register-camin" className="form-field__label">{t('Cămin')}</label>
          <select
            id="register-camin"
            className={`form-field__input ${visibleErrors.camin ? 'form-field__input--invalid' : ''}`}
            value={values.camin}
            onChange={handleChange('camin')}
            disabled={submitting || camineLoading || camineList.length === 0}
          >
            <option value="">
              {camineLoading ? t('Se încarcă căminele...') : t('Alege căminul')}
            </option>
            {camineList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {!camineLoading && camineList.length === 0 && (
            <p className="form-field__hint">{t('Niciun cămin nu este încă înregistrat în aplicație.')}</p>
          )}
          {visibleErrors.camin && camineList.length > 0 && (
            <p className="form-field__error">{visibleErrors.camin}</p>
          )}
        </div>

        <RoomPicker
          label={t('Cameră')}
          value={values.room}
          onChange={(room) => setValues((v) => ({ ...v, room }))}
          options={rooms.options}
          loading={rooms.loading}
          disabled={submitting || !caminChosen}
          disabledText={t('Alege întâi căminul')}
          error={visibleErrors.room}
        />

        <FormField
          label={t('Parolă')}
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange('password')}
          disabled={submitting}
          error={visibleErrors.password}
          hint={t('Între {min} și {max} de caractere.', { min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })}
        />
        <FormField
          label={t('Confirmă parola')}
          type="password"
          autoComplete="new-password"
          value={values.passwordConfirm}
          onChange={handleChange('passwordConfirm')}
          disabled={submitting}
          error={visibleErrors.passwordConfirm}
        />

        <label className="auth-page__check">
          <input
            type="checkbox"
            checked={values.accepted}
            onChange={handleAcceptChange}
            disabled={submitting}
          />
          <span>
            {t('Am citit și accept')}{' '}
            <button type="button" className="auth-page__inline-link" onClick={() => setTermsOpen(true)}>
              {t('termenii și condițiile')}
            </button>{' '}
            {t('și regulamentul spălătoriei.')}
          </span>
        </label>
        {visibleErrors.accepted && <p className="form-field__error">{visibleErrors.accepted}</p>}
        {/* Bifă OPȚIONALĂ, separată de termeni, pornită implicit: contul se creează și dacă userul
            o debifează. Nu o legăm de termeni, ca renunțarea la noutăți să nu blocheze înregistrarea. */}
        <label className="auth-page__check">
          <input
            type="checkbox"
            checked={values.emailing}
            onChange={handleChange('emailing')}
            disabled={submitting}
          />
          <span>
            {t('Vreau să primesc emailuri cu noutăți de la OSFIIR. Poți renunța oricând din profil.')}
          </span>
        </label>

        {termsOpen && (
          <TermsDialog
            // Ca la cămin nou: „Accept termenii” se activează doar după ce userul derulează textul
            // până la capăt ȘI au trecut 30 de secunde de la deschiderea ferestrei.
            requireScroll
            minReadSeconds={30}
            onAccept={() => {
              setValues((v) => ({ ...v, accepted: true }));
              setTermsOpen(false);
            }}
            onClose={() => setTermsOpen(false)}
          />
        )}

        <button type="submit" className="auth-page__submit" disabled={submitting}>
          {submitting ? t('Se încarcă...') : t('Creează contul')}
        </button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
