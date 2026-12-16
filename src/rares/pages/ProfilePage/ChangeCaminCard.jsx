/**
 * @fileoverview Cardul „Căminul” din profil: mutarea userului în alt cămin.
 *
 * FLUX ÎN DOI PAȘI
 * 1. „Schimbă căminul” verifică datele și deschide o fereastră de confirmare (`confirming`).
 * 2. „Da, mută-mă” trimite cererea. Mutarea are consecințe (contul redevine neaprobat, un admin își
 *    pierde rolul), de aceea cerem confirmare explicită.
 * După succes, sesiunea primește userul cu noul cămin: cache-ul se golește și toată aplicația
 * afișează automat datele noului cămin. Fereastra de confirmare se închide, formularul se golește și
 * apare un mesaj verde care spune că mutarea a reușit și contul așteaptă aprobarea.
 *
 * Camera se alege din camerele noului cămin (`useRoomOptions` + `RoomPicker`). Până alegi căminul,
 * câmpul e blocat; când schimbi căminul, camera aleasă se golește.
 *
 * `id="schimba-camin"` lasă banda „căminul tău nu mai există” (`DeletedCaminNotice`) să trimită userul
 * direct la acest card, cu un link `#schimba-camin`.
 */
import { useEffect, useState } from 'react';
import { FiHome } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { caminApi } from '@rares/api/caminApi';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { CAMINE } from '@rares/config/env';
import RoomPicker from '@rares/components/forms/RoomPicker/RoomPicker';
import { useRoomOptions } from '@rares/hooks/useRoomOptions';
import { matchRoom, roomChoiceError } from '@rares/models/roomsModel';
import ConfirmDialog from '@rares/components/ui/ConfirmDialog/ConfirmDialog';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

/**
 * Poziția căminului în lista oficială, pentru sortare (P1, P2, ... în ordinea corectă, nu alfabetică).
 *
 * @param {string} name
 * @returns {number}
 */
const order = (name) => {
  const i = CAMINE.indexOf(name);
  return i === -1 ? CAMINE.length : i;
};

/**
 * @returns {import('react').JSX.Element}
 */
const ChangeCaminCard = () => {
  const { user, changeCamin } = useSession();
  const [camine, setCamine] = useState(null);
  const [camin, setCamin] = useState('');
  const [room, setRoom] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Mesajul „Nu s-a salvat” din formular, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let active = true;
    caminApi
      .names()
      .then((names) => {
        if (!active) return;
        setCamine(
          [...new Set(names)]
            .filter((name) => name !== user?.camin)
            .sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true })),
        );
      })
      .catch((err) => {
        if (!active) return;
        setCamine([]);
        toast_error(userMessage(err));
      });
    return () => {
      active = false;
    };
  }, [user?.camin]);

  const list = camine ?? [];
  const caminChosen = list.includes(camin);
  const rooms = useRoomOptions(caminChosen ? camin : null);
  const roomError = roomChoiceError(room, rooms.options);
  const errors = {
    ...(caminChosen ? {} : { camin: t('Alege noul cămin.') }),
    ...(roomError ? { room: roomError } : {}),
  };
  const visible = showErrors ? errors : {};
  const isAdmin = user?.role === 'ADMIN';

  /** Pasul 1: validează și deschide confirmarea. */
  const handleContinue = () => {
    setSaveError(null);
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setConfirming(true);
  };

  /** Pasul 2: trimite mutarea. */
  const handleConfirm = async () => {
    setBusy(true);
    try {
      // Forma exactă din listă („mansardă” → „Mansardă”), ca serverul să recunoască camera.
      const moved = await changeCamin({ camin, room: matchRoom(room, rooms.options ?? []) ?? room.trim() });
      // Reușită: `changeCamin` a pus deja userul nou în sesiune, deci restul aplicației (căminul din antet,
      // banda „așteaptă aprobarea”) se actualizează singur. Aici doar închidem fereastra, golim formularul
      // (căminul ales e acum căminul tău, nu mai apare în listă) și spunem userului ce s-a întâmplat.
      setCamin('');
      setRoom('');
      setShowErrors(false);
      toast_success(
        t('Te-ai mutat în {camin}. Contul tău așteaptă aprobarea unui administrator din {camin}.', {
          camin: moved?.camin || camin,
        }),
      );
    } catch (err) {
      const message = userMessage(err);
      toast_error(message);
      // Pe lângă toast, mesajul rămâne în formular, ca userul să vadă clar că modificarea nu s-a păstrat.
      setSaveError(message);
    } finally {
      // Și la reușită, și la eroare: fereastra se închide și butoanele se deblochează.
      setConfirming(false);
      setBusy(false);
    }
  };

  return (
    <section id="schimba-camin" className="profile-page__card profile-page__card--anchor">
      <h3 className="profile-page__card-title">
        <FiHome size={18} aria-hidden="true" />
        {t('Căminul')}
      </h3>
      <p className="profile-page__card-desc">
        {t('Acum ești în căminul')} <strong>{user?.camin}</strong>
        {t(', camera {room}.', { room: user?.room })}{' '}
        {t(
          'Dacă te-ai mutat, alege noul cămin și camera. După mutare, contul trebuie aprobat de un administrator al noului cămin.',
        )}
      </p>

      <div className="form-field">
        <label htmlFor="profile-camin" className="form-field__label">
          {t('Noul cămin')}
        </label>
        <select
          id="profile-camin"
          className={`form-field__input ${visible.camin ? 'form-field__input--invalid' : ''}`}
          value={camin}
          onChange={(e) => {
            // Alt cămin = altă listă de camere: camera aleasă înainte nu mai e valabilă.
            if (e.target.value !== camin) setRoom('');
            setCamin(e.target.value);
          }}
          disabled={busy || camine === null || list.length === 0}
        >
          <option value="">{camine === null ? t('Se încarcă căminele...') : t('Alege căminul')}</option>
          {list.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {camine !== null && list.length === 0 && (
          <p className="form-field__hint">{t('Nu există alt cămin înregistrat în aplicație.')}</p>
        )}
        {visible.camin && list.length > 0 && <p className="form-field__error">{visible.camin}</p>}
      </div>

      <RoomPicker
        id="profile-new-room"
        label={t('Camera în noul cămin')}
        value={room}
        onChange={setRoom}
        options={rooms.options}
        loading={rooms.loading}
        disabled={busy || !caminChosen}
        disabledText={t('Alege întâi căminul')}
        error={visible.room}
      />

      <button
        type="button"
        className="profile-page__btn profile-page__btn--primary"
        onClick={handleContinue}
        disabled={busy || list.length === 0}
      >
        {t('Schimbă căminul')}
      </button>

      <SaveError message={saveError} title={t('Nu te-ai mutat.')} />

      {confirming && (
        <ConfirmDialog
          title={t('Te muți în alt cămin?')}
          text={
            isAdmin
              ? t(
                  'Te muți în {camin}, camera {room}. Pierzi rolul de administrator în {oldCamin}, iar contul trebuie aprobat din nou de un administrator din {camin}.',
                  { camin, room: room.trim(), oldCamin: user?.camin },
                )
              : t(
                  'Te muți în {camin}, camera {room}. Până te aprobă un administrator din {camin}, nu vei putea face rezervări.',
                  { camin, room: room.trim() },
                )
          }
          confirmLabel={t('Da, mută-mă')}
          danger
          busy={busy}
          onConfirm={handleConfirm}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  );
};

export default ChangeCaminCard;
