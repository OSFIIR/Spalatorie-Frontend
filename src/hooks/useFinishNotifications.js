/**
 * @fileoverview Notificare de browser când se termină o rezervare de-a ta („Uscătorul 1 a terminat”).
 *
 * CUM FUNCȚIONEAZĂ
 * Hook-ul ascultă rezervările tale (aceeași listă din cache ca „Rezervările mele”, deci nu face cereri în plus) și,
 * pentru fiecare rezervare care rulează sau începe azi, programează cu `setTimeout` o notificare la ora de final.
 * Când lista se schimbă (ai anulat, ai pornit alt uscător), timerele vechi sunt oprite și puse din nou.
 *
 * LIMITE (de știut)
 * - Merge doar cât timp aplicația e deschisă, chiar și într-un tab din fundal. Pentru notificări cu aplicația
 *   închisă ar trebui notificări „push” (PWA), un proiect separat.
 * - Apare doar dacă ai dat permisiunea. O cere fereastra „Pornește acum”, adică exact când studentul înțelege de
 *   ce ar vrea o notificare. Fără permisiune, hook-ul nu face nimic.
 */
import { useEffect } from 'react';
import { bookingsApi } from '@/api/bookingsApi';
import { logError } from '@/utils/logger';

/** Peste această durată nu programăm timere: rezervările de mâine își primesc timerul mâine. */
const MAX_DELAY_MS = 24 * 60 * 60 * 1000;

/** @returns {boolean} Dacă browserul poate afișa notificări și userul a permis. */
const canNotify = () => {
  try {
    return 'Notification' in window && Notification.permission === 'granted';
  } catch {
    return false;
  }
};

/**
 * @param {{ enabled: boolean, machinesById: Record<string, { name: string, type: string }> }} options
 *   `enabled` = userul e aprobat și căminul activ (altfel nu are rezervări de urmărit).
 */
export function useFinishNotifications({ enabled, machinesById }) {
  useEffect(() => {
    if (!enabled) return undefined;
    let timers = [];

    const clearTimers = () => {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    };

    const unsubscribe = bookingsApi.subscribeMyBookings(
      (list) => {
        clearTimers();
        if (!canNotify()) return;
        const now = Date.now();
        list
          .filter((b) => b.status !== 'cancelled' && b.end.getTime() > now && b.end.getTime() - now < MAX_DELAY_MS)
          .forEach((b) => {
            const machine = machinesById[b.machineId];
            const name = machine?.name ?? b.machineId;
            const id = setTimeout(() => {
              try {
                new Notification(`${name} a terminat`, {
                  body: machine?.type === 'dryer' ? 'Poți să-ți iei hainele din uscător.' : 'Poți să-ți iei hainele din mașină.',
                  tag: `booking-${b.id}`,
                });
              } catch (error) {
                logError('notify:finish', error);
              }
            }, b.end.getTime() - now);
            timers.push(id);
          });
      },
      (error) => logError('notify:bookings', error)
    );

    return () => {
      clearTimers();
      unsubscribe();
    };
  }, [enabled, machinesById]);
}
