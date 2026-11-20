export const PROFILE_FIELDS = [
  { key: 'lastName', label: 'Nume', autoComplete: 'family-name' },
  { key: 'firstName', label: 'Prenume', autoComplete: 'given-name' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Telefon', type: 'tel', autoComplete: 'tel' },
  { key: 'room', label: 'Cameră', autoComplete: 'off', inputMode: 'numeric' },
];

export const EMPTY_PROFILE = { lastName: '', firstName: '', email: '', phone: '', room: '' };

export const PASSWORD_MIN_LENGTH = 8;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;
const ROOM_RE = /^\d{1,3}$/;
const NAME_RE = /^[a-zA-ZĂÂÎȘȚăâîșț\s\-']+$/;

const fixDiacritics = (value) =>
  String(value ?? '')
    .replace(/ş/g, 'ș')
    .replace(/Ş/g, 'Ș')
    .replace(/ţ/g, 'ț')
    .replace(/Ţ/g, 'Ț');

export const cleanPhone = (phone) => String(phone ?? '').replace(/[\s.-]/g, '').replace(/^\+40/, '0');

export const cleanProfile = (values) => ({
  lastName: fixDiacritics(values.lastName).trim().replace(/\s+/g, ' '),
  firstName: fixDiacritics(values.firstName).trim().replace(/\s+/g, ' '),
  email: String(values.email ?? '').trim().toLowerCase(),
  phone: cleanPhone(values.phone),
  room: String(values.room ?? '').trim(),
});

export const validateProfile = (values) => {
  const v = cleanProfile(values);
  const errors = {};

  if (!v.lastName) errors.lastName = 'Introdu numele.';
  else if (/\s/.test(v.lastName)) errors.lastName = 'Folosește cratimă pentru numele compuse.';
  else if (!NAME_RE.test(v.lastName)) errors.lastName = 'Numele poate conține doar litere, cratime sau apostrof.';

  if (!v.firstName) errors.firstName = 'Introdu prenumele.';
  else if (!NAME_RE.test(v.firstName)) errors.firstName = 'Prenumele poate conține doar litere, spații sau cratime.';

  if (v.lastName.length + v.firstName.length + 1 > 100) errors.firstName = 'Numele complet este prea lung.';

  if (!EMAIL_RE.test(v.email)) errors.email = 'Adresa de email nu este validă.';

  if (!PHONE_RE.test(v.phone)) errors.phone = 'Numărul de telefon trebuie să aibă 10 cifre.';

  if (!ROOM_RE.test(v.room)) errors.room = 'Camera trebuie să fie un număr de maxim 3 cifre.';

  return errors;
};

export const validatePassword = (password, confirm) => {
  const errors = {};
  if (String(password ?? '').length < PASSWORD_MIN_LENGTH) {
    errors.password = `Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.`;
  }
  if (password !== confirm) errors.passwordConfirm = 'Parolele nu coincid.';
  return errors;
};
