/**
 * @fileoverview Cardul „Camere speciale” din Setări: camerele cu nume, în afara intervalelor de numere.
 *
 * CE SUNT CAMERELE SPECIALE?
 * Intervalele (ex. 1–20, 101–120) acoperă camerele numerotate. Unele camere nu încap acolo: `12A`,
 * `Mansardă`, `Izolator`. Pe acestea adminul le adaugă aici, una câte una. Studenții le găsesc apoi în
 * aceeași listă ca restul camerelor, când își aleg camera (vezi `RoomPicker`).
 *
 * DE CE UN CARD SEPARAT, CU BUTON DE SALVARE PROPRIU?
 * Camerele speciale se adaugă și se modifică independent de restul datelor căminului. Cardul trimite
 * la server doar lista lor (`camereSpeciale`), deci o greșeală aici nu blochează salvarea emailului sau
 * a documentelor, și invers.
 *
 * DRAFT
 * Ca în `CaminDetailsCard`: `draft` e lista editată, `null` = neatinsă (se arată lista salvată).
 * Fiecare rând se poate redenumi sau șterge; „Adaugă cameră specială” adaugă un rând gol.
 * La salvare trimitem lista întreagă: serverul o înlocuiește pe cea veche.
 *
 * REGULI (verificate și de server)
 * - numele e completat, are cel mult 30 de caractere și doar litere, cifre, spații, puncte, cratime;
 * - nu se repetă și nu dublează o cameră din intervale (ex. „12” când există intervalul 1–20);
 * - nu poți scoate o cameră specială în care stau studenți (serverul răspunde `NoPermission`).
 */
import { useState } from 'react';
import { FiPlus, FiX } from 'react-icons/fi';
import { caminApi } from '@rares/api/caminApi';
import { useCamin } from '@rares/hooks/useCamin';
import { forgetRoomOptions } from '@rares/hooks/useRoomOptions';
import { userMessage } from '@rares/api/errors';
import { logError } from '@rares/utils/logger';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import FormField from '@rares/components/forms/FormField/FormField';
import { SPECIAL_ROOM_MAX, cleanSpecialRoom, roomsFromRanges, specialRoomError } from '@rares/models/roomsModel';
import './CaminDetailsCard.scss';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

/**
 * Numele camerelor speciale salvate, din răspunsul serverului.
 *
 * @param {object | null} camin `CaminResponse`.
 * @returns {string[]}
 */
const savedSpecials = (camin) => (camin?.camereSpeciale ?? []).map((c) => String(c.cameraName ?? '')).filter(Boolean);

/**
 * Verifică fiecare rând față de rândurile de deasupra lui și față de intervale.
 * Un nume repetat e marcat doar la a doua apariție, ca prima să rămână validă.
 *
 * @param {string[]} list Numele din formular, necurățate.
 * @param {number[]} rangeRooms Camerele din intervalele căminului.
 * @returns {(string | null)[]} Eroarea fiecărui rând (`null` = rândul e bun).
 */
const validateList = (list, rangeRooms) =>
  list.map((name, index) => {
    const others = list.slice(0, index).map(cleanSpecialRoom);
    return specialRoomError(cleanSpecialRoom(name), { specials: others, rangeRooms });
  });

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function SpecialRoomsCard() {
  const { camin } = useCamin();
  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mesajul „Nu s-a salvat” de lângă buton, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  if (!camin) return null;

  const saved = savedSpecials(camin);
  const list = draft ?? saved;
  const cleaned = list.map(cleanSpecialRoom);
  const rangeRooms = roomsFromRanges(camin.camere ?? []);
  const errors = validateList(list, rangeRooms);
  const hasErrors = errors.some(Boolean);
  const dirty = cleaned.length !== saved.length || cleaned.some((name, i) => name !== saved[i]);

  /** @param {string[]} next */
  const update = (next) => setDraft(next);

  const handleSave = async () => {
    if (!dirty || saving) return;
    if (hasErrors) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await caminApi.update({ camereSpeciale: cleaned.map((cameraName) => ({ cameraName })) });
      // Lista de camere ținută minte pentru `RoomPicker` e acum veche: o cerem din nou data viitoare.
      forgetRoomOptions(camin.caminName);
      setDraft(null);
      setShowErrors(false);
      toast_success(t('Camerele speciale au fost salvate.'));
    } catch (err) {
      logError('admin:special-rooms', err);
      const message =
        err?.code === 'NoPermission'
          ? t('Una dintre camerele scoase are studenți în ea. Mută-i întâi în altă cameră.')
          : userMessage(err);
      toast_error(message);
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-panel__card camin-details">
      <h3 className="admin-panel__card-title">{t('Camere speciale')}</h3>
      <p className="admin-panel__card-desc">
        {t(
          'Camerele care nu intră în intervalele de numere, de exemplu 12A sau Mansardă. Studenții le găsesc în aceeași listă cu restul camerelor.',
        )}
      </p>

      <div className="camin-details__rooms">
        {list.length === 0 && <p className="camin-details__rooms-empty">{t('Căminul nu are camere speciale.')}</p>}
        {list.map((name, index) => (
          <div key={index} className="camin-details__range">
            <div className="camin-details__row">
              <FormField
                label={t('Camera {number}', { number: index + 1 })}
                value={name}
                maxLength={SPECIAL_ROOM_MAX}
                // Un rând nou (gol) primește focusul, ca adminul să scrie direct numele camerei.
                // `autoFocus` acționează doar când rândul apare, nu la fiecare randare.
                autoFocus={name === '' && index === list.length - 1}
                onChange={(e) => update(list.map((n, i) => (i === index ? e.target.value : n)))}
                disabled={saving}
                error={showErrors ? (errors[index] ?? undefined) : undefined}
              />
              <button
                type="button"
                className="camin-details__remove"
                onClick={() => update(list.filter((_, i) => i !== index))}
                disabled={saving}
                aria-label={t('Șterge camera {room}', { room: cleaned[index] || index + 1 })}
              >
                <FiX size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        <button type="button" className="camin-details__add" onClick={() => update([...list, ''])} disabled={saving}>
          <FiPlus size={16} aria-hidden="true" /> {t('Adaugă cameră specială')}
        </button>
      </div>

      <SaveError message={saveError} />

      <div className="camin-details__actions">
        <button
          type="button"
          className="admin-panel__btn-reset"
          onClick={() => {
            setDraft(null);
            setShowErrors(false);
          }}
          disabled={!dirty || saving}
        >
          {t('Renunță')}
        </button>
        <button type="button" className="admin-panel__btn-save" onClick={handleSave} disabled={!dirty || saving}>
          {saving ? t('Se salvează...') : t('Salvează camerele speciale')}
        </button>
      </div>
    </section>
  );
}
