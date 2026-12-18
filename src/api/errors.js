import { t } from '@/i18n/i18n';
/**
 * Eroare venită de la API.
 * - `status`: codul HTTP (sau unul echivalent, vezi `STATUS_BY_CODE`);
 * - `code`: codul de business trimis de server (`responseStatus`, ex. `NoPermission`);
 * - `details`: `body`-ul răspunsului (ex. câmpurile greșite la `ValidationError`);
 * - `serverMessage`: textul gata tradus trimis de server (în limba aleasă în aplicație).
 */
export class ApiError extends Error {
  constructor(status, code = 'ERROR', details = null, serverMessage = null) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.serverMessage = serverMessage;
  }
}

export const STATUS_BY_CODE = {
  InvalidCredentials: 401,
  NonExistentUser: 401,
  NoPermission: 403,
  NonAdmin: 403,
  LastAdmin: 409,
  ExistentUser: 409,
  ExistentCamin: 409,
  ExistentProgramare: 409,
  NonExistentProgramare: 404,
  ExistentMentenance: 409,
  NonExistentCamin: 404,
  InactiveCamin: 423,
  InvalidMailAccount: 422,
  NonExistentRoom: 422,
  TooManyRoomates: 422,
  NonAcceptTerms: 422,
  InvalidDate: 422,
  TooManyIntervals: 422,
  NotAllowedProgram: 422,
  ValidationError: 422,
  InvalidRequestBody: 400,
  InvalidParameter: 400,
  TooManyRequests: 429,
  ResetPasswordPastValidation: 410,
  Unauthenticated: 401,
  SessionExpired: 401,
  CsrfInvalid: 403,
  NotFound: 404,
  MethodNotAllowed: 405,
  FileTooLarge: 413,
  UnsupportedMediaType: 415,
  Error: 500,
};

const CODE_MESSAGES = {
  InvalidCredentials: 'Email sau parolă greșită.',
  ExistentUser: 'Există deja un cont cu acest email.',
  NonAcceptTerms: 'Trebuie să accepți regulamentul spălătoriei.',
  NonExistentRoom: 'Camera nu există în acest cămin.',
  TooManyRoomates: 'Camera este deja ocupată de numărul maxim de persoane.',
  NonExistentCamin: 'Căminul nu există.',
  InactiveCamin: 'Spălătoria acestui cămin nu este activă momentan.',
  ExistentCamin: 'Căminul are deja un cont creat.',
  InvalidMailAccount:
    'Nu ne-am putut conecta la contul de email al căminului. Verifică adresa și parola de aplicație Google.',
  NoPermission: 'Nu ai permisiunea să faci această acțiune.',
  NonAdmin: 'Doar administratorii pot face această acțiune.',
  LastAdmin: 'Căminul trebuie să rămână cu cel puțin un administrator.',
  ExistentProgramare: 'Intervalul a fost rezervat între timp. Alege altul.',
  NonExistentProgramare: 'Rezervarea nu mai există.',
  ExistentMentenance:
    'Există deja o mentenanță pentru una dintre mașinile de spălat sau uscătoarele alese, în aceste zile.',
  InvalidDate: 'Data sau ora aleasă nu mai este permisă (poate a trecut deja). Alege alt interval.',
  TooManyIntervals: 'Rezervarea depășește numărul maxim de intervale permise.',
  NotAllowedProgram:
    'Intervalul ales nu este permis: e în afara programului sau, la uscătoarele „primul venit, primul servit”, nu începe acum.',
  InvalidRequestBody: 'Datele trimise nu sunt valide.',
  InvalidParameter: 'Datele trimise nu sunt valide.',
  TooManyRequests: 'Prea multe încercări. Așteaptă câteva minute și încearcă din nou.',
  ResetPasswordPastValidation: 'Linkul de resetare a expirat sau a fost deja folosit. Cere unul nou.',
  Unauthenticated: 'Nu ești autentificat sau sesiunea a expirat. Autentifică-te din nou.',
  SessionExpired: 'Sesiunea a expirat. Autentifică-te din nou.',
  CsrfInvalid: 'Sesiunea de securitate a expirat. Reîncarcă pagina și încearcă din nou.',
  NotFound: 'Adresa cerută nu există.',
  MethodNotAllowed: 'Această acțiune nu este permisă la această adresă.',
  FileTooLarge: 'Fișierul este prea mare.',
  FileNotOfType: 'Tipul fișierului nu este acceptat.',
  NonExistentFileList: 'Documentul cerut nu există.',
  ConfirmationMismatch: 'Confirmarea nu se potrivește.',
  PasswordMismatch: 'Parolele nu se potrivesc.',
  UserMismatch: 'Contul nu corespunde.',
  NonExistentMentenance: 'Mentenanța nu mai există.',
  UnsupportedMediaType: 'Formatul datelor trimise nu este acceptat.',
  Error: 'A apărut o eroare neașteptată. Încearcă din nou.',
};

const isGenericFallback = (msg) => {
  const s = String(msg || '').trim().toLowerCase();
  return (
    s.startsWith('a apărut o eroare neașteptată') ||
    s.startsWith('an unexpected error') ||
    s === 'error'
  );
};

/**
 * Textul de afișat pentru o eroare. Ordinea:
 * 1. mesajul trimis de server (dacă nu e fallback-ul generic când avem un cod specific cunoscut);
 * 2. primul câmp greșit, la `ValidationError`;
 * 3. textul nostru pentru codul de eroare;
 * 4. un text după codul HTTP.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function userMessage(error) {
  const hasSpecificCode = Boolean(error?.code && error.code !== 'Error' && CODE_MESSAGES[error.code]);
  if (error?.serverMessage && !(hasSpecificCode && isGenericFallback(error.serverMessage))) {
    return String(error.serverMessage);
  }
  if (error?.code === 'ValidationError' && error.details && typeof error.details === 'object') {
    const first = Object.values(error.details).find(Boolean);
    if (first) return String(first);
  }
  if (error?.code && CODE_MESSAGES[error.code]) return t(CODE_MESSAGES[error.code]);

  switch (error?.status) {
    case 0:
      return t('Nu s-a putut contacta serverul. Verifică conexiunea.');
    case 401:
      return t('Sesiunea a expirat. Autentifică-te din nou.');
    case 403:
      return t('Nu ai permisiunea să faci această acțiune.');
    case 404:
      return t('Elementul nu mai există.');
    case 409:
      return t('Intervalul a fost rezervat între timp. Alege altul.');
    case 501:
      return t('Funcția nu este disponibilă încă.');
    case 400:
    case 422:
      return t('Datele trimise nu sunt valide.');
    case 429:
      return t('Prea multe cereri. Încearcă din nou peste puțin timp.');
    default:
      return t('A apărut o eroare. Încearcă din nou.');
  }
}
