/**
 * @fileoverview Panoul de administrare al căminului (`/admin`), vizibil doar adminilor aprobați
 * (și super adminului, pentru căminul în care a intrat).
 *
 * SECȚIUNILE PANOULUI (sidebar pe desktop, bară jos pe mobil). Fiecare are adresa ei: `/admin`, `/admin/masini`,
 * `/admin/programari` (cu filtre: `/admin/programari/anulate`...), `/admin/utilizatori`, `/admin/setari`.
 * 1. Dashboard: statistici rapide, disponibilitate sistem, emailurile trimise azi (`EmailUsageCard`)
 *    și board cu programări.
 * 2. Mașini & Mentenanță: mașini active/oprite, lista mentenanțelor (cu ștergere) și creare intervale de
 *    mentenanță (cu motiv și email).
 * 3. Programări: rezervările viitoare plus cele terminate sau anulate din ultimele 7 zile, filtre (toate, în curs,
 *    viitoare, finalizate, anulate),
 *    anulare cu motiv (6–500 caractere) și ștergere.
 * 4. Utilizatori: aprobare/dezactivare, rol admin/user, mutare în altă cameră/cămin, ștergere cont.
 * 5. Setări: program, zile în avans, număr mașini/uscătoare, limită zilnică și datele căminului (`CaminDetailsCard`).
 *
 * CUM E ORGANIZAT CODUL
 * Fișierul ăsta doar pune piesele împreună. Restul e împărțit pe roluri:
 * - `hooks/`: logica (starea și acțiunile), câte un hook pentru fiecare zonă: setări, utilizatori,
 * *   mentenanțe și programări (mesajele de succes și erorile apar ca toast-uri);
 * - `sections/`: ce se vede, câte un fișier pentru fiecare secțiune, plus meniul, bara de sus, bara de jos
 *   de pe telefon și ferestrele de confirmare;
 * - `cards/`: cardul unei programări, al unui utilizator și inelele din dashboard;
 * - `adminHelpers.js`: constante și funcții simple, fără React.
 *
 * OBIECTUL `admin`
 * Toate valorile din hook-uri (plus navigarea) sunt adunate într-un singur obiect, `admin`, dat fiecărei
 * secțiuni. Fiecare secțiune ia din el doar ce folosește: `const { users, handleSave } = admin;`.
 * Așa, o secțiune nouă nu cere zeci de props separate.
 */
import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { subDays } from 'date-fns';
import { useSession } from '@/context/SessionProvider';
import { useMachines } from '@/hooks/useMachines';
import { isMaintenanceActiveAt } from '@/api/maintenanceApi';
import SettingsSkeleton from './sections/SettingsSkeleton';
import {
  BOOKING_FILTER_PATHS,
  SECTION_PATHS,
  SECTION_TITLES,
  SETTINGS_TAB_PATHS,
  SETTINGS_TAB_TITLES,
  adminPath,
  keyForPath,
} from './adminHelpers';
import { useAdminSettings } from './hooks/useAdminSettings';
import { useAdminUsers } from './hooks/useAdminUsers';
import { useAdminMaintenance } from './hooks/useAdminMaintenance';
import { useAdminBookings } from './hooks/useAdminBookings';
import BookingCard from './cards/BookingCard';
import UserCard from './cards/UserCard';
import AdminSidebar from './sections/AdminSidebar';
import AdminTopbar from './sections/AdminTopbar';
import DashboardSection from './sections/DashboardSection';
import BookingsSection from './sections/BookingsSection';
import MachinesSection from './sections/MachinesSection';
import UsersSection from './sections/UsersSection';
import SettingsSection from './sections/SettingsSection';
import AdminBottomNav from './sections/AdminBottomNav';
import AdminDialogs from './sections/AdminDialogs';
import './AdminPanel.scss';
import { t } from '@/i18n/i18n';
import ClosedCaminNotice from '@/components/banners/ClosedCaminNotice/ClosedCaminNotice';

/** Secțiunile panoului și componenta fiecăreia. */
const SECTIONS = {
  dashboard: DashboardSection,
  bookings: BookingsSection,
  machines: MachinesSection,
  users: UsersSection,
  settings: SettingsSection,
};

/**
 * @param {{ theme?: 'light' | 'dark', toggleTheme?: () => void }} props
 * @returns {import('react').JSX.Element}
 */
