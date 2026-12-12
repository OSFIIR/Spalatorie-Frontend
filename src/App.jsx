/**
 * @fileoverview Componenta rădăcină a panoului: decide ce se vede după starea sesiunii.
 *
 * - `loading`: „Se încarcă...”;
 * - `error`: serverul nu răspunde, buton „Încearcă din nou”;
 * - nelogat (sau logat cu un cont care nu e super admin): pagina de login;
 * - super admin: antetul cu tab-uri + pagina aleasă (`/`, `/popups`, `/admini`, `/cleanup`, `/stare`);
 * - super admin acordat (`GIVEN_SUPER_ADMIN`): doar pagina `/popups`; orice altă adresă duce acolo.
 */
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';
import { useSession } from '@/context/SessionProvider';
import AppHeader from '@/components/AppHeader/AppHeader';
import ApiFailuresPanel from '@/components/ApiFailuresPanel/ApiFailuresPanel';
import Toast from '@/components/Toast/Toast';
import { isFullSuperAdmin } from '@/api/authApi';
import TutorialAssistant from '@/components/tutorials/TutorialAssistant';
import { SUPERADMIN_TUTORIALS } from '@/tutorials/superadminTutorials';
import { connectSuperAdminLive } from '@/api/live';

const LoginPage = lazy(() => import('@/pages/LoginPage/LoginPage'));
const CaminePage = lazy(() => import('@/pages/CaminePage/CaminePage'));
const PopupsPage = lazy(() => import('@/pages/PopupsPage/PopupsPage'));
const AdminsPage = lazy(() => import('@/pages/AdminsPage/AdminsPage'));
const CleanupPage = lazy(() => import('@/pages/CleanupPage/CleanupPage'));
const StatusPage = lazy(() => import('@/pages/StatusPage/StatusPage'));
const EmailingPage = lazy(() => import('@/pages/EmailingPage/EmailingPage'));

const pageFallback = (
  <p className="sa-page-sub" role="status">
    Se încarcă pagina...
  </p>
);

/**
 * @returns {import('react').JSX.Element}
 */
export default function App() {
  return (
    <>
      <Screen />
      <Toast />
    </>
  );
}

/**
 * @returns {import('react').JSX.Element}
 */
function Screen() {
  const [theme, toggleTheme] = useTheme();
  const { status, user, error, logout, retry } = useSession();
  const full = user ? isFullSuperAdmin(user) : false;

  useEffect(() => {
    if (!user) return undefined;
    return connectSuperAdminLive(full);
  }, [user, full]);

  if (status === 'loading')
    return (
      <div className="sa-login">
        <p className="sa-muted">Se încarcă...</p>
      </div>
    );

  if (status === 'error') {
    return (
      <div className="sa-login">
        <div className="sa-card sa-login__card">
          <p className="sa-error" role="alert">
            {error}
          </p>
          <button type="button" className="sa-btn sa-btn--primary sa-btn--block" onClick={retry}>
            Încearcă din nou
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense
        fallback={
          <div className="sa-login">
            <p className="sa-muted">Se încarcă...</p>
          </div>
        }
      >
        <LoginPage />
      </Suspense>
    );
  }

  return (
    <div className="sa-app">
      <AppHeader theme={theme} onToggleTheme={toggleTheme} onLogout={logout} full={full} />
      <main className="sa-main" data-tutorial="superadmin-main-content">
        {/* Doar SUPER_ADMIN vede ce API-uri au picat; GIVEN_SUPER_ADMIN nu primește detaliile tehnice. */}
        {full && <ApiFailuresPanel />}
        <Suspense fallback={pageFallback}>
          {full ? (
            <Routes>
              <Route path="/" element={<CaminePage />} />
              <Route path="/popups" element={<PopupsPage />} />
              <Route path="/admini" element={<AdminsPage />} />
              <Route path="/cleanup" element={<CleanupPage />} />
              <Route path="/stare" element={<StatusPage />} />
              <Route path="/emailing" element={<EmailingPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          ) : (
            <Routes>
              <Route path="/popups" element={<PopupsPage />} />
              <Route path="*" element={<Navigate to="/popups" replace />} />
            </Routes>
          )}
        </Suspense>
      </main>
      <TutorialAssistant key={user.id ?? user.email} user={user} catalog={SUPERADMIN_TUTORIALS} />
    </div>
  );
}
