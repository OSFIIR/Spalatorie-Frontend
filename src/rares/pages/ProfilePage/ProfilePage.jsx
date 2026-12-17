/**
 * @fileoverview Pagina „Profilul meu” (`/profil/...`): un meniu cu secțiuni și secțiunea deschisă.
 *
 * SECȚIUNILE
 * Fiecare parte a profilului are adresa ei (vezi `profileSections.js`): `/profil` (date personale),
 * `/profil/parola`, `/profil/camin`, `/profil/date`. „Date personale” conține și comutatorul pentru emailuri. Se vede o singură secțiune odată,
 * ca pagina să fie scurtă și să știi mereu unde ești.
 *
 * MENIUL, DUPĂ ECRAN
 * - Tabletă și calculator (de la 768px): meniul stă în stânga, ca un card lipit sus la derulare (`sticky`),
 *   la fel ca meniul din panoul de admin. Sub secțiuni e butonul „Deconectare”.
 * - Telefon: meniul din stânga nu încape. Secțiunile apar ca file deasupra conținutului și, în plus, în
 *   meniul de jos al aplicației (`MobileDrawer`). Tot acolo e și „Deconectare”.
 *
 * CĂMIN ȘTERS
 * Dacă căminul userului a fost șters (`useCaminStatus` dă `"deleted"`), singurul lucru util e să-și aleagă
 * alt cămin, așa că `/profil` deschide direct secțiunea „Căminul”. Celelalte secțiuni rămân disponibile.
 */
