import { Navigate, Route, Routes } from 'react-router-dom';
import { useSession } from '@/features/auth/SessionProvider';
import LoginPage from '@/features/auth/pages/LoginPage/LoginPage';
import RegisterPage from '@/features/auth/pages/RegisterPage/RegisterPage';
import CreateCaminPage from '@/features/camin/pages/CreateCaminPage/CreateCaminPage';
import AppShell from './AppShell';

const GuestOnly = ({ children }) => {
  const { isAuthenticated } = useSession();
  return isAuthenticated ? <Navigate to="/" replace /> : children;
};

const SessionUnavailable = ({ message, onRetry }) => (
  <div className="app-gate">
    <p>{message}</p>
    <button type="button" className="app-gate__retry" onClick={onRetry}>
      Încearcă din nou
    </button>
  </div>
);

export default function AppRoutes({ theme, toggleTheme }) {
  const { status, error, isAuthenticated, retry } = useSession();

  if (status === 'loading') return <div className="app-gate">Se încarcă...</div>;
  if (status === 'error') return <SessionUnavailable message={error} onRetry={retry} />;

  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/inregistrare" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/camin-nou" element={<GuestOnly><CreateCaminPage /></GuestOnly>} />
      <Route
        path="/*"
        element={isAuthenticated ? <AppShell theme={theme} toggleTheme={toggleTheme} /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}
