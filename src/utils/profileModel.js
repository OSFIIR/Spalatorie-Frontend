// Câmpurile profilului (folosite la înregistrare și în pagina de profil) și validarea lor.
// Validarea de aici este doar pentru experiența utilizatorului; backend-ul trebuie să o repete.

export const PROFILE_FIELDS = [
  { key: 'lastName', label: 'Nume', autoComplete: 'family-name' },
  { key: 'firstName', label: 'Prenume', autoComplete: 'given-name' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Telefon', type: 'tel', autoComplete: 'tel' },
  { key: 'room', label: 'Cameră', autoComplete: 'off' },
];

export const EMPTY_PROFILE = { lastName: '', firstName: '', email: '', phone: '', room: '' };

export const PASSWORD_MIN_LENGTH = 8;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{10,15}$/;

/** Elimină spațiile, cratimele și punctele din numărul de telefon. */
export const cleanPhone = (phone) => String(phone ?? '').replace(/[\s.-]/g, '');

/** Curăță valorile introduse înainte de trimitere. */
export const cleanProfile = (values) => ({
  lastName: String(values.lastName ?? '').trim(),
  firstName: String(values.firstName ?? '').trim(),
  email: String(values.email ?? '').trim().toLowerCase(),
  phone: cleanPhone(values.phone),
  room: String(values.room ?? '').trim(),
});

/** Returnează { câmp: mesaj } pentru câmpurile invalide (obiect gol dacă totul e valid). */
export const validateProfile = (values) => {
  const v = cleanProfile(values);
  const errors = {};

  if (!v.lastName) errors.lastName = 'Introdu numele.';
  else if (v.lastName.length > 50) errors.lastName = 'Numele este prea lung.';

  if (!v.firstName) errors.firstName = 'Introdu prenumele.';
  else if (v.firstName.length > 50) errors.firstName = 'Prenumele este prea lung.';

  if (!EMAIL_RE.test(v.email)) errors.email = 'Adresa de email nu este validă.';

  if (!PHONE_RE.test(v.phone)) errors.phone = 'Numărul de telefon nu este valid.';

  if (!v.room) errors.room = 'Introdu camera.';
  else if (v.room.length > 10) errors.room = 'Camera nu este validă.';

  return errors;
};

/** Validarea parolei la înregistrare. */
export const validatePassword = (password, confirm) => {
  const errors = {};
  if (String(password ?? '').length < PASSWORD_MIN_LENGTH) {
    errors.password = `Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.`;
  }
  if (password !== confirm) errors.passwordConfirm = 'Parolele nu coincid.';
  return errors;
};
