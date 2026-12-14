import { useEffect } from 'react';
import { useBookings } from '@rares/hooks/useBookings';
import { t } from '@rares/i18n/i18n';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function useFinishNotifications(machinesById) {
  const { bookings } = useBookings();

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const now = Date.now();
    const timers = bookings
      .filter((b) => b.mine && b.end > now && b.end - now < ONE_DAY_MS)
      .map((b) => {
        const machine = machinesById[b.machineId];
        const where = machine?.type === 'dryer' ? t('uscător') : t('mașină');
        return setTimeout(() => {
          new Notification(t('{machine} a terminat', { machine: machine?.name || b.machineId }), {
            body: t('Poți să-ți iei hainele din {where}.', { where }),
            tag: `booking-${b.id}`,
          });
        }, b.end - now);
      });

    return () => timers.forEach(clearTimeout);
  }, [bookings, machinesById]);
}
