/**
 * @fileoverview „Scheletul” paginilor pentru userii logați: meniu, tab-uri și rutele interne.
 *
 * CE E UN LAYOUT?
 * Partea care rămâne la fel când schimbi pagina: meniul de sus, tab-urile „Mașini / Rezervările mele”
 * și subsolul. Doar zona din mijloc (`<main>`) se schimbă după adresă.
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
 * CĂMIN ȘTERS
 * Dacă super adminul a șters căminul (`useCaminStatus` dă `"deleted"`), userul își păstrează contul,
 * dar poate folosi doar profilul: orice altă adresă îl duce la `/profil`, unde `DeletedCaminNotice`
 * îi explică ce s-a întâmplat și îl trimite la cardul „Schimbă căminul”.
 *
 * PAGINI LA CERERE ȘI ERORI
 * Paginile (în afară de lista de mașini) se descarcă doar când sunt deschise (`lazyPage`); `<Suspense>`
 * arată între timp scheletul gri al paginii (`RouteSkeleton`). `ErrorBoundary` prinde o pagină care crapă și arată un mesaj în locul ei,
 * fără să strice meniul. O adresă necunoscută arată pagina „404”. `/admin` e păzit de `RequireAdmin`.
 *
 * `key={viewKey(location.pathname)}` pe containerul paginii face ca React să recreeze containerul la fiecare
 * pagină nouă, deci animația de intrare (`view-enter`) rulează din nou. Secțiunile profilului au toate cheia
 * `/profil`: trecerea între ele schimbă doar conținutul, fără animație și fără senzația de reîncărcare.
 */
import { Suspense, useEffect, useMemo } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@rares/context/SessionProvider';
import PendingBanner from '@rares/components/banners/PendingBanner/PendingBanner';
import InactiveCaminBanner from '@rares/components/banners/InactiveCaminBanner/InactiveCaminBanner';
import DeletedCaminNotice from '@rares/components/banners/DeletedCaminNotice/DeletedCaminNotice';
import ClosedCaminNotice from '@rares/components/banners/ClosedCaminNotice/ClosedCaminNotice';
import RouteSkeleton from './RouteSkeleton';
import { useCaminStatus } from '@rares/hooks/useCaminStatus';
import MachineList from '@rares/pages/MachineList/MachineList';
import NotFoundPage from '@rares/pages/NotFoundPage/NotFoundPage';
import ErrorBoundary from '@rares/components/layout/ErrorBoundary/ErrorBoundary';
import ConnectionStatus from '@rares/components/layout/ConnectionStatus/ConnectionStatus';
import PromoPopupHost from '@rares/components/popups/PromoPopupHost/PromoPopupHost';
import { RequireAdmin } from '@rares/routes/guards';
import { lazyPage } from '@rares/routes/lazyPage';
import SegmentedTabs from '@rares/components/ui/SegmentedTabs/SegmentedTabs';
import Navbar from '@rares/components/layout/Navbar/Navbar';
import Footer from '@rares/components/layout/Footer/Footer';
import FinishNotifier from '@rares/components/machines/FinishNotifier/FinishNotifier';
import TutorialAssistant from '@rares/components/tutorials/TutorialAssistant';
import { MAIN_TUTORIALS } from '@rares/tutorials/mainTutorials';
import { createMainWalkthrough } from '@rares/tutorials/mainTutorials';
import { useMachines } from '@rares/hooks/useMachines';
import { useSettings } from '@rares/hooks/useSettings';
import { features } from '@rares/config/features';
import { viewForPath, viewKey } from './scenes';
import { t } from '@rares/i18n/i18n';

