/**
 * @fileoverview Rutele de nivel înalt: cine vede ce, în funcție de sesiune.
 *
 * CE E O RUTĂ?
 * O pereche „adresă → componentă”. `<Route path="/login" element={<LoginPage />} />` înseamnă:
 * când adresa e `/login`, desenează `LoginPage`. `<Routes>` alege prima rută care se potrivește.
 * `<Navigate to="/" />` mută userul pe altă adresă (redirecționare).
 *
 * LOGICA DE AICI
 * 1. Cât timp întrebăm serverul cine e logat → pagina gri de încărcare („skeleton”).
 * 2. Dacă serverul nu răspunde → mesaj + buton „Încearcă din nou”.
 * 3. Paginile pentru vizitatori (login, înregistrare, cămin nou, „am uitat parola”) sunt ascunse userilor
 *    logați (`GuestOnly` îi trimite mai departe).
 * 4. `/termeni` (termenii și condițiile) e publică: vizitatorii o văd singură, logații în `AppShell`.
 * 5. `/password/reset` (linkul din emailul de resetare) e deschisă oricui, logat sau nu, ca linkul să nu se
 *    piardă dacă studentul e deja logat pe acel dispozitiv.
 * 6. Orice altă adresă: logații văd `AppShell`, care are propriile rute interne (și propria pagină 404).
 *    Vizitatorii merg pe login dacă adresa e o pagină reală a aplicației (ținem minte unde voiau să ajungă),
 *    altfel văd pagina „404”.
 *
 * ÎNCĂRCARE LA CERERE
 * Login-ul e inclus direct (e primul ecran pentru vizitatori). Aplicația pentru cei logați (`appShellPage.js`)
 * și restul paginilor pentru vizitatori se descarcă doar când e nevoie (`lazyPage`), iar `<Suspense>` arată pagina gri de încărcare cât timp vin.
 *
 * ATENȚIE: ascunderea unei pagini în browser NU e securitate. Serverul verifică singur, la fiecare
 * cerere, dacă userul are voie. Aici doar arătăm interfața potrivită (vezi `routes/guards.jsx`).
 */
import { Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import LoginPage from '@/pages/LoginPage/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage/NotFoundPage';
import ErrorBoundary from '@/components/layout/ErrorBoundary/ErrorBoundary';
import { GuestOnly, RedirectToLogin } from './guards';
import { isPrivatePath } from './paths';
import { AppShell, rememberLogin } from './appShellPage';
import { lazyPage } from './lazyPage';
import { t } from '@/i18n/i18n';

const RegisterPage = lazyPage(() => import('@/pages/RegisterPage/RegisterPage'));
const CreateCaminPage = lazyPage(() => import('@/pages/CreateCaminPage/CreateCaminPage'));
const ForgotPasswordPage = lazyPage(() => import('@/pages/ForgotPasswordPage/ForgotPasswordPage'));
const ResetPasswordPage = lazyPage(() => import('@/pages/ResetPasswordPage/ResetPasswordPage'));
const TermsPage = lazyPage(() => import('@/pages/TermsPage/TermsPage'));

/** Paginile doar pentru vizitatori nelogați. */
const GUEST_PATHS = ['/login', '/inregistrare', '/camin-nou', '/password/forgot'];

/**
 * Ecranul afișat când serverul nu poate fi contactat la pornire.
 *
 * @param {{ message: string, onRetry: () => void }} props
 */
const SessionUnavailable = ({ message, onRetry }) => (
  <div className="app-gate" role="alert">
    <p>{message}</p>
    <button type="button" className="app-gate__retry" onClick={onRetry}>
      {t('Încearcă din nou')}
    </button>
  </div>
);

/**
 * Ce arătăm cât se verifică sesiunea sau cât se descarcă o pagină de autentificare.
 *
 * Nimic (`null`): încă nu știm ce pagină urmează (login sau aplicația), deci nu avem ce formă
 * gri să desenăm, iar verificarea durează de obicei o clipă. Paginile care chiar încarcă date
 * își arată singure scheletul (vezi `MachineListSkeleton`, `ScheduleSkeleton` ...).
 */
const PageLoading = () => null;

/**
 * Vizitator pe o adresă care nu e pagină pentru vizitatori: login (dacă e o pagină reală) sau 404.
 *
 * @returns {import('react').JSX.Element}
 */
const GuestFallback = () => {
  const { pathname } = useLocation();
  return isPrivatePath(pathname) ? <RedirectToLogin /> : <NotFoundPage standalone />;
};

/**
 * @param {{ theme: 'light' | 'dark', toggleTheme: () => void }} props Tema curentă, trimisă mai departe în meniu.
 */
export default function AppRoutes({ theme, toggleTheme }) {
  const { status, error, isAuthenticated, retry } = useSession();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isAuthenticated) rememberLogin();
  }, [isAuthenticated]);

  if (status === 'loading') return <PageLoading />;
  if (status === 'error') return <SessionUnavailable message={error} onRetry={retry} />;

  if (isAuthenticated) {
    return (
      <Routes>
        {/* Un user logat nu are ce căuta pe paginile pentru vizitatori: `GuestOnly` îl trimite mai departe. */}
        {GUEST_PATHS.map((path) => (
          <Route key={path} path={path} element={<GuestOnly />} />
        ))}
        <Route
          path="/password/reset"
          element={
            <Suspense fallback={<PageLoading />}>
              <ResetPasswordPage />
            </Suspense>
          }
        />
        <Route
          path="/*"
          element={
            <ErrorBoundary fullPage>
              <Suspense fallback={<PageLoading />}>
                <AppShell theme={theme} toggleTheme={toggleTheme} />
              </Suspense>
            </ErrorBoundary>
          }
        />
      </Routes>
    );
  }

  return (
    <ErrorBoundary resetKey={pathname} fullPage>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {/* Vizitatorul vede login-ul direct pe adresa principală, fără redirecționare: se încarcă mai repede,
              iar Google are o singură pagină principală (vezi `config/seo.js`). */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/inregistrare" element={<RegisterPage />} />
          <Route path="/camin-nou" element={<CreateCaminPage />} />
          <Route path="/password/forgot" element={<ForgotPasswordPage />} />
          {/* Adresa e cea din linkul trimis de backend pe email (`/password/reset?token=...`). */}
          <Route path="/password/reset" element={<ResetPasswordPage />} />
          <Route path="/termeni" element={<TermsPage standalone />} />
          <Route path="*" element={<GuestFallback />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
