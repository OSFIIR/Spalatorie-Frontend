import { DEV_MOCK_USER } from '../utils/config';
import { getSessionUser } from './session';

const KNOWN_ROLES = ['USER', 'ADMIN'];

/**
 * Mapează și curăță obiectul utilizator primit de la backend.
 *
 * CE SE CERE / PRIMEȘTE DE LA BACKEND (obiectul `raw` de utilizator):
 * - raw.id: string | number (ID-ul unic al utilizatorului)
 * - raw.lastName: string (numele de familie)
 * - raw.firstName: string (prenumele)
 * - raw.email: string (adresa de email folosită la înregistrare; nu se poate modifica)
 * - raw.phone: string (numărul de telefon)
 * - raw.room: string (numărul camerei)
 * - raw.avatarUrl: string (opțional - URL-ul iconiței de profil, generată de backend)
 * - raw.roles: Array<string> (lista de roluri, ex: ['ROLE_USER', 'ROLE_ADMIN'] sau ['USER', 'ADMIN'])
 *
 * CE RETURNEAZĂ CĂTRE FRONTEND:
 * - { id, lastName, firstName, name ("Nume Prenume"), email, phone, room, avatarUrl, roles: Array<'USER' | 'ADMIN'> }
 */
function normalizeUser(raw) {
  if (!raw || raw.id == null) return null;
  const roles = (Array.isArray(raw.roles) ? raw.roles : [])
    .map((r) => String(r).replace(/^ROLE_/, '').toUpperCase())
    .filter((r) => KNOWN_ROLES.includes(r));
  const lastName = String(raw.lastName ?? '');
  const firstName = String(raw.firstName ?? '');
  return {
    id: String(raw.id),
    lastName,
    firstName,
    name: `${lastName} ${firstName}`.trim(),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    room: String(raw.room ?? ''),
    avatarUrl: raw.avatarUrl ? String(raw.avatarUrl) : '',
    roles,
  };
}

/**
 * Obține datele sesiunii curente de la backend.
 *
 * CE SE TRIMITE CĂTRE BACKEND:
 * - Credențialele de sesiune (cookie HttpOnly / Authorization Bearer token transmise automat de browser / client).
 *
 * CE SE CERE / PRIMEȘTE DE LA BACKEND:
 * - Obiectul utilizatorului autentificat (vezi normalizeUser pentru câmpuri).
 * - Dacă nu există o sesiune activă sau utilizatorul nu este autentificat, se returnează null / 401.
 */
export async function getSession() {
  if (DEV_MOCK_USER) return normalizeUser(DEV_MOCK_USER);
  return null;
}

/**
 * Autentifică utilizatorul cu email și parolă.
 *
 * CE SE TRIMITE CĂTRE BACKEND:
 * - { email: string, password: string }
 *
 * CE SE CERE / PRIMEȘTE DE LA BACKEND:
 * - Setarea sesiunii (cookie HttpOnly / token) și obiectul utilizatorului autentificat (vezi normalizeUser).
 * - 401 dacă emailul sau parola sunt greșite.
 */
export async function login(email, password) {
  // Placeholder până există backend-ul: orice email și parolă intră cu utilizatorul de test.
  void password;
  return normalizeUser({ ...DEV_MOCK_USER, email });
}

/**
 * Creează un cont nou și deschide sesiunea.
 *
 * CE SE TRIMITE CĂTRE BACKEND:
 * - { lastName, firstName, email, phone, room, password } (toate string)
 *
 * CE SE CERE / PRIMEȘTE DE LA BACKEND:
 * - Setarea sesiunii și obiectul utilizatorului creat (vezi normalizeUser), cu rolul 'USER'
 *   și avatarUrl generat de backend.
 * - 409 dacă există deja un cont cu acest email, 422 dacă datele nu sunt valide.
 */
export async function register({ lastName, firstName, email, phone, room, password }) {
  // Placeholder până există backend-ul: contul nu se salvează nicăieri.
  void password;
  return normalizeUser({
    id: `dev-${Date.now()}`,
    lastName,
    firstName,
    email,
    phone,
    room,
    roles: ['USER'],
  });
}

/**
 * Actualizează profilul utilizatorului curent (emailul nu se poate modifica).
 *
 * CE SE TRIMITE CĂTRE BACKEND:
 * - { lastName, firstName, phone, room } (toate string)
 *
 * CE SE CERE / PRIMEȘTE DE LA BACKEND:
 * - Obiectul utilizatorului actualizat (vezi normalizeUser).
 * - 422 dacă datele nu sunt valide.
 */
export async function updateProfile({ lastName, firstName, phone, room }) {
  // Placeholder până există backend-ul: modificările se păstrează doar până la reîncărcarea paginii.
  return normalizeUser({ ...getSessionUser(), lastName, firstName, phone, room });
}

/**
 * Închide sesiunea utilizatorului curent.
 *
 * CE SE TRIMITE CĂTRE BACKEND:
 * - Cerere de logout către endpoint-ul de autentificare (pentru invalidarea cookie-ului sau a sesiunii pe server).
 *
 * CE SE CERE DE LA BACKEND:
 * - Confirmarea invalidării sesiunii (răspuns 200 OK / 204 No Content).
 */
export async function logout() {
  // Placeholder pentru deconectare
}
