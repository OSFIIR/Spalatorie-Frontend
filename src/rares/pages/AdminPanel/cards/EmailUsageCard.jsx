/**
 * @fileoverview Cardul „Emailuri azi” din panoul de admin: cât din limita zilnică Gmail a consumat căminul,
 * câte emailuri au picat și de ce, plus un grafic mic pe ultimele 7 zile.
 *
 * DE CE CONTEAZĂ?
 * Google limitează câți destinatari poate primi pe zi contul Gmail al căminului. Peste limită, emailurile
 * (confirmări, anulări, anunțuri de mentenanță) nu mai pleacă până a doua zi. Cu cardul, adminul vede din timp
 * că se apropie de limită (bara devine galbenă la 80%, roșie la 100%) și vede imediat dacă emailurile pică
 * din alt motiv, de exemplu parola de aplicație a fost ștearsă.
 *
 * CE SE NUMĂRĂ: destinatari, nu mesaje. Un anunț trimis o dată la 90 de studenți (BCC) contează 91:
 * cei 90 + adresa căminului din câmpul „Către”. Așa numără și Google.
 *
 * CARE E LIMITA: depinde de contul căminului (Gmail gratuit: 500, Google Workspace: 2000). O află
 * `resolveAccount` din `models/emailAccount.js`.
 *
 * CUM SE ÎNCARCĂ
 * La deschiderea panoului și apoi o dată pe minut (`setInterval` în `useEffect`). Intervalul e oprit când
 * pleci din panou (funcția de „curățare” întoarsă de `useEffect`), altfel ar continua să ceară date degeaba.
 */
import { useCallback, useEffect, useState } from 'react';
import { format, subDays } from 'date-fns';
import { FiAlertTriangle, FiMail, FiRefreshCw } from 'react-icons/fi';
import { emailUsageApi } from '@rares/api/emailUsageApi';
import { userMessage } from '@rares/api/errors';
import { logError } from '@rares/utils/logger';
import { useCamin } from '@rares/hooks/useCamin';
import { accountLabel, resolveAccount } from '@rares/models/emailAccount';
import './EmailUsageCard.scss';
import { Skeleton } from '@rares/components/ui/Skeleton/Skeleton';
import { dateLocale, t } from '@rares/i18n/i18n';

/** Cât de des reîncărcăm cifrele, în milisecunde (1 minut). */
const REFRESH_MS = 60_000;
/** De la ce procent din limită bara devine galbenă. */
const WARN_PERCENT = 80;

/**
 * Nivelul barei, după cât din limită s-a consumat.
 *
 * @param {number} percent
 * @returns {'ok' | 'warn' | 'danger'}
 */
const levelFor = (percent) => {
  if (percent >= 100) return 'danger';
  if (percent >= WARN_PERCENT) return 'warn';
  return 'ok';
};

/**
 * Ultimele 7 zile (azi inclusiv), de la cea mai veche la azi, cu 0 la zilele fără emailuri.
 *
 * DE CE COMPLETĂM GOLURILE?
 * Serverul trimite doar zilele în care s-a trimis ceva (rândul din baza de date apare la primul email al zilei).
 * Graficul trebuie să aibă mereu 7 bare, deci zilele lipsă primesc 0.
 *
 * @param {{ date: string, sent: number, failed: number }[]} lastWeek
 * @returns {{ date: string, label: string, sent: number, failed: number }[]}
 */
const fillWeek = (lastWeek) => {
  const byDate = new Map(lastWeek.map((day) => [day.date, day]));
  return Array.from({ length: 7 }, (_, index) => {
    const day = subDays(new Date(), 6 - index);
    const key = format(day, 'yyyy-MM-dd');
    const found = byDate.get(key);
    return {
      date: key,
      label: format(day, 'EEEEEE', { locale: dateLocale() }),
      sent: found?.sent ?? 0,
      failed: found?.failed ?? 0,
    };
  });
};

