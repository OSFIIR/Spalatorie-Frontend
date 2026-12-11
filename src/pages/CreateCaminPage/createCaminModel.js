/**
 * @fileoverview Datele și regulile formularului „Înregistrează-ți căminul” (fără React).
 *
 * Formularul e împărțit în pași. Fiecare pas „deține” câteva câmpuri (`STEPS[i].fields`). Când userul apasă
 * „Continuă”, verificăm doar erorile câmpurilor pasului curent, ca să nu-l certăm pentru pași pe care nu
 * i-a văzut încă. La final verificăm tot formularul încă o dată.
 *
 * Funcțiile de aici sunt pure (primesc date, întorc date), deci sunt ușor de citit și de testat separat de
 * interfață. Pagina (`CreateCaminPage.jsx`) doar le folosește.
 */
import { MAX_MACHINES } from '@/config/features';
import { CAMINE, DEFAULT_CAMIN } from '@/config/env';
import { EMAIL_RE, EMPTY_PROFILE, validatePassword, validateProfile } from '@/models/profileModel';
import { DRYER_STYLES, toDryerStyle } from '@/models/settingsModel';
import { t } from '@/i18n/i18n';

/** Camera: 1–3 cifre. */
export const ROOM_RE = /^\d{1,3}$/;

/** Tipurile de fișiere acceptate pentru documente (atributul `accept` al input-ului). */
export const DOC_ACCEPT = '.pdf,.doc,.docx,.png,.jpg,.jpeg';

/** Mărimea maximă a unui document: 10 MB. */
export const DOC_MAX_BYTES = 10 * 1024 * 1024;


/** Adresa la care se cere un cont Google Workspace pentru cămin. */
export const OFFICE_EMAIL = 'office@osfiir.ro';

/**
 * Pașii formularului, în ordine. `fields` = cheile din `errors` care aparțin pasului.
 * Pagina folosește lista ca să știe ce să verifice la „Continuă” și unde să trimită userul
 * dacă la final există o eroare.
 */
export const STEPS = [
  { id: 'admin', title: 'Contul tău', fields: ['lastName', 'firstName', 'email', 'phone', 'room', 'password', 'passwordConfirm'] },
  { id: 'camin', title: 'Căminul', fields: ['caminName', 'startTime', 'endTime', 'intervaleMax', 'dryerMaxInt', 'nrMaxZile', 'nrMasini', 'nrUscatoare'] },
  { id: 'email', title: 'Email', fields: ['caminEmail', 'caminPassword'] },
  { id: 'rooms', title: 'Camere', fields: ['nrLocCamera', 'camere', 'adminRoomOutside'] },
  { id: 'documents', title: 'Documente', fields: ['documents'] },
  { id: 'review', title: 'Confirmare', fields: ['accepted'] },
];

/** Valorile de pornire (unele precompletate cu setări uzuale). */
export const INITIAL = {
  ...EMPTY_PROFILE,
  password: '',
  passwordConfirm: '',
  accepted: false,
  /** Adminul primește emailuri cu noutăți de la OSFIIR. Pornește bifat; se debifează din ultimul pas. */
  emailing: true,
  caminName: DEFAULT_CAMIN,
  caminEmail: '',
  caminPassword: '',
  startTime: '08:00',
  endTime: '22:00',
  intervaleMax: '4',
  /** Câte intervale de 30 min pe zi poate folosi un student la uscătoare. 6 = 3 ore. */
  dryerMaxInt: '6',
  nrMaxZile: '7',
  nrMasini: '3',
  nrUscatoare: '1',
  /** Cum se folosesc uscătoarele: `SAME` (cu orar, ca mașinile) sau `FIRST_COME` (pornești pe loc). */
  dryerStyle: DRYER_STYLES.SAME,
  nrLocCamera: '2',
  camere: [{ cameraStart: '', cameraEnd: '' }],
  documents: [],
};

/**
 * @param {number} bytes
 * @returns {string} Ex. „1.2 MB” sau „350 KB”.
 */
export const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * @param {string} value Ora dintr-un `<input type="time">`, ex. `08:30`.
 * @returns {number} Minute de la miezul nopții sau `NaN` dacă e invalidă.
 */
