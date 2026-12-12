/**
 * @fileoverview Textul „Termeni și condiții”, scris o singură dată și afișat în două locuri:
 * - în fereastra pop-up de la bifa de acceptare (înregistrare cont, creare cămin), vezi `TermsDialog`;
 * - pe pagina `/termeni`, legată din subsol, vezi `TermsPage`.
 *
 * DE CE O COMPONENTĂ SEPARATĂ?
 * Dacă textul ar fi copiat în ambele locuri, la prima modificare cele două ar ajunge să difere.
 * Așa, schimbi textul aici și se schimbă peste tot.
 *
 * ATENȚIE: textul e un punct de plecare scris de programatori, nu de un jurist. Înainte de lansare,
 * citiți-l în OSFIIR și completați adresa de contact (`CONTACT_EMAIL`).
 */
import { Link } from 'react-router-dom';
import { openCookieSettings } from '@/analytics/consent';
import './TermsContent.scss';
import { t } from '@/i18n/i18n';

/** Data ultimei modificări a textului. Schimb-o de fiecare dată când modifici termenii. */
export const TERMS_UPDATED = '7 decembrie 2026';

/** Adresa la care utilizatorii pot scrie pentru datele lor. Completează adresa reală a OSFIIR. */
const CONTACT_EMAIL = '';

/**
 * Textul termenilor, împărțit pe secțiuni numerotate.
 *
 * @param {object} props
 * @param {boolean} [props.compact] Titluri mai mici, pentru fereastra pop-up.
 * @returns {import('react').JSX.Element}
 */