const EmailUsageCard = () => {
  /** Căminul activ: din adresa lui aflăm felul contului când serverul nu îl trimite. */
  const { camin } = useCamin();
  /** Datele de la server; `null` cât timp se încarcă prima dată. */
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  /** Cere cifrele de la server. `useCallback` păstrează aceeași funcție între desenări, ca efectul de mai jos să nu repornească. */
  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setUsage(await emailUsageApi.forActiveCamin());
      setError(null);
    } catch (err) {
      logError('admin:email-usage', err);
      setError(userMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // queueMicrotask: pornim încărcarea imediat după desenare, nu în timpul ei (regula React pentru efecte)
    queueMicrotask(load);
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  if (!usage) {
    return (
      <section className="email-usage" aria-busy={!error} data-tutorial="admin-email-usage">
        <h2 className="email-usage__title">
          <FiMail aria-hidden="true" /> {t('Emailuri azi')}
        </h2>
        {error ? (
          <p className="email-usage__error">{error}</p>
        ) : (
          // Cât vin cifrele: o bară gri pentru procent și două rânduri pentru text („skeleton”).
          <div role="status">
            <span className="skeleton-sr">{t('Se încarcă...')}</span>
            <Skeleton height="0.75rem" radius="999px" />
            <Skeleton width="60%" height="0.75rem" className="email-usage__skeleton-line" />
            <Skeleton width="40%" height="0.75rem" className="email-usage__skeleton-line" />
          </div>
        )}
      </section>
    );
  }

  const { type, limit } = resolveAccount(usage, camin?.caminEmail);
  const percent = Math.round((usage.sent / limit) * 100);
  const level = levelFor(percent);
  const week = fillWeek(usage.lastWeek);
  /* barele se scalează după ziua cu cele mai multe emailuri; minim 1, ca să nu împărțim la 0 */
  const weekMax = Math.max(1, ...week.map((day) => day.sent + day.failed));

  return (
    <section className="email-usage" data-tutorial="admin-email-usage">
      <div className="email-usage__head">
        <h2 className="email-usage__title">
          <FiMail aria-hidden="true" /> {t('Emailuri azi')}
        </h2>
        <button
          type="button"
          className="email-usage__refresh"
          onClick={load}
          disabled={refreshing}
          aria-label={t('Reîncarcă cifrele')}
          title={t('Reîncarcă cifrele')}
        >
          <FiRefreshCw aria-hidden="true" className={refreshing ? 'email-usage__spin' : ''} />
        </button>
      </div>

      <p className="email-usage__numbers">
        <strong>{usage.sent}</strong> / {limit} destinatari
        <span className={`email-usage__percent email-usage__percent--${level}`}>{percent}%</span>
      </p>

      {/* role="progressbar" + aria-value*: cititoarele de ecran anunță „312 din 500” */}
      <div
        className="email-usage__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(usage.sent, limit)}
        aria-label={t('Emailuri trimise azi din limita zilnică')}
      >
        <div
          className={`email-usage__fill email-usage__fill--${level}`}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>

      {type && (
        <p className="email-usage__hint">
          {t('{account}: limita e pe cont, deci dacă schimbi adresa căminului se schimbă și ea.', {
            account: accountLabel(type),
          })}
        </p>
      )}

      {level !== 'ok' && (
        <p className="email-usage__hint">
          {level === 'danger'
            ? t('Limita zilnică a fost atinsă. Emailurile pot să nu mai plece până mâine.')
            : t('Te apropii de limita zilnică. Amână anunțurile mari pe mâine, dacă se poate.')}
        </p>
      )}

      {usage.failed > 0 && (
        <div className="email-usage__alert" role="alert">
          <FiAlertTriangle aria-hidden="true" />
          <div>
            <p className="email-usage__alert-title">
              {usage.failed} {usage.failed === 1 ? 'destinatar n-a primit' : 'destinatari n-au primit'} emailul azi
            </p>
            {usage.lastError && (
              <p className="email-usage__alert-text">
                {usage.lastError}
                {usage.lastErrorAt && <span className="email-usage__muted"> ({usage.lastErrorAt})</span>}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="email-usage__week" aria-label={t('Emailuri pe ultimele 7 zile')}>
        {week.map((day) => (
          <div
            key={day.date}
            className="email-usage__day"
            title={t('{date}: {sent} trimise, {failed} eșuate', { date: day.date, sent: day.sent, failed: day.failed })}
          >
            <span className="email-usage__day-num">{day.sent}</span>
            <div className="email-usage__day-track">
              <div className="email-usage__day-fill" style={{ height: `${Math.round((day.sent / weekMax) * 100)}%` }} />
              {day.failed > 0 && (
                <div
                  className="email-usage__day-fail"
                  style={{ height: `${Math.round((day.failed / weekMax) * 100)}%` }}
                />
              )}
            </div>
            <span className="email-usage__day-label">{day.label}</span>
          </div>
        ))}
      </div>

      {error && <p className="email-usage__error">{error}</p>}
    </section>
  );
};

export default EmailUsageCard;