const AdminPanel = ({ theme = 'light', toggleTheme }) => {
  const { isAdmin, user, activeCamin } = useSession();

  // Mașinile de spălat primele, apoi uscătoarele, fiecare grup după nume („Mașina 2” înainte de „Mașina 10”).
  const { machines: machineList, machinesById: machinesMap } = useMachines();
  const machines = useMemo(
    () =>
      [...machineList].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'washer' ? -1 : 1;
        return a.name.localeCompare(b.name, 'ro', { numeric: true });
      }),
    [machineList],
  );

  // Secțiunea și filtrul de programări se citesc din adresă: `/admin/programari/anulate` →
  // secțiunea `bookings`, filtrul `cancelled` (vezi `SECTION_PATHS` în `adminHelpers.js`).
  const location = useLocation();
  const navigate = useNavigate();
  const [, sectionPart = '', filterPart = ''] = location.pathname.split('/').filter(Boolean);
  const activeSection = keyForPath(SECTION_PATHS, sectionPart);
  const bookingsSubFilter = keyForPath(BOOKING_FILTER_PATHS, filterPart);
  // Pagina din „Setări”: `/admin/setari/camere` → `rooms` (vezi `SETTINGS_TAB_PATHS`).
  const settingsTab = keyForPath(SETTINGS_TAB_PATHS, filterPart);
  /** Deschide o secțiune: doar navigăm la adresa ei. */
  const setActiveSection = (section) => navigate(adminPath(section));
  /** Alege un filtru de programări (deschide și secțiunea „Programări”). */
  const setBookingsSubFilter = (filter) => navigate(adminPath('bookings', filter));
  const [bookingsNavOpen, setBookingsNavOpen] = useState(true);
  /** Grupul „Setări” din meniu pornește închis; se deschide la click pe „Setări”. */
  const [settingsNavOpen, setSettingsNavOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Tab-uri mobile pentru vizualizarea pe câte o singură coloană pe telefon
  const [dashMobileCol, setDashMobileCol] = useState('upcoming'); // 'upcoming' | 'in_progress' | 'completed'
  const [machinesMobileCol, setMachinesMobileCol] = useState('active'); // 'active' | 'maint' | 'stopped'
  const [usersMobileCol, setUsersMobileCol] = useState('active'); // 'pending' | 'active' | 'admins'

  const settingsState = useAdminSettings({ machines });
  const { openMinutes, closeMinutes } = settingsState;
  const usersState = useAdminUsers({ isAdmin, activeCamin });
  const maintState = useAdminMaintenance({ openMinutes, closeMinutes });
  const bookingsState = useAdminBookings({ machinesMap, bookingsSubFilter: bookingsSubFilter ?? 'all' });

  const { allBookings, now } = bookingsState;
  const { users } = usersState;
  const { maintenances } = maintState;

  // Statistici pentru panoul superior
  const stats = useMemo(() => {
    const sevenDaysAgo = subDays(now, 7);
    const recentActive = allBookings.filter((b) => b.status !== 'cancelled' && b.start >= sevenDaysAgo);
    const recentCompleted = allBookings.filter(
      (b) => b.status !== 'cancelled' && b.end <= now && b.start >= sevenDaysAgo,
    );
    const pendingUsersCount = users.filter((u) => u.approved === false).length;
    const approvedUsersCount = users.filter((u) => u.approved !== false).length;
    const washers = machines.filter((machine) => machine.type === 'washer');
    const dryers = machines.filter((machine) => machine.type === 'dryer');
    // Doar mentenanțele în desfășurare acum scot un aparat din „active” (la fel ca în coloana „Mașini oprite”).
    const hasMaintenance = (machine) =>
      maintenances.some(
        (maintenance) => maintenance.machineIds.includes(machine.id) && isMaintenanceActiveAt(maintenance, now),
      );
    const functionalWashers = washers.filter((machine) => !hasMaintenance(machine)).length;
    const functionalDryers = dryers.filter((machine) => !hasMaintenance(machine)).length;
    const washerPct = washers.length > 0 ? Math.floor((functionalWashers / washers.length) * 100) : 0;
    const dryerPct = dryers.length > 0 ? Math.floor((functionalDryers / dryers.length) * 100) : 0;
    const usersPct = users.length > 0 ? Math.round((approvedUsersCount / users.length) * 100) : 100;

    return {
      recentTotal: recentActive.length,
      recentDone: recentCompleted.length,
      maintCount: maintenances.length,
      pendingUsers: pendingUsersCount,
      rings: [
        // `tone` alege culoarea din SCSS (clasele `adm__ring--washer` etc.), nu o culoare scrisă în JS.
        { label: t('Mașini de spălat active'), percent: washerPct, tone: 'washer' },
        { label: t('Uscătoare active'), percent: dryerPct, tone: 'dryer' },
        { label: t('Conturi aprobate'), percent: usersPct, tone: 'users' },
      ],
    };
  }, [allBookings, users, machines, maintenances, now]);

  if (!isAdmin) {
    return (
      <div className="adm__forbidden">
        <p className="adm__forbidden-title">{t('Acces interzis')}</p>
        <p className="adm__forbidden-text">{t('Această pagină este doar pentru administratori.')}</p>
      </div>
    );
  }

  // Cât se încarcă setările căminului NU mai ascundem tot panoul: meniul, titlul și coloanele
  // rămân la locul lor, iar doar valorile care depind de cămin devin blocuri gri (`caminLoading`).
  const caminLoading = settingsState.loading;

  // Adresă de admin care nu există (ex. `/admin/ceva` sau `/admin/setari/ceva`): ducem adminul la Dashboard.
  let unknownFilter = Boolean(filterPart);
  if (activeSection === 'bookings') unknownFilter = bookingsSubFilter === null;
  if (activeSection === 'settings') unknownFilter = settingsTab === null;
  if (activeSection === null || unknownFilter) {
    return <Navigate to="/admin" replace />;
  }

  /**
   * Deschide o secțiune (și, la „Programări”, un filtru). Pe telefon închide și meniul.
   *
   * @param {keyof typeof SECTIONS} sec
   * @param {string | null} [sub] Filtrul de programări (`all`, `in_progress`, `upcoming`, `completed`, `cancelled`)
   *   sau pagina din setări (`config`, `camin`, `rooms`, `documents`).
   */
  const selectSection = (sec, sub = null) => {
    navigate(adminPath(sec, sub));
    setMobileSidebarOpen(false);
  };

  /**
   * Deschide formularul de mentenanță, cu mașina dată deja bifată.
   *
   * @param {string} [machineId]
   */
  const openMaintModalForMachine = (machineId = '') => {
    if (machineId) {
      maintState.setMaintMachineIds((prev) => (prev.includes(machineId) ? prev : [...prev, machineId]));
    }
    setActiveSection('machines');
    maintState.setMaintModalOpen(true);
  };

  /**
   * Mentenanța care ține fiecare aparat oprit chiar acum, după id-ul aparatului (ex. `{ M2: {...} }`).
   * Un aparat apare aici doar în timpul intervalului orar al mentenanței, nu toată ziua și nici înainte
   * să înceapă. Se recalculează la fiecare randare: când se schimbă lista sau când trece timpul (`now`
   * avansează la 30 de secunde), așa că aparatul trece singur în „Mașini oprite” la ora de început și
   * revine în „Mașini active” la final.
   *
   * De ce nu `useMemo`? Suntem după `return`-urile de mai sus (acces interzis, adresă greșită), iar React
   * cere ca hook-urile să fie apelate mereu, în aceeași ordine. Calculul e oricum mic (câteva mentenanțe).
   */
  const maintenanceNowById = {};
  for (const maintenance of maintenances) {
    if (!isMaintenanceActiveAt(maintenance, now)) continue;
    for (const machineId of maintenance.machineIds) {
      if (!maintenanceNowById[machineId]) maintenanceNowById[machineId] = maintenance;
    }
  }

  // Grupare mașini pe 3 coloane Kanban. „Oprite” = dezactivate sau în mentenanță chiar acum.
  const isStopped = (m) => m.enabled === false || Boolean(maintenanceNowById[m.id]);
  const activeMachinesList = machines.filter((m) => !isStopped(m));
  const disabledMachinesList = machines.filter(isStopped);

  const admin = {
    ...settingsState,
    ...usersState,
    ...maintState,
    ...bookingsState,
    user,
    theme,
    toggleTheme,
    machines,
    machinesMap,
    activeMachinesList,
    disabledMachinesList,
    maintenanceNowById,
    stats,
    activeSection,
    setActiveSection,
    bookingsSubFilter,
    setBookingsSubFilter,
    bookingsNavOpen,
    setBookingsNavOpen,
    settingsTab,
    settingsTabTitles: SETTINGS_TAB_TITLES,
    settingsNavOpen,
    setSettingsNavOpen,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    dashMobileCol,
    setDashMobileCol,
    machinesMobileCol,
    setMachinesMobileCol,
    usersMobileCol,
    setUsersMobileCol,
    selectSection,
    openMaintModalForMachine,
    sectionTitles: SECTION_TITLES,
    caminLoading,
  };
  admin.renderBookingCard = (b, accentClass, showUserDetails = false) => (
    <BookingCard key={b.id} booking={b} accentClass={accentClass} showUserDetails={showUserDetails} admin={admin} />
  );
  admin.renderUserCard = (u, accentClass, tagClass, tagLabel) => (
    <UserCard key={u.id} user={u} accentClass={accentClass} tagClass={tagClass} tagLabel={tagLabel} admin={admin} />
  );

  // Formularul de setări pornește de la valorile salvate, deci până vin ele arătăm doar forma lui.
  const Section = caminLoading && activeSection === 'settings' ? SettingsSkeleton : SECTIONS[activeSection];

  return (
    <div className="adm">
      <AdminSidebar admin={admin} />

      {/* CONȚINUT PRINCIPAL DREAPTA */}
      <main className="adm__main" data-tutorial="admin-main-content">
        <AdminTopbar admin={admin} />
        {/* Doar pentru super admin: căminul e închis pentru studenți și admini (vezi ClosedCaminNotice). */}
        <ClosedCaminNotice />
        <Section admin={admin} />
      </main>

      <AdminBottomNav admin={admin} />
      <AdminDialogs admin={admin} />
    </div>
  );
};

export default AdminPanel;
