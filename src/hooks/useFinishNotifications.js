import { useEffect } from "react";
import { useSession } from "@/context/SessionProvider";
import { getMyBookings, toBooking } from "@/api/bookingsApi";
import { onBookingsChange } from "@/live/socket";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function useFinishNotifications(machinesById) {
  const { activeCamin } = useSession();

  useEffect(() => {
    if (!activeCamin || !("Notification" in window)) return;
    let timers = [];

    const schedule = (bookings) => {
      timers.forEach(clearTimeout);
      timers = [];
      if (Notification.permission !== "granted") return;

      const now = Date.now();
      bookings
        .filter((b) => b.status === "active" && b.end > now && b.end - now < ONE_DAY_MS)
        .forEach((b) => {
          const machine = machinesById[b.machineId];
          const where = machine?.type === "dryer" ? "uscător" : "mașină";
          const timer = setTimeout(() => {
            new Notification(`${machine?.name || b.machineId} a terminat`, {
              body: `Poți să-ți iei hainele din ${where}.`,
              tag: `booking-${b.id}`,
            });
          }, b.end - now);
          timers.push(timer);
        });
    };

    const load = () => {
      getMyBookings(activeCamin)
        .then((list) => schedule((list || []).map(toBooking)))
        .catch(() => {});
    };

    load();
    const stop = onBookingsChange(load);

    return () => {
      timers.forEach(clearTimeout);
      stop();
    };
  }, [activeCamin, machinesById]);
}