// Paginile care nu sunt prima vedere se descarcă doar când userul intră pe ele (vezi `routes/lazyPage.js`).
// Panoul de admin, cel mai mare, nu ajunge deloc în browserul studenților.
const MachineSchedule = lazyPage(() => import('@rares/pages/MachineSchedule/MachineSchedule'));
const MyBookings = lazyPage(() => import('@rares/pages/MyBookings/MyBookings'));
const AdminPanel = lazyPage(() => import('@rares/pages/AdminPanel/AdminPanel'));
const ProfilePage = lazyPage(() => import('@rares/pages/ProfilePage/ProfilePage'));
const TermsPage = lazyPage(() => import('@rares/pages/TermsPage/TermsPage'));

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
  const { user, isAdmin, isApproved, activeCamin, markTutorialSeen } = useSession();
  const caminStatus = useCaminStatus();
  const caminDeleted = caminStatus === 'deleted';
  // Căminul oprit sau șters: nu arătăm spălătoria, doar profilul (și termenii).
  const caminInactive = caminStatus === 'inactive' || caminDeleted;
  const { machines, loading: machinesLoading } = useMachines();
  const settings = useSettings();

  /** Panoul de admin apare doar pentru adminii aprobați. Serverul verifică și el rolul. */
  const canAdminister = isAdmin && isApproved && !caminInactive;
  const tutorialCoursePermissions = useMemo(
    () => ({
      canBook: isApproved && !caminInactive,
      canAdminister,
      caminDeleted,
      caminInactive,
      maintenance: features.maintenance,
      noCamin: !activeCamin,
    }),
    [activeCamin, canAdminister, caminDeleted, caminInactive, isApproved],
  );
  const tutorialPermissions = { ...tutorialCoursePermissions, pathname: location.pathname };
  const tutorialReady = !machinesLoading && !settings.loading && (caminStatus !== 'loading' || !activeCamin);
  const walkthrough = useMemo(
    () =>
      tutorialReady
        ? createMainWalkthrough({
            machines,
            settings: { dryerStyle: settings.dryerStyle },
            permissions: tutorialCoursePermissions,
          })
        : null,
    [machines, settings.dryerStyle, tutorialCoursePermissions, tutorialReady],
  );
  const tutorialCatalog = useMemo(
    () => (walkthrough ? [walkthrough, ...MAIN_TUTORIALS] : MAIN_TUTORIALS),
    [walkthrough],
  );

  // Descărcăm în fundal paginile în care userul intră des, imediat ce browserul e liber
  // (`requestIdleCallback`). Așa, la apăsarea unei mașini orarul apare pe loc, fără pauza în care
  // aplicația pare blocată (vezi `preload` în `routes/lazyPage.js`). Panoul de admin doar pentru admini.
  useEffect(() => {
    const pages = [MachineSchedule, MyBookings, ProfilePage, ...(canAdminister ? [AdminPanel] : [])];
    const run = () => pages.forEach((page) => page.preload());
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 1500);
    return () => window.clearTimeout(id);
  }, [canAdminister]);

  const activeView = viewForPath(location.pathname);

  // Panoul de admin își arată scheletul cât se încarcă setările căminului. Asistentul tutorialului
  // rămâne montat în același loc când utilizatorul trece între paginile aplicației și admin.
  const isAdminView = activeView === 'admin' && !caminInactive;

  return (
    <div className="app-shell">
      {isAdminView ? (
        <RequireAdmin allowed={canAdminister}>
          <>
            <ErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={null}>
                <AdminPanel theme={theme} toggleTheme={toggleTheme} />
              </Suspense>
            </ErrorBoundary>
            <ConnectionStatus />
          </>
        </RequireAdmin>
      ) : (
        <>
          {/* Primul element la Tab: sare peste meniu direct la pagină (pentru tastatură și cititoare de ecran). */}
          <a className="skip-link" href="#continut">
            {t('Sari la conținut')}
          </a>

          <Navbar theme={theme} toggleTheme={toggleTheme} isAdmin={canAdminister} user={user} />

          <div className="app-shell__container">
            {!isApproved && !caminInactive && <PendingBanner />}
            {/* Super adminul vede spălătoria și când e închisă, dar cu o bandă care spune asta. */}
            <ClosedCaminNotice />

            {!caminInactive && activeView !== 'profile' && (
              <nav className="app-shell__nav" aria-label={t('Navigare principală')}>
                <SegmentedTabs
                  label={t('Pagini')}
                  dataTutorial="primary-navigation"
                  value={activeView}
                  onChange={(next) => navigate(next === 'bookings' ? '/rezervari' : '/')}
                  options={NAV_OPTIONS}
                />
              </nav>
            )}

            <main id="continut" className="app-shell__main" tabIndex={-1}>
              {/* Secțiunile profilului (`/profil/parola`...) sunt aceeași pagină: aceeași cheie (`/profil`), deci
              schimbarea secțiunii nu recreează pagina și nu repornește animația de intrare. */}
              <div key={viewKey(location.pathname)} className="view-enter app-shell__view">
                <ErrorBoundary resetKey={location.pathname}>
                  {/* Cât se descarcă codul paginii arătăm deja scheletul ei (vezi `RouteSkeleton`). */}
                  <Suspense fallback={<RouteSkeleton />}>
                    {caminDeleted && (
                      <Routes>
                        <Route
                          path="/profil/*"
                          element={
                            <>
                              <DeletedCaminNotice />
                              <ProfilePage />
                            </>
                          }
                        />
                        <Route path="/termeni" element={<TermsPage />} />
                        <Route path="*" element={<Navigate to="/profil" replace />} />
                      </Routes>
                    )}
                    {caminInactive && !caminDeleted && (
                      <Routes>
                        <Route path="/profil/*" element={<ProfilePage />} />
                        <Route path="/termeni" element={<TermsPage />} />
                        <Route path="*" element={<InactiveCaminBanner />} />
                      </Routes>
                    )}
                    {/* Și cât se încarcă datele căminului (`loading`) arătăm paginile: fiecare își desenează
                singură scheletul până îi vin datele. */}
                    {!caminInactive && (
                      <Routes>
                        <Route path="/" element={<MachineList />} />
                        <Route path="/masini" element={<Navigate to="/" replace />} />
                        <Route path="/masini/:machineId" element={<MachineSchedule />} />
                        <Route path="/rezervari" element={<MyBookings />} />
                        <Route path="/profil/*" element={<ProfilePage />} />
                        <Route path="/termeni" element={<TermsPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    )}
                  </Suspense>
                </ErrorBoundary>
              </div>
            </main>
          </div>

          <Footer isAdmin={canAdminister} />

          {/* Notificare „Uscătorul 1 a terminat” la finalul rezervărilor tale (doar dacă ai dat permisiunea). */}
          {isApproved && caminStatus === 'active' && <FinishNotifier />}

          {/* Bandă jos când se pierde conexiunea live (vezi `live/connectionStatus.js`). */}
          <ConnectionStatus />

          {/* Pop-up-ul de promovare de la super admin, cerut după fiecare rezervare reușită. */}
          <PromoPopupHost />
        </>
      )}
      <TutorialAssistant
        key={user?.id ?? user?.email ?? 'anonymous'}
        appId="main"
        user={user}
        catalog={tutorialCatalog}
        permissions={tutorialPermissions}
        markSeenTutorial={markTutorialSeen}
        tourReady={tutorialReady}
      />
    </div>
  );
}
