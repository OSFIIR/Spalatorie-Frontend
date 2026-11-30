/**
 * @fileoverview Rutele de nivel înalt: cine vede ce, în funcție de sesiune.
 *
 * CE E O RUTĂ?
 * O pereche „adresă → componentă”. `<Route path="/login" element={<LoginPage />} />` înseamnă:
 * când adresa e `/login`, desenează `LoginPage`. `<Routes>` alege prima rută care se potrivește.
 * `<Navigate to="/" />` mută userul pe altă adresă (redirecționare).
 *
 * LOGICA DE AICI
 * 1. Cât timp întrebăm serverul cine e logat → „Se încarcă...”.
 * 2. Dacă serverul nu răspunde → mesaj + buton „Încearcă din nou”.
 * 3. Paginile pentru vizitatori (login, înregistrare, cămin nou, „am uitat parola”) sunt ascunse userilor
 *    logați (`GuestOnly` îi trimite pe `/`).
 * 4. `/password/reset` (linkul din emailul de resetare) e deschisă oricui, logat sau nu, ca linkul să nu se
 *    piardă dacă studentul e deja logat pe acel dispozitiv.
 * 5. Orice altă adresă (`/*`) cere login. Logații văd `AppShell`, care are propriile rute interne.
 *
 * ATENȚIE: ascunderea unei pagini în browser NU e securitate. Serverul verifică singur, la fiecare
 * cerere, dacă userul are voie. Aici doar arătăm interfața potrivită.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import LoginPage from '@/pages/LoginPage/LoginPage';
import RegisterPage from '@/pages/RegisterPage/RegisterPage';
import CreateCaminPage from '@/pages/CreateCaminPage/CreateCaminPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage/ResetPasswordPage';
import AppShell from '@/layouts/AppShell/AppShell';

/**
 * Lasă să treacă doar vizitatorii nelogați. Un user logat e trimis pe pagina principală.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
const GuestOnly = ({ children }) => {
  const { isAuthenticated } = useSession();
  return isAuthenticated ? <Navigate to="/" replace /> : children;
};

/**
 * Ecranul afișat când serverul nu poate fi contactat la pornire.
 *
 * @param {{ message: string, onRetry: () => void }} props
 */
const SessionUnavailable = ({ message, onRetry }) => (
  <div className="app-gate">
    <p>{message}</p>
    <button type="button" className="app-gate__retry" onClick={onRetry}>
      Încearcă din nou
    </button>
  </div>
);

/**
 * @param {{ theme: 'light' | 'dark', toggleTheme: () => void }} props Tema curentă, trimisă mai departe în meniu.
 */
export default function AppRoutes({ theme, toggleTheme }) {
  const { status, error, isAuthenticated, retry } = useSession();

  if (status === 'loading') return <div className="app-gate">Se încarcă...</div>;
  if (status === 'error') return <SessionUnavailable message={error} onRetry={retry} />;

  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/inregistrare" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/camin-nou" element={<GuestOnly><CreateCaminPage /></GuestOnly>} />
      <Route path="/password/forgot" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
      {/* Adresa e cea din linkul trimis de backend pe email (`/password/reset?token=...`). */}
      <Route path="/password/reset" element={<ResetPasswordPage />} />
      <Route
        path="/*"
        element={isAuthenticated ? <AppShell theme={theme} toggleTheme={toggleTheme} /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}
