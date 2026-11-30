/**
 * @fileoverview Comutatoare de funcționalități („feature flags”).
 *
 * DE CE EXISTĂ?
 * Uneori frontendul e gata înaintea backendului (sau invers). În loc să ștergem codul,
 * îl lăsăm în aplicație și îl pornim/oprim de aici. De exemplu, `holds: false` ascunde
 * complet „Rezervat de …” fără să atingem paginile.
 *
 * CUM SE FOLOSEȘTE?
 * `import { features } from '@/config/features';` și apoi `if (features.holds) { ... }`.
 * `Object.freeze` împiedică modificarea obiectului în timpul rulării.
 */

export const features = Object.freeze({
  /** Studentul își poate anula propria rezervare. */
  cancelBooking: true,
  /** Eliberarea mai devreme a unei rezervări (încă neimplementată în backend). */
  releaseBooking: false,
  /** Adminul poate anula rezervarea altcuiva, cu motiv. */
  adminCancelBooking: true,
  /** Formularul de creare a unei mentenanțe în panoul de admin. */
  maintenance: true,
  /**
   * Lista mentenanțelor în panoul de admin, cu buton de ștergere.
   * Backendul are `GET /mentenante/{cămin}` (lista) și `DELETE /mentenante/{id}` (ștergerea).
   */
  maintenanceList: true,
  /** „Rezervat de …”: ceilalți văd live ce sloturi selectezi. */
  holds: true,
  /** Pop-up-ul configurat din super admin, arătat după rezervare. */
  popups: true,
  /** Activarea/dezactivarea unei mașini individuale (neimplementat). */
  machineToggle: false,
  /** Comutatorul „blochează sloturile trecute” din admin (neimplementat). */
  blockPastSlotsToggle: false,
  /** Lista de utilizatori din panoul de admin. */
  userList: true,
});

/** Numărul maxim de mașini sau uscătoare pe care le acceptă backendul (M1..M19, U1..U19). */
export const MAX_MACHINES = 19;
