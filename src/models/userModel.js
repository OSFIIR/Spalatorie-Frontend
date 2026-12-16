/**
 * @fileoverview Forma userului în interfață și conversia din răspunsul serverului.
 *
 * Serverul trimite `UserResponse` cu nume de câmpuri în română (`numeComplet`, `numarTelefon`, `camera`).
 * Interfața lucrează cu un obiect propriu, cu nume consecvente și numele împărțit în nume + prenume
 * (formularele le au separat). Dacă backendul își schimbă un câmp, modificăm doar `toUser`.
 */

const KNOWN_ROLES = ['USER', 'ADMIN', 'SUPER_ADMIN'];

/**
 * Unește numele și prenumele într-un nume complet, fără spații duble.
 *
 * @param {string} lastName Ex. `Popescu`.
 * @param {string} firstName Ex. `Ana Maria`.
 * @returns {string} Ex. `Popescu Ana Maria`.
 */
export const joinName = (lastName, firstName) =>
  `${String(lastName ?? '').trim()} ${String(firstName ?? '').trim()}`.trim().replace(/\s+/g, ' ');

/**
 * Împarte numele complet: primul cuvânt e numele de familie, restul e prenumele.
 *
 * @param {string} full
 * @returns {{ lastName: string, firstName: string }}
 */
const splitName = (full) => {
  const parts = String(full ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return { lastName: parts[0] ?? '', firstName: parts.slice(1).join(' ') };
};

/**
 * @typedef {object} User
 * @property {string} id
 * @property {string} lastName
 * @property {string} firstName
 * @property {string} name Numele complet.
 * @property {string} email
 * @property {string} phone
 * @property {string} room
 * @property {string} camin Căminul userului (nu neapărat cel activ, vezi super admin).
 * @property {'USER' | 'ADMIN' | 'SUPER_ADMIN'} role
 * @property {boolean} enabled `false` = cont încă neaprobat de admin.
 * @property {boolean} emailing Dacă userul a acceptat să primească emailuri (știri, anunțuri).
 * @property {boolean} [seenTutorial] Dacă userul a terminat sau a dezactivat tutorialul de bun venit.
 */

/**
 * Transformă `UserResponse` de la server în `User`.
 * Un rol necunoscut devine `USER`, ca o greșeală să nu dea niciodată drepturi în plus.
 *
 * @param {object | null | undefined} raw
 * @returns {User | null} `null` dacă răspunsul nu conține un user.
 */
export function toUser(raw) {
  if (!raw || raw.id == null) return null;
  const role = KNOWN_ROLES.includes(String(raw.role)) ? String(raw.role) : 'USER';
  const { lastName, firstName } = splitName(raw.numeComplet);
  return Object.freeze({
    id: String(raw.id),
    lastName,
    firstName,
    name: joinName(lastName, firstName),
    email: String(raw.email ?? ''),
    phone: String(raw.numarTelefon ?? ''),
    room: String(raw.camera ?? ''),
    camin: String(raw.camin ?? ''),
    role,
    enabled: raw.enabled === true,
    // Backendul trimite câmpul cu numele `seenTotorial` (așa e scris în baza de date); îl citim și pe
    // `seenTutorial`, în caz că numele se corectează vreodată pe server.
    ...(typeof (raw.seenTotorial ?? raw.seenTutorial) === 'boolean'
      ? { seenTutorial: raw.seenTotorial ?? raw.seenTutorial }
      : {}),
    // Doar un `true` explicit de la server înseamnă acord. Lipsa câmpului nu e acord (GDPR).
    emailing: raw.emailing === true,
  });
}

/**
 * @param {User | null} user
 * @returns {boolean} Dacă userul poate vedea panoul de admin (admin sau super admin).
 */
export const isAdminRole = (user) => user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
