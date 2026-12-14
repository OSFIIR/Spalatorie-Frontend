/**
 * @fileoverview Ce arătăm cât se descarcă din rețea codul unei pagini (fallback-ul lui `<Suspense>`).
 *
 * DE CE: unele pagini (orarul unei mașini, „Rezervările mele”) se descarcă doar când le deschizi
 * (vezi `routes/lazyPage.js`). Cât vine codul, în loc de un ecran gol arătăm deja forma paginii
 * respective: același schelet gri pe care îl arată și pagina însăși cât își încarcă datele.
 * Așa utilizatorul vede o singură tranziție (schelet → pagină), nu două ecrane de încărcare diferite.
 *
 * CUM: alegem scheletul după adresă, cu `matchPath` din react-router (aceleași tipare ca în
 * `<Routes>` din `AppShell`). Paginile fără date de încărcat (profil, termeni) apar oricum aproape
 * instant, deci pentru ele nu arătăm nimic (`null`).
 */
import { matchPath, useLocation } from 'react-router-dom';
import MachineListSkeleton from '@rares/pages/MachineList/MachineListSkeleton';
import ScheduleSkeleton from '@rares/pages/MachineSchedule/ScheduleSkeleton';
import MyBookingsSkeleton from '@rares/pages/MyBookings/MyBookingsSkeleton';

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function RouteSkeleton() {
  const { pathname } = useLocation();

  if (matchPath('/', pathname)) return <MachineListSkeleton />;
  const schedule = matchPath('/masini/:machineId', pathname);
  if (schedule) return <ScheduleSkeleton machineId={schedule.params.machineId} />;
  if (matchPath('/rezervari', pathname)) return <MyBookingsSkeleton />;
  return null;
}