import { memo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { FiLogOut, FiUser, FiUserX } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { useCaminStatus } from '@rares/hooks/useCaminStatus';
import ConfirmDialog from '@rares/components/ui/ConfirmDialog/ConfirmDialog';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import PersonalDataCard from './PersonalDataCard';
import ChangeCaminCard from './ChangeCaminCard';
import ChangePasswordCard from './ChangePasswordCard';
import AccountDataCard from './AccountDataCard';
import EmailingCard from './EmailingCard';
import InstallAppCard from './InstallAppCard';
import { PROFILE_SECTIONS, profileSectionForPath, profileSectionUrl } from './profileSections';
import './ProfilePage.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Secțiunea „Date personale”: formularul cu datele tale și, sub el, acordul pentru emailuri. Stau împreună
 * fiindcă amândouă sunt despre tine și cum te contactăm.
 *
 * @returns {import('react').JSX.Element}
 */
const PersonalSection = () => (
  <>
    <PersonalDataCard />
    <EmailingCard />
    <InstallAppCard />
  </>
);

/** Ce arată fiecare secțiune. */
const SECTION_CONTENT = {
  personal: PersonalSection,
  password: ChangePasswordCard,
  camin: ChangeCaminCard,
  data: AccountDataCard,
};

/** @param {{ sectionKey: keyof typeof SECTION_CONTENT }} props */
const ProfileSectionContent = memo(({ sectionKey }) => {
  const Content = SECTION_CONTENT[sectionKey];
  return <Content />;
});

/** Secțiunea „Căminul”, deschisă direct când căminul userului a fost șters. */
const CAMIN_SECTION = PROFILE_SECTIONS.find((section) => section.key === 'camin');

const ProfilePage = () => {
  const { user, isSuperAdmin, isApproved, logout, deactivateAccount } = useSession();
  const { pathname } = useLocation();
  const caminDeleted = useCaminStatus() === 'deleted';
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState(null);

  const canDeactivate = !isSuperAdmin && isApproved;

  const handleDeactivate = async () => {
    setDeactivating(true);
    setDeactivateError(null);
    try {
      await deactivateAccount();
      setDeactivateOpen(false);
      toast_success(t('Contul tău a fost dezactivat. Un administrator îl poate reactiva.'));
    } catch (err) {
      const msg = userMessage(err);
      setDeactivateError(msg);
      toast_error(msg);
    } finally {
      setDeactivating(false);
    }
  };

  const fromUrl = profileSectionForPath(pathname);
  const section = fromUrl
    ? caminDeleted && fromUrl.key === 'personal'
      ? CAMIN_SECTION
      : fromUrl
    : PROFILE_SECTIONS[0];
  // O adresă necunoscută (ex. `/profil/ceva`) duce la prima secțiune.
  const [sectionHistory, setSectionHistory] = useState(() => ({
    current: section.key,
    visited: new Set([section.key]),
  }));
  if (sectionHistory.current !== section.key) {
    setSectionHistory((history) => ({
      current: section.key,
      visited: history.visited.has(section.key) ? history.visited : new Set([...history.visited, section.key]),
    }));
  }
  const { visited: visitedSections } = sectionHistory;

  if (!fromUrl) return <Navigate to="/profil" replace />;

  // Folosim `Link` (nu `NavLink`) și marcăm noi secțiunea activă (`section`): la căminul șters, `/profil`
  // arată „Căminul”, deci acela trebuie evidențiat în meniu, nu „Date personale”.

  return (
    <div className="profile-page">
      <aside className="profile-page__side">
        <div className="profile-page__who">
          <span className="profile-page__who-avatar" aria-hidden="true">
            <FiUser size={20} />
          </span>
          <span className="profile-page__who-text">
            <strong>{user?.name || t('Profilul meu')}</strong>
            <span>{user?.email}</span>
          </span>
        </div>

        <nav
          className="profile-page__nav"
          aria-label={t('Secțiunile profilului')}
          data-tutorial="profile-section-navigation"
        >
          {PROFILE_SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to={profileSectionUrl(item)}
                className={`profile-page__nav-item ${section.key === item.key ? 'profile-page__nav-item--active' : ''}`}
                aria-current={section.key === item.key ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{t(item.title)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="profile-page__side-actions">
          {canDeactivate && (
            <button
              type="button"
              className="profile-page__deactivate"
              onClick={() => {
                setDeactivateError(null);
                setDeactivateOpen(true);
              }}
            >
              <FiUserX size={18} aria-hidden="true" />
              {t('Dezactivează cont')}
            </button>
          )}
          <button type="button" className="profile-page__logout" onClick={logout}>
            <FiLogOut size={18} aria-hidden="true" />
            {t('Deconectare')}
          </button>
        </div>
      </aside>

      <div className="profile-page__main">
        <h2 className="profile-page__title">{t('Profilul meu')}</h2>

        {/* Pe telefon: secțiunile ca file, deasupra conținutului (meniul din stânga e ascuns). Dacă nu încap pe
            un rând, trec pe următorul (`flex-wrap`), ca toate să fie mereu la vedere. */}
        <nav
          className="profile-page__tabs"
          aria-label={t('Secțiunile profilului')}
          data-tutorial="profile-section-navigation"
        >
          {PROFILE_SECTIONS.map((item) => (
            <Link
              key={item.key}
              to={profileSectionUrl(item)}
              className={`profile-page__tab ${section.key === item.key ? 'profile-page__tab--active' : ''}`}
              aria-current={section.key === item.key ? 'page' : undefined}
            >
              {t(item.title)}
            </Link>
          ))}
        </nav>

        {PROFILE_SECTIONS.map((item) => {
          const active = section.key === item.key;
          if (!active && (!visitedSections.has(item.key) || item.key === 'password')) return null;

          return (
            <div
              key={item.key}
              className="profile-page__section"
              data-tutorial={`profile-section-${item.key}`}
              hidden={!active}
            >
              <ProfileSectionContent sectionKey={item.key} />
            </div>
          );
        })}

        <div className="profile-page__mobile-actions">
          {canDeactivate && (
            <button
              type="button"
              className="profile-page__deactivate"
              onClick={() => {
                setDeactivateError(null);
                setDeactivateOpen(true);
              }}
            >
              <FiUserX size={18} aria-hidden="true" />
              {t('Dezactivează cont')}
            </button>
          )}
          <button type="button" className="profile-page__logout" onClick={logout}>
            <FiLogOut size={18} aria-hidden="true" />
            {t('Deconectare')}
          </button>
        </div>
      </div>

      {deactivateOpen && (
        <ConfirmDialog
          title={t('Dezactivezi contul?')}
          text={t(
            'Nu vei mai putea face programări până când un administrator îți reactivează contul. Nu îți poți reactiva singur contul.',
          )}
          confirmLabel={t('Da, dezactivează')}
          danger
          busy={deactivating}
          error={deactivateError}
          onConfirm={handleDeactivate}
          onClose={() => {
            setDeactivateOpen(false);
            setDeactivateError(null);
          }}
        />
      )}
    </div>
  );
};

export default ProfilePage;
