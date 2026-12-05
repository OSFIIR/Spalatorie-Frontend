import { useEffect } from "react";
import { useBookings } from "@/hooks/useBookings";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function useFinishNotifications(machinesById) {
  const { bookings } = useBookings();

  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const now = Date.now();
    const timers = bookings
      .filter((b) => b.mine && b.end > now && b.end - now < ONE_DAY_MS)
      .map((b) => {
        const machine = machinesById[b.machineId];
        const where = machine?.type === "dryer" ? "uscător" : "mașină";
        return setTimeout(() => {
          new Notification(`${machine?.name || b.machineId} a terminat`, {
            body: `Poți să-ți iei hainele din ${where}.`,
            tag: `booking-${b.id}`,
          });
        }, b.end - now);
      });

    return () => timers.forEach(clearTimeout);
  }, [bookings, machinesById]);
}
