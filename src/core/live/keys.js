export const cacheKeys = {
  camin: (camin) => `camin:${camin}`,
  upcoming: (camin, apiDate) => `programari:${camin}:${apiDate}`,
  upcomingPrefix: (camin) => `programari:${camin}:`,
  myBookings: (camin) => `me:${camin}`,
  holds: (camin) => `holds:${camin}`,
  users: (camin) => `users:${camin}`,
  maintenance: (camin, machine) => `mentenante:${camin}:${machine}`,
};

export const isBookingsKey = (camin) => (key) =>
  key.startsWith(cacheKeys.upcomingPrefix(camin)) || key === cacheKeys.myBookings(camin);
