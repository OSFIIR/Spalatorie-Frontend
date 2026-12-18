/**
 * @fileoverview Limitele zilnice de trimitere ale contului de email al căminului.
 *
 * DE CE DEPINDE LIMITA DE ADRESĂ?
 * Aplicația trimite emailurile prin serverul Google, din contul căminului. Google are două feluri de conturi,
 * cu limite diferite:
 * - Gmail gratuit (`spalatorie.p4@gmail.com`): 500 pe zi;
 * - Google Workspace (`caminp4@osfiir.ro`, cont plătit sau de organizație): 2000 pe zi.
 * Felul contului se vede din ce scrie după `@`: `gmail.com` / `googlemail.com` = gratuit, alt domeniu = Workspace.
 *
 * DAR YAHOO, OUTLOOK, ICLOUD?
 * Nu merg deloc: serverul Google acceptă doar conturi Google, deci niciun email n-ar pleca. Pe cele cunoscute le
 * refuzăm direct în formular (`isUnsupportedEmail`). Un domeniu propriu (`camin@firma.ro`) poate fi sau nu la Google,
 * iar din adresă nu se vede. Sigur poate ști doar serverul, dacă încearcă să se conecteze cu adresa și parola.
 *
 * CE NUMĂRĂM: destinatari, nu mesaje. La Workspace, Google permite 2000 de mesaje și 3000 de destinatari externi pe
 * zi. Noi oprim la 2000 de destinatari: dacă respectăm cifra asta, le respectăm sigur pe amândouă.
 *
 * Limitele sunt PE CONT. Dacă mai multe cămine ar folosi același cont, ar împărți aceeași limită.
 * Sursa: https://support.google.com/a/answer/166852 și https://support.google.com/mail/answer/22839
 */
import { t } from '@rares/i18n/i18n';

/** @typedef {'GMAIL' | 'WORKSPACE'} EmailAccountType Aceleași nume ca în enum-ul din backend. */

/** Câți destinatari pe zi poate avea fiecare fel de cont. */
export const DAILY_LIMITS = { GMAIL: 500, WORKSPACE: 2000 };

/**
 * @param {string} email
 * @returns {boolean} Dacă adresa e un cont Gmail obișnuit (nu Workspace).
 */
export const isGmail = (email) => /@(gmail|googlemail)\.com$/i.test(String(email ?? '').trim());

/**
 * Servicii de email cunoscute care nu sunt ale Google. Prima parte prinde și variantele pe țări
 * (`yahoo.com`, `yahoo.ro`, `yahoo.co.uk`), a doua are domeniile cu un singur nume.
 */
const NON_GOOGLE_RE =
  /@(?:(?:yahoo|hotmail|outlook|gmx|yandex)\.(?:com|net|[a-z]{2}|com?\.[a-z]{2})|(?:ymail|rocketmail|live|msn|icloud|me|mac|aol|protonmail|zoho)\.com|proton\.me|pm\.me|mail\.ru)$/i;

/**
 * @param {string | null | undefined} email
 * @returns {boolean} Dacă adresa e sigur de la alt serviciu (Yahoo, Outlook...), deci nu poate trimite prin Google.
 */
export const isUnsupportedEmail = (email) => NON_GOOGLE_RE.test(String(email ?? '').trim());

/**
 * E funcție, nu text fix, ca `t(...)` să ruleze la fiecare afișare și să urmeze limba aleasă.
 *
 * @returns {string} Mesajul pentru o adresă care nu e de la Google (formulare și textul de sub câmp).
 */
export const unsupportedEmailMessage = () =>
  t(
    'Adresa trebuie să fie un cont Google (Gmail sau Workspace). Yahoo, Outlook și altele nu pot trimite emailuri de aici.',
  );

/**
 * @param {string | null | undefined} email
 * @returns {EmailAccountType | null} `null` dacă adresa lipsește, nu e scrisă până la capăt sau nu e de la Google.
 */
export const accountTypeOf = (email) => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email ?? '').trim())) return null;
  if (isUnsupportedEmail(email)) return null;
  return isGmail(email) ? 'GMAIL' : 'WORKSPACE';
};

/**
 * @param {EmailAccountType | null} type
 * @returns {string} Numele contului, pentru afișare (gol dacă nu îl știm).
 */
export const accountLabel = (type) => {
  if (type === 'GMAIL') return t('Cont Gmail gratuit');
  if (type === 'WORKSPACE') return t('Cont Google Workspace');
  return '';
};

/**
 * Felul contului și limita lui, pentru cardul „Emailuri azi”.
 *
 * Serverul are ultimul cuvânt: dacă trimite `accountType`, folosim limita lui (poate fi ajustată acolo, de exemplu
 * pentru un cont Workspace de probă). O versiune de server care nu trimite tipul dă aceeași limită tuturor căminelor,
 * așa că atunci o calculăm noi din adresa căminului.
 *
 * @param {{ accountType: EmailAccountType | null, dailyLimit: number }} usage Răspunsul serverului.
 * @param {string | undefined} caminEmail Adresa căminului, pentru varianta de rezervă.
 * @returns {{ type: EmailAccountType | null, limit: number }}
 */
export const resolveAccount = (usage, caminEmail) => {
  if (usage.accountType) return { type: usage.accountType, limit: usage.dailyLimit };
  const type = accountTypeOf(caminEmail);
  return { type, limit: type ? DAILY_LIMITS[type] : usage.dailyLimit };
};

/**
 * Textul de sub câmpul „Emailul căminului”. Se schimbă pe măsură ce adminul scrie adresa.
 *
 * @param {string} email
 * @returns {string}
 */
export const emailLimitHint = (email) => {
  if (isUnsupportedEmail(email)) return unsupportedEmailMessage();
  const type = accountTypeOf(email);
  if (!type) {
    return t(
      'Limita pe zi depinde de cont: {gmail} de destinatari cu Gmail gratuit, {workspace} cu Google Workspace.',
      {
        gmail: DAILY_LIMITS.GMAIL,
        workspace: DAILY_LIMITS.WORKSPACE,
      },
    );
  }
  return t(
    '{account}: cel mult {limit} de destinatari pe zi. Peste limită, emailurile către studenți nu mai pleacă până a doua zi.',
    { account: accountLabel(type), limit: DAILY_LIMITS[type] },
  );
};
