import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@/features/auth/SessionProvider';
import PendingBanner from '@/features/auth/components/PendingBanner/PendingBanner';
import MachineList from '@/features/machines/pages/MachineList/MachineList';
import MachineSchedule from '@/features/bookings/pages/MachineSchedule/MachineSchedule';
import MyBookings from '@/features/bookings/pages/MyBookings/MyBookings';
import AdminPanel from '@/features/admin/pages/AdminPanel/AdminPanel';
import ProfilePage from '@/features/profile/pages/ProfilePage/ProfilePage';
import SegmentedTabs from '@/shared/components/SegmentedTabs/SegmentedTabs';
import Navbar from './layout/Navbar/Navbar';
import { SCENES, sceneForPath, viewForPath } from './scenes';

const NAV_OPTIONS = [
  { value: 'machines', label: 'Mașini' },
  { value: 'bookings', label: 'Rezervările mele' },
];

export default function AppShell({ theme, toggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, isApproved } = useSession();
  const canAdminister = isAdmin && isApproved;

  const blobs = SCENES[sceneForPath(location.pathname)];

  return (
    <div className="app-shell">
      {blobs.map((transform, index) => (
        <div key={index} aria-hidden="true" className={`bg-blob bg-blob-${index + 1}`} style={{ transform }} />
      ))}

      <Navbar theme={theme} toggleTheme={toggleTheme} isAdmin={canAdminister} user={user} />

      <div className="app-shell__container">
        {!isApproved && <PendingBanner />}

        <nav className="app-shell__nav" aria-label="Navigare principală">
          <SegmentedTabs
            label="Pagini"
            value={viewForPath(location.pathname)}
            onChange={(next) => navigate(next === 'bookings' ? '/rezervari' : '/')}
            options={NAV_OPTIONS}
          />
        </nav>

        <main className="app-shell__main">
          <div key={location.pathname} className="view-enter app-shell__view">
            <Routes>
              <Route path="/" element={<MachineList />} />
              <Route path="/masini" element={<Navigate to="/" replace />} />
              <Route path="/masini/:machineId" element={<MachineSchedule />} />
              <Route path="/rezervari" element={<MyBookings />} />
              <Route path="/profil" element={<ProfilePage />} />
              <Route path="/admin" element={canAdminister ? <AdminPanel /> : <Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
