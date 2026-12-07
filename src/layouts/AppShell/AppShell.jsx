/**
 * @fileoverview „Scheletul” paginilor pentru userii logați: fundal, meniu, tab-uri și rutele interne.
 *
 * CE E UN LAYOUT?
 * Partea care rămâne la fel când schimbi pagina: meniul de sus, tab-urile „Mașini / Rezervările mele”,
 * cercurile din fundal. Doar zona din mijloc (`<main>`) se schimbă după adresă.
 *
 * RUTE IMBRICATE
 * `AppRoutes` trimite aici orice adresă (`/*`). Aici avem un al doilea `<Routes>` care alege pagina:
 * `/` → lista de mașini, `/masini/M1` → orarul mașinii M1 (`:machineId` e un parametru citit cu
 * `useParams()`), `/rezervari`, `/profil`, `/admin`.
 *
 * CĂMIN INACTIV
 * Dacă super adminul a dezactivat căminul (`useCaminStatus`), nu afișăm tab-urile și nicio pagină a
 * spălătoriei, ci doar `InactiveCaminBanner`. Profilul rămâne accesibil (schimbarea căminului, logout).
 *
 * `key={location.pathname}` pe containerul paginii face ca React să recreeze containerul la fiecare
 * schimbare de adresă, deci animația de intrare (`view-enter`) rulează din nou.
 */
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import PendingBanner from '@/components/PendingBanner/PendingBanner';
import InactiveCaminBanner from '@/components/InactiveCaminBanner/InactiveCaminBanner';
import Loading from '@/components/Loading/Loading';
import { useCaminStatus } from '@/hooks/useCaminStatus';
import MachineList from '@/pages/MachineList/MachineList';
import MachineSchedule from '@/pages/MachineSchedule/MachineSchedule';
import MyBookings from '@/pages/MyBookings/MyBookings';
import AdminPanel from '@/pages/AdminPanel/AdminPanel';
import ProfilePage from '@/pages/ProfilePage/ProfilePage';
import SegmentedTabs from '@/components/SegmentedTabs/SegmentedTabs';
import Navbar from '@/components/Navbar/Navbar';
import Footer from '@/components/Footer/Footer';
import FinishNotifier from '@/components/FinishNotifier/FinishNotifier';
import { SCENES, sceneForPath, viewForPath } from './scenes';

/** Tab-urile de navigare de sub meniu. */
const NAV_OPTIONS = [
  { value: 'machines', label: 'Mașini' },
  { value: 'bookings', label: 'Rezervările mele' },
];

/**
 * @param {{ theme: 'light' | 'dark', toggleTheme: () => void }} props
 */
export default function AppShell({ theme, toggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, isApproved } = useSession();
  const caminStatus = useCaminStatus();
  const caminInactive = caminStatus === 'inactive';

  /** Panoul de admin apare doar pentru adminii aprobați. Serverul verifică și el rolul. */
  const canAdminister = isAdmin && isApproved && !caminInactive;

  /** Pozițiile celor 3 cercuri decorative din fundal pentru pagina curentă. */
  const activeView = viewForPath(location.pathname);
  const blobs = SCENES[sceneForPath(location.pathname)];

  if (activeView === 'admin' && caminStatus === 'active') {
    if (!canAdminister) return <Navigate to="/" replace />;
    return (
      <div className="app-shell">
        {blobs.map((transform, index) => (
          <div key={index} aria-hidden="true" className={`bg-blob bg-blob-${index + 1}`} style={{ transform }} />
        ))}
        <AdminPanel theme={theme} toggleTheme={toggleTheme} />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {blobs.map((transform, index) => (
        <div key={index} aria-hidden="true" className={`bg-blob bg-blob-${index + 1}`} style={{ transform }} />
      ))}

      <Navbar theme={theme} toggleTheme={toggleTheme} isAdmin={canAdminister} user={user} />

      <div className="app-shell__container">
        {!isApproved && !caminInactive && <PendingBanner />}

        {!caminInactive && activeView !== 'profile' && (
        <nav className="app-shell__nav" aria-label="Navigare principală">
          <SegmentedTabs
            label="Pagini"
            value={activeView}
            onChange={(next) => navigate(next === 'bookings' ? '/rezervari' : '/')}
            options={NAV_OPTIONS}
          />
        </nav>
        )}

        <main className="app-shell__main">
          <div key={location.pathname} className="view-enter app-shell__view">
            {caminStatus === 'loading' && <Loading />}
            {caminInactive && (
              <Routes>
                <Route path="/profil" element={<ProfilePage />} />
                <Route path="*" element={<InactiveCaminBanner />} />
              </Routes>
            )}
            {caminStatus === 'active' && (
            <Routes>
              <Route path="/" element={<MachineList />} />
              <Route path="/masini" element={<Navigate to="/" replace />} />
              <Route path="/masini/:machineId" element={<MachineSchedule />} />
              <Route path="/rezervari" element={<MyBookings />} />
              <Route path="/profil" element={<ProfilePage />} />
              <Route path="/admin/*" element={canAdminister ? <AdminPanel theme={theme} toggleTheme={toggleTheme} /> : <Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            )}
          </div>
        </main>
      </div>

      <Footer isAdmin={canAdminister} />

      {/* Notificare „Uscătorul 1 a terminat” la finalul rezervărilor tale (doar dacă ai dat permisiunea). */}
      {isApproved && caminStatus === 'active' && <FinishNotifier />}
    </div>
  );
}
