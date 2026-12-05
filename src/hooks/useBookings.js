import { createContext, useContext } from "react";

export const BookingsContext = createContext({ bookings: [], reload: () => Promise.resolve() });

export function useBookings() {
  return useContext(BookingsContext);
}
