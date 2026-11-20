/**
 * @fileoverview Serviciul pentru „Rezervat de …” (holds).
 *
 * IDEEA
 * Când selectezi sloturi în orar (înainte să confirmi), ceilalți studenți de pe aceeași mașină și zi
 * văd acele sloturi ca „Rezervat de <numele tău>”. Așa doi studenți nu aleg același interval în același
 * timp și nu află doar la confirmare că altcineva a fost mai rapid.
 *
 * CUM FUNCȚIONEAZĂ
 * - La fiecare schimbare a selecției, pagina trimite `PUT /programari/hold` cu intervalele selectate.
 * - Serverul păstrează hold-ul 1 minut și îl anunță celorlalți pe WebSocket (topic `holds`).
 * - Pagina retrimite hold-ul la fiecare 20 de secunde cât timp ai selecția, ca să nu expire.
 * - Lista goală înseamnă „am renunțat”. La plecarea de pe pagină trimitem lista goală.
 * - Dacă tab-ul se închide brusc, serverul șterge oricum hold-ul după 1 minut.
 * - După 5 minute de ținut selecția, serverul refuză (`false`) și pagina golește selecția.
 */
import { isSameDay, startOfDay } from 'date-fns';
import { http } from './client';
import { features } from '@/config/features';
import { subscribe } from '@/live/cache';
import { cacheKeys } from '@/live/keys';
import { getActiveCamin, getCurrentUserId, requireActiveCamin } from '@/context/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@/utils/apiFormat';

/**
 * Abonament „gol”, folosit când funcționalitatea e oprită: întoarce imediat o listă goală.
 *
 * @param {(list: []) => void} onData
 * @returns {() => void}
 */
const emptySubscription = (onData) => {
  queueMicrotask(() => onData([]));
  return () => {};
};

/**
 * Corpul cererii `PUT /programari/hold`.
 *
 * @param {string} caminName
 * @param {string} machineId
 * @param {Date} day
 * @param {Array<{ start: Date, end: Date }>} ranges
 */
const holdBody = (caminName, machineId, day, ranges) => ({
  caminName,
  machine: String(machineId),
  data: toApiDate(day),
  intervale: (ranges ?? []).map(toApiRange),
});

/**
 * Din toate hold-urile căminului, păstrează doar ce trebuie desenat pe orarul curent:
 * ale altor useri (nu ale mele), pe această mașină, în această zi.
 *
 * @param {object[]} holds Lista de la server (`HoldResponse`).
 * @param {string} machineId
 * @param {Date} day
 * @returns {Array<{ userId: string, name: string, start: Date, end: Date }>}
 */
const toHeldRanges = (holds, machineId, day) => {
  const uid = String(getCurrentUserId());
  return holds
    .filter((h) => String(h.userId) !== uid && String(h.machine) === String(machineId))
    .filter((h) => isSameDay(parseApiDate(h.data), day))
    .flatMap((h) => (h.intervale ?? []).map((iv) => ({
      userId: String(h.userId),
      name: String(h.numeComplet ?? ''),
      start: atMinutes(day, timeToMinutes(iv.startTime)),
      end: atMinutes(day, timeToMinutes(iv.endTime)),
    })));
};

export const holdsApi = {
  /**
   * Abonare la sloturile ținute de alții pe o mașină, într-o zi.
   *
   * @param {string} machineId
   * @param {Date} day
   * @param {(ranges: ReturnType<typeof toHeldRanges>) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribeMachine(machineId, day, onData, onError) {
    if (!features.holds) return emptySubscription(onData);
    const camin = requireActiveCamin();
    const dayStart = startOfDay(day);
    return subscribe(
      cacheKeys.holds(camin),
      async () => {
        const list = await http.get(`/programari/${encodeURIComponent(camin)}/hold`);
        return Array.isArray(list) ? list : [];
      },
      (list) => onData(toHeldRanges(list, machineId, dayStart)),
      onError
    );
  },

  /**
   * Trimite selecția curentă (lista goală = renunț).
   *
   * @param {string} machineId
   * @param {Date} day
   * @param {Array<{ start: Date, end: Date }>} ranges
   * @returns {Promise<boolean | null>} `true` = păstrat; `false` = serverul a refuzat (a trecut limita
   *   de 5 minute); `null` = funcționalitatea e oprită.
   */
  async set(machineId, day, ranges) {
    if (!features.holds) return null;
    return http.put('/programari/hold', holdBody(requireActiveCamin(), machineId, day, ranges));
  },

  /**
   * Eliberează hold-ul când pagina se închide. Folosește `keepalive`, singurul fel în care browserul
   * lasă o cerere să se termine după ce pagina a dispărut.
   *
   * @param {string} machineId
   * @param {Date} day
   */
  releaseOnUnload(machineId, day) {
    const caminName = getActiveCamin();
    if (!features.holds || !caminName) return;
    http.put('/programari/hold', holdBody(caminName, machineId, day, []), { keepalive: true }).catch(() => {});
  },
};
