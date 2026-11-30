/**
 * @fileoverview Numele („cheile”) sub care stau datele în cache-ul live (`cache.js`).
 *
 * DE CE AVEM NEVOIE DE CHEI?
 * Cache-ul e ca un dulap cu sertare etichetate. Fiecare listă de date are eticheta ei:
 * programările căminului P20 de azi stau la `programari:P20:20/11/2026`, rezervările mele la `me:P20`.
 * Când vine o schimbare pe WebSocket, `socket.js` știe exact ce sertar să actualizeze.
 *
 * DE CE STAU TOATE ÎNTR-UN FIȘIER?
 * Aceeași cheie e scrisă de un serviciu (`bookingsApi.js`) și citită de altul (`socket.js`).
 * Dacă le-am scrie de mână în ambele locuri, o greșeală de tipar ar face actualizările live să nu mai
 * ajungă, fără nicio eroare. Așa, ambele folosesc aceleași funcții.
 */

export const cacheKeys = {
  /** Detaliile unui cămin (program, nr. mașini, limite). */
  camin: (camin) => `camin:${camin}`,
  /** Programările active ale căminului, de la o dată încolo (format `dd/MM/yyyy`). */
  upcoming: (camin, apiDate) => `programari:${camin}:${apiDate}`,
  /** Începutul comun al tuturor cheilor `upcoming` ale unui cămin. */
  upcomingPrefix: (camin) => `programari:${camin}:`,
  /** Rezervările utilizatorului logat în acel cămin. */
  myBookings: (camin) => `me:${camin}`,
  /** Selecțiile („hold”-urile) celorlalți utilizatori din cămin. */
  holds: (camin) => `holds:${camin}`,
  /** Lista de utilizatori din panoul de admin. */
  users: (camin) => `users:${camin}`,
  /** Mentenanțele unei mașini. */
  maintenance: (camin, machine) => `mentenante:${camin}:${machine}`,
  /** Începutul comun al tuturor cheilor `maintenance` ale unui cămin. */
  maintenancePrefix: (camin) => `mentenante:${camin}:`,
  /**
   * Toate mentenanțele căminului (lista din panoul de admin).
   * Are alt început decât `maintenancePrefix`, ca o reîncărcare „pe mașini” să nu o atingă din greșeală.
   */
  maintenanceAll: (camin) => `mentenante-toate:${camin}`,
};

/**
 * Întoarce o funcție care spune dacă o cheie ține de programările unui cămin
 * (lista generală sau „ale mele”). Folosită ca să reîncărcăm tot ce ține de programări după o modificare.
 *
 * @param {string} camin Numele căminului.
 * @returns {(key: string) => boolean}
 */
export const isBookingsKey = (camin) => (key) =>
  key.startsWith(cacheKeys.upcomingPrefix(camin)) || key === cacheKeys.myBookings(camin);