export const toMinutes = (value) => {
  const [h, m] = String(value ?? '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
};

/**
 * @param {string} value
 * @returns {number} Numărul, sau `NaN` dacă textul nu conține doar cifre.
 */
export const toInt = (value) => (/^\d+$/.test(String(value).trim()) ? Number(value) : NaN);

/**
 * Google afișează parola de aplicație în grupuri de câte 4 litere, cu spații („abcd efgh ijkl mnop”).
 * Serverul are nevoie de ea fără spații.
 *
 * @param {string} value
 * @returns {string}
 */
export const cleanAppPassword = (value) => String(value ?? '').replace(/\s+/g, '');

/**
 * @param {string} email
 * @returns {boolean} Dacă adresa e un cont Gmail obișnuit (nu Workspace).
 */
export const isGmail = (email) => /@(gmail|googlemail)\.com$/i.test(String(email ?? '').trim());

/**
 * @param {string} value
 * @param {number} min
 * @param {string} label Numele câmpului, pentru mesaj.
 * @returns {string | null} Mesajul de eroare sau `null`.
 */
const intError = (value, min, label) => {
  const n = toInt(value);
  return Number.isInteger(n) && n >= min ? null : t('{label} trebuie să fie cel puțin {min}.', { label: t(label), min });
};

/**
 * Transformă intervalele de camere în lista tuturor camerelor (fără dubluri, sortată).
 * Intervalele invalide sunt ignorate, ca lista să se actualizeze chiar în timp ce userul scrie.
 *
 * @param {Array<{ cameraStart: string, cameraEnd: string }>} ranges
 * @returns {number[]} Ex. `[{1,3},{10,11}]` → `[1, 2, 3, 10, 11]`.
 */
export const roomsFromRanges = (ranges) => {
  const rooms = new Set();
  ranges.forEach(({ cameraStart, cameraEnd }) => {
    if (!ROOM_RE.test(cameraStart.trim()) || !ROOM_RE.test(cameraEnd.trim())) return;
    const start = Number(cameraStart);
    const end = Number(cameraEnd);
    if (start > end) return;
    for (let room = start; room <= end; room += 1) rooms.add(room);
  });
  return [...rooms].sort((a, b) => a - b);
};

/**
 * Verifică tot formularul.
 *
 * @param {typeof INITIAL} v
 * @returns {Record<string, string | Array<string | null>>} Erorile; obiect gol = valid.
 */
export const validate = (v) => {
  const errors = {
    ...validateProfile(v),
    ...validatePassword(v.password, v.passwordConfirm),
  };

  if (!CAMINE.includes(v.caminName)) errors.caminName = t('Alege căminul.');

  const start = toMinutes(v.startTime);
  const end = toMinutes(v.endTime);
  if (!Number.isFinite(start)) errors.startTime = t('Alege ora de deschidere.');
  if (!Number.isFinite(end)) errors.endTime = t('Alege ora de închidere.');
  else if (Number.isFinite(start) && start >= end) errors.endTime = t('Ora de închidere trebuie să fie după cea de deschidere.');

  const checks = {
    intervaleMax: intError(v.intervaleMax, 1, 'Numărul de intervale'),
    // Limita la uscătoare contează doar dacă spălătoria are uscătoare.
    dryerMaxInt: toInt(v.nrUscatoare) > 0 ? intError(v.dryerMaxInt, 1, 'Numărul de intervale la uscătoare') : null,
    nrMaxZile: intError(v.nrMaxZile, 1, 'Numărul de zile'),
    nrMasini: intError(v.nrMasini, 1, 'Numărul de mașini'),
    nrUscatoare: intError(v.nrUscatoare, 0, 'Numărul de uscătoare'),
    nrLocCamera: intError(v.nrLocCamera, 1, 'Numărul de locuri'),
  };
  Object.entries(checks).forEach(([key, msg]) => {
    if (msg) errors[key] = msg;
  });
  if (!checks.nrMasini && toInt(v.nrMasini) > MAX_MACHINES) {
    errors.nrMasini = t('Pot fi cel mult {max} mașini de spălat.', { max: MAX_MACHINES });
  }
  if (!checks.nrUscatoare && toInt(v.nrUscatoare) > MAX_MACHINES) {
    errors.nrUscatoare = t('Pot fi cel mult {max} uscătoare.', { max: MAX_MACHINES });
  }

  if (!EMAIL_RE.test(v.caminEmail.trim())) errors.caminEmail = t('Adresa de email nu este validă.');
  const appPassword = cleanAppPassword(v.caminPassword);
  if (isGmail(v.caminEmail) && !/^[a-zA-Z]{16}$/.test(appPassword)) {
    errors.caminPassword = t('Parola de aplicație Google are exact 16 litere (spațiile nu contează).');
  } else if (appPassword.length < 6) {
    errors.caminPassword = t('Introdu parola de aplicație a emailului.');
  }

  const roomErrors = v.camere.map(({ cameraStart, cameraEnd }) => {
    if (!ROOM_RE.test(cameraStart.trim()) || !ROOM_RE.test(cameraEnd.trim())) {
      return t('Camerele trebuie să fie numere de maxim 3 cifre.');
    }
    if (Number(cameraStart) > Number(cameraEnd)) return t('Prima cameră trebuie să fie mai mică sau egală cu ultima.');
    return null;
  });
  if (v.camere.length === 0) errors.camere = [t('Adaugă cel puțin un interval de camere.')];
  else if (roomErrors.some(Boolean)) errors.camere = roomErrors;
  else if (ROOM_RE.test(v.room.trim()) && !roomsFromRanges(v.camere).includes(Number(v.room))) {
    errors.adminRoomOutside = t('Camera ta ({room}) nu e în niciun interval. Adaug-o, ca să-ți poți crea contul.', { room: v.room.trim() });
  }

  if (v.documents.length === 0) errors.documents = t('Adaugă cel puțin un document (ex. regulamentul spălătoriei).');

  if (!v.accepted) errors.accepted = t('Trebuie să citești și să accepți termenii și condițiile.');

  return errors;
};

/**
 * @param {Record<string, unknown>} errors
 * @param {number} stepIndex
 * @returns {boolean} Dacă pasul are erori.
 */
export const stepHasErrors = (errors, stepIndex) => STEPS[stepIndex].fields.some((field) => errors[field]);

/**
 * Construiește corpul cererii pentru `caminApi.create`, în formatul `CreateCaminRequest` din backend.
 *
 * @param {typeof INITIAL} values
 * @param {{ lastName: string, firstName: string, email: string, phone: string, room: string }} profile Datele adminului deja curățate.
 * @param {(lastName: string, firstName: string) => string} joinName
 */
export const toCreatePayload = (values, profile, joinName) => ({
  caminName: values.caminName,
  caminEmail: values.caminEmail.trim().toLowerCase(),
  caminPassword: cleanAppPassword(values.caminPassword),
  intervaleMax: toInt(values.intervaleMax),
  // Limita la uscătoare e obligatorie doar dacă există uscătoare. Fără ele câmpul e ascuns și nu îl trimitem
  // (`undefined` dispare din JSON), iar serverul pune singur valoarea implicită.
  dryerMaxInt: toInt(values.nrUscatoare) > 0 ? toInt(values.dryerMaxInt) : undefined,
  nrMasini: toInt(values.nrMasini),
  nrUscatoare: toInt(values.nrUscatoare),
  dryerStyle: toDryerStyle(values.dryerStyle),
  program: { startTime: `${values.startTime}:00`, endTime: `${values.endTime}:00` },
  nrMaxZile: toInt(values.nrMaxZile),
  nrLocCamera: toInt(values.nrLocCamera),
  camere: values.camere.map((c) => ({ cameraStart: c.cameraStart.trim(), cameraEnd: c.cameraEnd.trim() })),
  admin: {
    email: profile.email,
    numeComplet: joinName(profile.lastName, profile.firstName),
    camera: profile.room,
    numarTelefon: profile.phone,
    password: values.password,
    accepted: values.accepted,
    emailing: values.emailing,
    camin: values.caminName,
  },
});
