/**
 * @fileoverview Erorile venite de la server și textele afișate utilizatorului.
 *
 * CUM RĂSPUNDE BACKENDUL?
 * Aproape orice răspuns are forma `{ responseStatus: "OK" | "<CodEroare>", body: ... }`.
 * Când ceva nu merge (parolă greșită, interval deja luat), backendul pune în `responseStatus`
 * un cod precum `InvalidCredentials` sau `ExistentProgramare`.
 *
 * CE FACEM NOI CU ELE?
 * `client.js` transformă orice eșec într-un `ApiError` (clasa de mai jos). Paginile prind eroarea
 * cu `try { ... } catch (error) { ... }` și afișează `userMessage(error)`, un text în română
 * pe înțelesul studentului. Așa traducerea codurilor stă într-un singur loc.
 */

/**
 * Eroare de API cu informațiile de care au nevoie paginile.
 * Extinde `Error`, deci poate fi aruncată (`throw`) și prinsă (`catch`) ca orice eroare JavaScript.
 */
export class ApiError extends Error {
  /**
   * @param {number} status Codul HTTP (0 = serverul nu a putut fi contactat, 401 = neautentificat etc.).
   * @param {string} [code] Codul de business din `responseStatus` (ex. `TooManyIntervals`).
   * @param {unknown} [details] `body`-ul răspunsului de eroare; la `ValidationError` conține mesajele pe câmpuri.
   */
  constructor(status, code = 'ERROR', details = null) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Ce status HTTP „logic” are fiecare cod de business. Backendul trimite aceste erori cu HTTP 200,
 * iar noi le dăm un status ca restul codului să poată decide simplu (ex. 401 → sesiune, 409 → conflict).
 */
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
  NonExistentRoom: 422,
  TooManyRoomates: 422,
  NonAcceptTerms: 422,
  InvalidDate: 422,
  TooManyIntervals: 422,
  NotAllowedProgram: 422,
  ValidationError: 422,
  InvalidRequestBody: 400,
  InvalidParameter: 400,
  /** Prea multe încercări (login, înregistrare, resetare parolă). Vine și ca HTTP 429 direct. */
  TooManyRequests: 429,
  /** Linkul de resetare a parolei a expirat, a fost deja folosit sau nu există. */
  ResetPasswordPastValidation: 410,
};

/** Textul afișat pentru fiecare cod de business cunoscut. */
const CODE_MESSAGES = {
  InvalidCredentials: 'Email sau parolă greșită.',
  ExistentUser: 'Există deja un cont cu acest email.',
  NonAcceptTerms: 'Trebuie să accepți regulamentul spălătoriei.',
  NonExistentRoom: 'Camera nu există în acest cămin.',
  TooManyRoomates: 'Camera este deja ocupată de numărul maxim de persoane.',
  NonExistentCamin: 'Căminul nu există.',
  InactiveCamin: 'Spălătoria acestui cămin nu este activă momentan.',
  ExistentCamin: 'Căminul are deja un cont creat.',
  NoPermission: 'Nu ai permisiunea să faci această acțiune.',
  NonAdmin: 'Doar administratorii pot face această acțiune.',
  LastAdmin: 'Căminul trebuie să rămână cu cel puțin un administrator.',
  ExistentProgramare: 'Intervalul a fost rezervat între timp. Alege altul.',
  NonExistentProgramare: 'Rezervarea nu mai există.',
  ExistentMentenance: 'Există deja o mentenanță pe unul dintre aparate în aceste zile.',
  InvalidDate: 'Data sau ora aleasă nu mai este permisă (poate a trecut deja). Alege alt interval.',
  TooManyIntervals: 'Rezervarea depășește numărul maxim de intervale permise.',
  NotAllowedProgram: 'Intervalul ales nu este permis: e în afara programului sau, la uscătoarele „primul venit, primul servit”, nu începe acum.',
  InvalidRequestBody: 'Datele trimise nu sunt valide.',
  InvalidParameter: 'Datele trimise nu sunt valide.',
  TooManyRequests: 'Prea multe încercări. Așteaptă câteva minute și încearcă din nou.',
  ResetPasswordPastValidation: 'Linkul de resetare a expirat sau a fost deja folosit. Cere unul nou.',
};

/**
 * Transformă orice eroare într-un mesaj scurt, în română, potrivit pentru afișat în pagină.
 *
 * Ordinea de căutare:
 * 1. la `ValidationError`, primul mesaj de câmp trimis de backend (ex. „Telefonul nu este valid”);
 * 2. textul din `CODE_MESSAGES` pentru codul de business;
 * 3. un text generic după statusul HTTP.
 *
 * @param {ApiError | Error | undefined} error Eroarea prinsă în `catch`.
 * @returns {string}
 *
 * @example
 * try {
 *   await bookingsApi.create(machineId, ranges);
 * } catch (error) {
 *   setMessage(userMessage(error));
 * }
 */
export function userMessage(error) {
  if (error?.code === 'ValidationError' && error.details && typeof error.details === 'object') {
    const first = Object.values(error.details).find(Boolean);
    if (first) return String(first);
  }
  if (error?.code && CODE_MESSAGES[error.code]) return CODE_MESSAGES[error.code];

  switch (error?.status) {
    case 0:
      return 'Nu s-a putut contacta serverul. Verifică conexiunea.';
    case 401:
      return 'Sesiunea a expirat. Autentifică-te din nou.';
    case 403:
      return 'Nu ai permisiunea să faci această acțiune.';
    case 404:
      return 'Elementul nu mai există.';
    case 409:
      return 'Intervalul a fost rezervat între timp. Alege altul.';
    case 501:
      return 'Funcția nu este disponibilă încă.';
    case 400:
    case 422:
      return 'Datele trimise nu sunt valide.';
    case 429:
      return 'Prea multe cereri. Încearcă din nou peste puțin timp.';
    default:
      return 'A apărut o eroare. Încearcă din nou.';
  }
}
