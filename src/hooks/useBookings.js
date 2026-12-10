import { createContext, useContext } from "react";

export const BookingsContext = createContext({ bookings: [], reload: () => Promise.resolve(), loading: false });

export function useBookings() {
  return useContext(BookingsContext);
}
