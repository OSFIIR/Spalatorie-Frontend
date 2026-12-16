/**
 * @fileoverview Câmpul „Cameră”: scrii primele caractere și alegi din listă, sau deschizi toată lista.
 *
 * CE FACE, PE SCURT
 * - Când scrii („1”, „man”), sub câmp apar doar camerele potrivite: întâi cele care încep cu textul
 *   scris, apoi cele care îl conțin. E partea de „autocomplete”.
 * - Săgeata din dreapta deschide toată lista, ca un select obișnuit. E utilă când nu știi cum se
 *   numește exact o cameră specială.
 * - Din tastatură: ↓/↑ mută selecția, Enter alege, Esc închide lista.
 * - Când ieși din câmp, dacă textul e o cameră din listă scrisă puțin altfel („012”, „mansardă”),
 *   îl înlocuim cu forma exactă („12”, „Mansardă”), cea salvată de admin.
 *
 * DE UNDE VIN CAMERELE
 * Componenta nu încarcă nimic: primește lista gata făcută (`options`), de obicei din `useRoomOptions`.
 * Dacă lista nu s-a putut încărca (`options === null` și nu mai e în încărcare), câmpul devine un
 * input simplu, ca userul să nu fie blocat.
 *
 * ACCESIBILITATE
 * Folosește tiparul ARIA „combobox”: câmpul are `role="combobox"`, lista `role="listbox"`, fiecare
 * cameră `role="option"`. `aria-activedescendant` spune cititorului de ecran ce cameră e selectată
 * cu săgețile, fără să mutăm focusul din câmp.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { matchRoom } from '@rares/models/roomsModel';
import './RoomPicker.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Filtrează camerele după textul scris: întâi cele care încep cu el, apoi cele care îl conțin.
 *
 * @param {string[]} options
 * @param {string} query
 * @returns {string[]}
 */
const filterRooms = (options, query) => {
  const q = query.trim().toLocaleLowerCase('ro');
  if (!q) return options;
  const starts = [];
  const contains = [];
  options.forEach((option) => {
    const lower = option.toLocaleLowerCase('ro');
    if (lower.startsWith(q)) starts.push(option);
    else if (lower.includes(q)) contains.push(option);
  });
  return [...starts, ...contains];
};

/**
 * @param {object} props
 * @param {string} props.label Eticheta câmpului (ex. „Cameră”).
 * @param {string} props.value Camera aleasă sau textul scris până acum.
 * @param {(value: string) => void} props.onChange Chemată la fiecare literă și la alegerea unei camere.
 * @param {string[] | null} props.options Camerele din care se alege; `null` = lista lipsește.
 * @param {boolean} [props.loading] Lista încă se încarcă.
 * @param {boolean} [props.disabled]
 * @param {string} [props.disabledText] Textul din câmp când e blocat (ex. „Alege întâi căminul”).
 * @param {string} [props.error] Mesajul de eroare de sub câmp.
 * @param {string} [props.hint] Explicația de sub câmp, când nu e nicio eroare.
 * @param {string} [props.id] Id-ul câmpului (altfel se generează unul).
 * @returns {import('react').JSX.Element}
 */
