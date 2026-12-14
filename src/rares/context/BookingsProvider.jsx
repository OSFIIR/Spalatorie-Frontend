import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '@rares/context/SessionProvider';
import { applyBookingChanges, getBookings, toBooking } from '@rares/api/bookingsApi';
import { onLive } from '@rares/live/socket';
import { BookingsContext } from '@rares/hooks/useBookings';
import { logError } from '@rares/utils/logger';

export function BookingsProvider({ children }) {
  const { activeCamin, isApproved } = useSession();
  const [state, setState] = useState({ camin: null, list: [] });

  const reload = useCallback(() => {
    if (!activeCamin || !isApproved) return Promise.resolve();
    return getBookings(activeCamin, new Date())
      .then((list) => setState({ camin: activeCamin, list: list || [] }))
      .catch((err) => {
        logError('bookings:load', err);
        // Dacă prima încărcare pică, nu lăsăm paginile cu blocuri gri la nesfârșit:
        // marcăm căminul ca „încărcat” cu o listă goală. O listă deja primită rămâne neatinsă.
        setState((s) => (s.camin === activeCamin ? s : { camin: activeCamin, list: [] }));
      });
  }, [activeCamin, isApproved]);

  useEffect(() => {
    reload();
    return onLive('programari', (message) => {
      if (!message) reload();
      else setState((s) => ({ ...s, list: applyBookingChanges(s.list, message.changes || []) }));
    });
  }, [reload]);

  const value = useMemo(() => {
    const raw = state.camin === activeCamin ? state.list : [];
    // `loading`: încă n-a venit lista pentru căminul curent. Un cont neaprobat nu primește
    // programări deloc, deci pentru el nu e nimic de așteptat.
    const loading = Boolean(activeCamin) && isApproved && state.camin !== activeCamin;
    return { bookings: raw.map(toBooking), reload, loading };
  }, [state, activeCamin, isApproved, reload]);

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}
