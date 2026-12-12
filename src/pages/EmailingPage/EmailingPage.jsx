/**
 * @fileoverview Pagina „Emailing” (`/emailing`): utilizatorii care au acceptat emailuri, cu copiere
 * rapidă a adreselor în clipboard (de lipit în câmpul „Bcc” al unui email).
 *
 * DOUĂ MODURI DE AFIȘARE (comutatorul de sus)
 * - „Pe cămin”: câte un grup pentru fiecare cămin, fiecare cu butonul lui „Copiază emailurile”;
 * - „Listă”: toate adresele una sub alta, fără grupare.
 * Ambele moduri folosesc aceeași listă de la server; schimbarea modului nu face o cerere nouă.
 *
 * COPIEREA
 * Copiem DOAR adresele de email, despărțite prin virgulă și spațiu („a@x.ro, b@y.ro”): formatul pe care
 * îl acceptă direct Gmail și Outlook în câmpurile „Către” / „Bcc”. Butonul arată „Copiat” 2 secunde,
 * ca să știi că a mers. Căutarea filtrează și ce se copiază: copiezi exact ce vezi.
 */
import { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { emailingApi } from '@/api/emailingApi';

/** Cât timp (ms) rămâne „Copiat” pe buton după o copiere reușită. */
const COPIED_FOR_MS = 2000;

/** Modurile de afișare, pentru comutatorul de sus. */
const VIEWS = [
  { value: 'grouped', label: 'Pe cămin' },
  { value: 'list', label: 'Listă' },
];

/**
 * Buton care pune un text în clipboard și arată pentru scurt timp că a reușit.
 *
 * @param {object} props
 * @param {string[]} props.emails Adresele de copiat.
 * @param {string} props.label Textul butonului (ex. „Copiază toate”).
 * @returns {import('react').JSX.Element}
 */
function CopyEmailsButton({ emails, label }) {
  const [copied, setCopied] = useState(false);

  // După 2 secunde butonul revine la textul obișnuit. Curățăm timer-ul dacă butonul dispare înainte.
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  /** `navigator.clipboard` poate refuza (ex. pagină fără HTTPS): atunci butonul rămâne neschimbat. */
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className="sa-btn sa-btn--ghost sa-btn--small sa-emailing__copy"
      onClick={copy}
      disabled={emails.length === 0}
      aria-live="polite"
    >
      {copied ? <FiCheck size={14} aria-hidden="true" /> : <FiCopy size={14} aria-hidden="true" />}
      {copied ? 'Copiat' : `${label} (${emails.length})`}
    </button>
  );
}

/**
 * „1 utilizator” / „5 utilizatori”: în română forma se schimbă după număr.
 *
 * @param {number} count
 * @returns {string}
 */
const usersLabel = (count) => `${count} ${count === 1 ? 'utilizator' : 'utilizatori'}`;

/**
 * @param {{ email?: string, numeComplet?: string, camin?: string }} user
 * @param {string} query Textul din căutare, deja cu litere mici.
 * @returns {boolean}
 */
const matches = (user, query) =>
  !query || [user.email, user.numeComplet, user.camin].some((field) => field?.toLowerCase().includes(query));

/**
 * @returns {import('react').JSX.Element}
 */
export default function EmailingPage() {
  /** Utilizatorii de la server. `null` = încă se încarcă. */
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState('grouped');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    emailingApi
      .list()
      .then((list) => {
        if (active) setUsers(list ?? []);
      })
      .catch((err) => {
        if (!active) return;
        setUsers([]);
        setError(err.message);
      });
    // Dacă pagina se închide înainte de răspuns, nu mai schimbăm starea unei componente dispărute.
    return () => {
      active = false;
    };
  }, []);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => (users ?? []).filter((u) => matches(u, q)), [users, q]);

  /**
   * Grupurile pe cămin: `[['C1', [user, user]], ['C2', [...]]]`, căminele în ordine „naturală”
   * (P2 înainte de P10), iar în fiecare grup userii după email.
   */
  const groups = useMemo(() => {
    const byCamin = new Map();
    visible.forEach((user) => {
      const key = user.camin || 'Fără cămin';
      if (!byCamin.has(key)) byCamin.set(key, []);
      byCamin.get(key).push(user);
    });
    return [...byCamin.entries()].sort(([a], [b]) => a.localeCompare(b, 'ro', { numeric: true }));
  }, [visible]);

  const allEmails = visible.map((u) => u.email);

  return (
    <section>
      <div className="sa-page-head">
        <h2 className="sa-page-title">Emailing</h2>
        <p className="sa-page-sub">
          Utilizatorii care au acceptat să primească emailuri.
          {users && ` ${usersLabel(users.length)}, din ${new Set(users.map((u) => u.camin)).size} cămine.`}
        </p>
      </div>

      <div className="sa-emailing__toolbar" data-tutorial="superadmin-emailing-toolbar">
        <div className="sa-segmented" role="radiogroup" aria-label="Mod de afișare">
          {VIEWS.map((option) => (
            <label
              key={option.value}
              className={`sa-segmented__option ${view === option.value ? 'sa-segmented__option--active' : ''}`}
            >
              <input
                type="radio"
                name="emailing-view"
                value={option.value}
                checked={view === option.value}
                onChange={() => setView(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>

        <CopyEmailsButton emails={allEmails} label={q ? 'Copiază rezultatele' : 'Copiază toate'} />
      </div>

      <label className="sa-field sa-search" data-tutorial="superadmin-emailing-search">
        <span className="sa-field__label">Caută</span>
        <input
          className="sa-input"
          type="search"
          placeholder="email, nume sau cămin"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      {error && (
        <p className="sa-error" role="alert">
          {error}
        </p>
      )}
      {users === null && <p className="sa-muted">Se încarcă...</p>}
      {users && !error && visible.length === 0 && <p className="sa-muted">Niciun utilizator găsit.</p>}

      {view === 'grouped' &&
        groups.map(([camin, list]) => (
          <div key={camin} className="sa-emailing__group">
            <div className="sa-emailing__group-head">
              <h3 className="sa-section-title sa-emailing__group-title">
                <span className="sa-pill sa-pill--next">{camin}</span>
                <span className="sa-muted">{usersLabel(list.length)}</span>
              </h3>
              <CopyEmailsButton emails={list.map((u) => u.email)} label="Copiază emailurile" />
            </div>
            <ul className="sa-rows">
              {list.map((user) => (
                <li key={user.email} className="sa-card sa-row">
                  <div className="sa-row__main">
                    <span className="sa-row__title">{user.email}</span>
                    {user.numeComplet && <span className="sa-muted sa-row__meta">{user.numeComplet}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}

      {/* Lista simplă: doar adresele, una pe rând, ușor de citit și de selectat manual. */}
      {view === 'list' && visible.length > 0 && (
        <ul className="sa-card sa-emailing__plain">
          {visible.map((user) => (
            <li key={user.email}>{user.email}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