export default function RoomPicker({
  label,
  value,
  onChange,
  options,
  loading = false,
  disabled = false,
  disabledText,
  placeholder: placeholderProp,
  loadingText,
  emptyText,
  showAllLabel,
  error,
  hint,
  id: idProp,
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const listId = `${id}-list`;
  const messageId = `${id}-msg`;

  const [open, setOpen] = useState(false);
  /** `true` când lista a fost deschisă cu săgeata: atunci o arătăm întreagă, nefiltrată. */
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const hasList = Array.isArray(options);
  const unavailable = !loading && !hasList;
  const blocked = disabled || loading;

  const visible = useMemo(() => {
    if (!hasList) return [];
    return showAll ? options : filterRooms(options, value);
  }, [hasList, options, showAll, value]);

  const listOpen = open && hasList && !blocked;
  const activeIndex = Math.min(active, Math.max(visible.length - 1, 0));
  const listRef = useRef(null);

  // Camera selectată (cu săgețile sau camera aleasă deja, când deschizi toată lista) trebuie să se
  // vadă: dacă e mai jos în listă, o derulăm până la ea. `block: 'nearest'` derulează doar cât e nevoie.
  useEffect(() => {
    if (!listOpen) return;
    listRef.current?.children[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [listOpen, activeIndex, showAll]);

  let placeholder = placeholderProp ?? t('Scrie sau alege camera');
  if (disabled && disabledText) placeholder = disabledText;
  else if (loading) placeholder = loadingText ?? t('Se încarcă camerele...');
  else if (unavailable) placeholder = placeholderProp ?? t('Scrie camera');

  const message =
    error || (unavailable && !disabled ? t('Nu am putut încărca lista de camere. Scrie camera de mână.') : hint);

  /** @param {string} room */
  const choose = (room) => {
    onChange(room);
    setOpen(false);
    setShowAll(false);
  };

  /** @param {import('react').ChangeEvent<HTMLInputElement>} e */
  const handleInput = (e) => {
    onChange(e.target.value);
    setOpen(true);
    setShowAll(false);
    setActive(0);
  };

  /** La ieșirea din câmp: închidem lista și aducem textul la forma exactă din listă, dacă există. */
  const handleBlur = () => {
    setOpen(false);
    setShowAll(false);
    if (hasList) {
      const exact = matchRoom(value, options);
      if (exact && exact !== value) onChange(exact);
    }
  };

  /** @param {import('react').KeyboardEvent<HTMLInputElement>} e */
  const handleKeyDown = (e) => {
    if (!hasList || blocked) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((activeIndex + step + visible.length) % Math.max(visible.length, 1));
    } else if (e.key === 'Enter' && listOpen && visible[activeIndex]) {
      e.preventDefault();
      choose(visible[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setShowAll(false);
    }
  };

  /** Săgeata: deschide toată lista (ca un select) sau o închide. */
  const toggleAll = () => {
    if (blocked || !hasList) return;
    const next = !(open && showAll);
    setOpen(next);
    setShowAll(next);
    const selected = next ? options.indexOf(value) : -1;
    setActive(selected >= 0 ? selected : 0);
    inputRef.current?.focus();
  };

  return (
    <div className="form-field room-picker">
      <label htmlFor={id} className="form-field__label">
        {label}
      </label>
      <div className="room-picker__control">
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={`form-field__input room-picker__input ${error ? 'form-field__input--invalid' : ''}`}
          value={value}
          onChange={handleInput}
          onFocus={() => hasList && setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={loading}
          autoComplete="off"
          spellCheck={false}
          role={hasList ? 'combobox' : undefined}
          aria-autocomplete={hasList ? 'list' : undefined}
          aria-expanded={hasList ? listOpen : undefined}
          aria-controls={hasList ? listId : undefined}
          aria-activedescendant={listOpen && visible[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
        />
        {hasList && (
          <button
            type="button"
            className="room-picker__toggle"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleAll}
            disabled={blocked}
            tabIndex={-1}
            aria-label={showAllLabel ?? t('Arată toate camerele')}
          >
            <FiChevronDown className={listOpen && showAll ? 'room-picker__chevron--open' : ''} aria-hidden="true" />
          </button>
        )}

        {listOpen && (
          <ul ref={listRef} id={listId} className="room-picker__list" role="listbox" aria-label={label}>
            {visible.length === 0 && (
              <li className="room-picker__empty" role="presentation">
                {emptyText
                  ? emptyText(value.trim())
                  : t('Nicio cameră nu se potrivește cu „{text}”.', { text: value.trim() })}
              </li>
            )}
            {visible.map((room, index) => (
              <li
                key={room}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={room === value}
                className={`room-picker__option ${index === activeIndex ? 'room-picker__option--active' : ''} ${room === value ? 'room-picker__option--selected' : ''}`}
                // `mousedown` vine înaintea `blur`: fără `preventDefault`, câmpul ar pierde focusul și lista
                // s-ar închide înainte să apuce click-ul să aleagă camera.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(room)}
                onMouseEnter={() => setActive(index)}
              >
                {room}
              </li>
            ))}
          </ul>
        )}
      </div>
      {message && (
        <p id={messageId} className={error ? 'form-field__error' : 'form-field__hint'}>
          {message}
        </p>
      )}
    </div>
  );
}
