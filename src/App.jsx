import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import './theme.css';
import './App.scss';
import { useTheme } from './hooks/useTheme';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import SegmentedTabs from './components/SegmentedTabs/SegmentedTabs';
import MachineList from './pages/MachineList/MachineList';
import MachineSchedule from './pages/MachineSchedule/MachineSchedule';
import MyBookings from './pages/MyBookings/MyBookings';
import AdminPanel from './pages/AdminPanel/AdminPanel';
import LoginPage from './pages/LoginPage/LoginPage';
import RegisterPage from './pages/RegisterPage/RegisterPage';
import { IS_DEV } from './utils/config';
import ProfilePage from './pages/ProfilePage/ProfilePage';

// Poziția fiecărui cerc (în ordine: blob 1, 2, 3) pentru fiecare "scenă" —
// amplitudine calibrată să nu iasă din ecran pe telefon și să nu taie haotic cardurile.
const SCENES = {
  machines: [
    'translate(0%, 0%) scale(1)',
    'translate(0%, 0%) scale(1)',
    'translate(0%, 0%) scale(1)',
  ],
  schedule: [
    'translate(-18%, 22%) scale(1.06)',
    'translate(18%, -18%) scale(0.96)',
    'translate(-15%, 18%) scale(1.08)',
  ],
  bookings: [
    'translate(-32%, 38%) scale(1.1)',
    'translate(28%, -32%) scale(1.04)',
    'translate(-22%, -25%) scale(1.12)',
  ],
  admin: [
    'translate(-24%, 28%) scale(1.08)',
    'translate(22%, -24%) scale(1.05)',
    'translate(18%, 20%) scale(0.95)',
  ],
};

function getSceneFromPath(pathname) {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/rezervari')) return 'bookings';
  if (pathname.startsWith('/masini/')) return 'schedule';
  return 'machines';
}

function AppShell({ theme, toggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();

  // isAdmin vine din sesiunea confirmată de server. Aici doar ascunde/arată interfața;
  // serverul verifică din nou rolul la fiecare cerere către endpoint-urile de admin.
  const { isAdmin, user } = useAuth();

  const activeView = location.pathname.startsWith('/admin')
    ? 'admin'
    : location.pathname.startsWith('/profil')
      ? 'profile'
      : location.pathname.startsWith('/rezervari')
        ? 'bookings'
        : 'machines';

  const scene = getSceneFromPath(location.pathname);
  const [t1, t2, t3] = SCENES[scene];

  if (activeView === 'admin') {
    if (!isAdmin) return <Navigate to="/" replace />;
    return (
      <div className="app-shell">
        <div
          aria-hidden="true"
          className="bg-blob bg-blob-1"
          style={{ transform: t1 }}
        ></div>
        <div
          aria-hidden="true"
          className="bg-blob bg-blob-2"
          style={{ transform: t2 }}
        ></div>
        <div
          aria-hidden="true"
          className="bg-blob bg-blob-3"
          style={{ transform: t3 }}
        ></div>
        <AdminPanel theme={theme} toggleTheme={toggleTheme} />
      </div>
    );
  }

  const handleNavChange = (next) => {
    if (next === 'bookings') navigate('/rezervari');
    else navigate('/');
  };

  return (
    <div className="app-shell">
      {/* Cercurile sunt fixe față de ecran (nu depind de înălțimea conținutului)
          și se mută animat când se schimbă pagina */}
      <div
        aria-hidden="true"
        className="bg-blob bg-blob-1"
        style={{ transform: t1 }}
      ></div>
      <div
        aria-hidden="true"
        className="bg-blob bg-blob-2"
        style={{ transform: t2 }}
      ></div>
      <div
        aria-hidden="true"
        className="bg-blob bg-blob-3"
        style={{ transform: t3 }}
      ></div>

      <Navbar
        theme={theme}
        toggleTheme={toggleTheme}
        isAdmin={isAdmin}
        user={user}
      />

      <div className="app-shell__container">
        {/* Navigare între pagini */}
        {activeView !== 'profile' && (
          <nav className="app-shell__nav" aria-label="Navigare principală">
            <SegmentedTabs
              label="Pagini"
              value={activeView}
              onChange={handleNavChange}
              options={[
                { value: 'machines', label: 'Mașini' },
                { value: 'bookings', label: 'Rezervările mele' },
              ]}
            />
          </nav>
        )}

        <main className="app-shell__main">
          <div key={location.pathname} className="view-enter app-shell__view">
            <Routes>
              <Route path="/" element={<MachineList />} />
              <Route path="/masini" element={<Navigate to="/" replace />} />
              <Route path="/masini/:machineId" element={<MachineSchedule />} />
              <Route path="/rezervari" element={<MyBookings />} />
              <Route path="/profil" element={<ProfilePage />} />
              <Route
                path="/admin"
                element={isAdmin ? <AdminPanel /> : <Navigate to="/" replace />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>

      <Footer isAdmin={isAdmin} />
    </div>
  );
}

/**
 * Poarta de acces: până când serverul nu confirmă sesiunea, nu se montează nicio pagină
 * și nu se face nicio cerere de date. La logout sau la 401, AppShell se demontează,
 * deci nu rămân în memorie date ale utilizatorului anterior.
 */
function Gate({ theme, toggleTheme }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-gate-loading">
        se incarca.
      </div>
    );
  }

  
  const authPagesOpen = !user || IS_DEV;

  return (
    <Routes>
      <Route path="/login" element={authPagesOpen ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route
        path="/inregistrare"
        element={authPagesOpen ? <RegisterPage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/*"
        element={user ? <AppShell theme={theme} toggleTheme={toggleTheme} /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <BrowserRouter>
      <AuthProvider>
        <Gate theme={theme} toggleTheme={toggleTheme} />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
