/**
 * @fileoverview Spune în ce stare e căminul userului logat, ca aplicația să știe ce pagini arată.
 *
 * CELE PATRU STĂRI
 * - `"loading"`: datele căminului încă vin de la server; paginile își arată scheletul gri.
 * - `"active"`: totul merge normal.
 * - `"inactive"`: super adminul a oprit spălătoria căminului (serverul răspunde `InactiveCamin`
 *   sau căminul are `isActive: false`). Aplicația arată doar un mesaj, plus profilul.
 * - `"deleted"`: căminul nu mai există (serverul răspunde `NonExistentCamin`). Userul rămâne cu
 *   contul, dar poate folosi doar profilul, ca să-și aleagă alt cămin.
 *
 * DE CE UN HOOK SEPARAT?
 * Aceeași decizie e nevoie în mai multe locuri (`AppShell`, notificări). Dacă fiecare ar citi singur
 * codul de eroare, ar fi ușor ca unul să uite de un caz. Așa regula e scrisă o singură dată.
 *
 * Super adminul nu ține de un cămin, deci pentru el căminul e mereu „activ”.
 */
import { useCamin } from './useCamin';
import { useSession } from '@rares/context/SessionProvider';

/**
 * @returns {"loading" | "active" | "inactive" | "deleted"} Starea căminului curent.
 */
export function useCaminStatus() {
  const { isSuperAdmin } = useSession();
  const { camin, error } = useCamin();

  if (isSuperAdmin) return 'active';
  if (error?.code === 'NonExistentCamin') return 'deleted';
  if (error?.code === 'InactiveCamin') return 'inactive';
  // Altă eroare (de ex. serverul nu răspunde): nu blocăm aplicația, fiecare pagină își arată eroarea.
  if (error) return 'active';
  if (!camin) return 'loading';
  return camin.isActive === false ? 'inactive' : 'active';
}