export default function TermsContent({ compact = false }) {
  return (
    <div className={`terms ${compact ? 'terms--compact' : ''}`}>
      <p className="terms__updated">Ultima actualizare: {TERMS_UPDATED}</p>

      <section>
        <h2>{t('1. Ce este platforma')}</h2>
        <p>
          {t(
            'Spălătoria este o aplicație prin care studenții din cămine programează mașinile de spălat și uscătoarele. Este dezvoltată și administrată de Organizația Studenților din Facultatea de Inginerie Industrială și Robotică (OSFIIR), iar fiecare cămin este gestionat de unul sau mai mulți administratori. Folosind aplicația, accepți acești termeni.',
          )}
        </p>
      </section>

      <section>
        <h2>{t('2. Contul tău')}</h2>
        <ul>
          <li>{t('Îți faci cont cu date reale: nume, email, telefon, căminul și camera în care stai.')}</li>
          <li>{t('Contul devine activ după ce îl aprobă administratorul căminului.')}</li>
          <li>{t('Un cont aparține unei singure persoane. Nu îți împrumuta contul și nu-ți da parola nimănui.')}</li>
          <li>
            {t(
              'Administratorul te poate muta în altă cameră, îți poate dezactiva contul sau îl poate șterge dacă nu mai stai în cămin sau încalci regulile.',
            )}
          </li>
        </ul>
      </section>

      <section>
        <h2>{t('3. Programările')}</h2>
        <ul>
          <li>
            {t(
              'Respecți limitele căminului (câte intervale pe zi, cu câte zile înainte) și regulamentul spălătoriei, pe care îl găsești în subsolul aplicației după ce intri în cont.',
            )}
          </li>
          <li>{t('Dacă nu mai ai nevoie de un interval, anulează-l, ca să-l poată folosi altcineva.')}</li>
          <li>
            {t('Administratorul poate anula o programare, cu un motiv, și poate bloca mașinile pentru mentenanță.')}
          </li>
          <li>
            {t(
              'Aplicația te ajută să te organizezi, dar nu garantează că o mașină funcționează în momentul programării.',
            )}
          </li>
        </ul>
      </section>

      <section>
        <h2>{t('4. Administratorii căminelor')}</h2>
        <p>
          {t(
            'Cine înregistrează un cămin devine administratorul lui și răspunde de datele căminului (program, mașini, camere, documente, adresa de email de pe care pleacă notificările), de aprobarea studenților și de folosirea corectă a datelor lor, doar pentru spălătorie.',
          )}
        </p>
      </section>

      <section className="terms__highlight">
        <h2>{t('5. Mesaje și pop-up-uri promoționale')}</h2>
        <p>
          <strong>
            {t(
              'OSFIIR își rezervă dreptul de a afișa în aplicație, oricând și fără o notificare prealabilă, ferestre pop-up de promovare a oricăror evenimente, proiecte sau inițiative ale sale ori ale partenerilor săi.',
            )}
          </strong>{' '}
          {t('Aceste ferestre se închid cu un click și nu îți condiționează folosirea aplicației.')}
        </p>
        <p>
          {t(
            'Pe email primești doar mesaje legate de cont și de programările tale (confirmări, anulări, resetarea parolei, mentenanțe).',
          )}
        </p>
      </section>

      <section>
        <h2>{t('6. Datele tale personale')}</h2>
        <ul>
          <li>
            <strong>{t('Ce păstrăm:')}</strong> {t('numele, emailul, telefonul, căminul, camera și programările tale.')}
          </li>
          <li>
            <strong>{t('De ce:')}</strong>{' '}
            {t(
              'ca să funcționeze programările, ca administratorul și colegii să știe cine a rezervat un interval și ca să-ți trimitem notificările.',
            )}
          </li>
          <li>
            <strong>{t('Cine le vede:')}</strong>{' '}
            {t(
              'administratorul căminului și echipa OSFIIR care întreține aplicația. Ceilalți studenți văd doar numele și camera de la o programare. Nu vindem și nu dăm datele altcuiva.',
            )}
          </li>
          <li>
            <strong>{t('Cât timp:')}</strong>{' '}
            {t('cât timp ai cont. Programările vechi se șterg automat după o perioadă.')}
          </li>
          <li>
            <strong>{t('Drepturile tale:')}</strong>{' '}
            {t('poți cere să vezi, să corectezi sau să ștergi datele tale, prin administratorul căminului')}
            {CONTACT_EMAIL ? (
              <>
                {' '}
                {t('sau la')} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </>
            ) : (
              ' ' + t('sau prin OSFIIR')
            )}
            .
          </li>
        </ul>
      </section>

      <section id="cookie-uri">
        <h2>{t('7. Cookie-uri și statistici')}</h2>
        <p>
          <strong>{t('Necesare (mereu active):')}</strong>{' '}
          {t(
            'un cookie care te ține logat și câteva setări salvate în browser (tema aleasă și alegerea ta despre cookie-uri). Fără ele aplicația nu poate funcționa.',
          )}
        </p>
        <p>
          <strong>{t('Opționale (doar cu acordul tău):')}</strong>
        </p>
        <ul>
          <li>
            <strong>{t('Statistici (Google Analytics):')}</strong>{' '}
            {t(
              'câte persoane folosesc aplicația, ce pagini deschid, de pe ce tip de dispozitiv. Ne ajută să vedem ce merge și ce nu.',
            )}
          </li>
          <li>
            <strong>{t('Hartă de click-uri (Microsoft Clarity):')}</strong>{' '}
            {t(
              'unde se apasă pe ecran și cum se derulează paginile, ca să găsim butoanele greu de găsit sau paginile confuze.',
            )}
          </li>
        </ul>
        <p>
          <strong>{t('Dacă refuzi:')}</strong>{' '}
          {t(
            'aplicația funcționează exact la fel. Doar că scripturile Google și Microsoft nu se mai încarcă deloc, nu se pun cookie-urile lor și nu se trimite nicio informație despre vizita ta. Îți poți schimba oricând alegerea din „Setări cookie” (în subsol sau',
          )}{' '}
          <button type="button" className="terms__inline-btn" onClick={openCookieSettings}>
            {t('de aici')}
          </button>
          ). {t('Dacă îți retragi acordul, ștergem cookie-urile lor din browserul tău.')}
        </p>
      </section>

      <section>
        <h2>{t('8. Răspundere')}</h2>
        <p>
          {t(
            'Aplicația este oferită gratuit, așa cum este. Facem tot posibilul să funcționeze corect, dar nu răspundem pentru defecțiunile mașinilor, pentru obiectele uitate în spălătorie sau pentru perioadele în care aplicația nu este disponibilă.',
          )}
        </p>
      </section>

      <section>
        <h2>{t('9. Modificarea termenilor')}</h2>
        <p>
          {t(
            'Putem actualiza acești termeni. Data ultimei modificări apare sus. Dacă folosești aplicația în continuare după o modificare, înseamnă că accepți noua variantă.',
          )}
        </p>
      </section>

      {!compact && (
        <p className="terms__back">
          <Link to="/">{t('Înapoi la aplicație')}</Link>
        </p>
      )}
    </div>
  );
}
