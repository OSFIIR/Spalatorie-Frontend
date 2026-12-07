import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "@/context/SessionProvider";
import { applyChanges, getBookings, toBooking } from "@/api/bookingsApi";
import { onLive } from "@/live/socket";
import { BookingsContext } from "@/hooks/useBookings";

export function BookingsProvider({ children }) {
  const { activeCamin, isApproved } = useSession();
  const [state, setState] = useState({ camin: null, list: [] });

  const reload = useCallback(() => {
    if (!activeCamin || !isApproved) return Promise.resolve();
    return getBookings(activeCamin, new Date())
      .then((list) => setState({ camin: activeCamin, list: list || [] }))
      .catch((err) => console.error("Rezervări", err));
  }, [activeCamin, isApproved]);

  useEffect(() => {
    reload();
    return onLive("programari", (message) => {
      if (!message) reload();
      else setState((s) => ({ ...s, list: applyChanges(s.list, message.changes || []) }));
    });
  }, [reload]);

  const value = useMemo(() => {
    const raw = state.camin === activeCamin ? state.list : [];
    return { bookings: raw.map(toBooking), reload };
  }, [state, activeCamin, reload]);

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}
