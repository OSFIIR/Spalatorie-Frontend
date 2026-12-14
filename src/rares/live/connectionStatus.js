/**
 * @fileoverview Starea conexiunii live, citită de bara „Reconectare...” (`components/layout/ConnectionStatus`).
 *
 * DE CE UN MIC „STORE” ȘI NU UN CONTEXT?
 * Starea se schimbă din `socket.js`, care nu e o componentă React (nu poate folosi `useState`). Ținem deci
 * starea într-o variabilă obișnuită și anunțăm abonații când se schimbă. React citește un astfel de store
 * cu `useSyncExternalStore`: îi dăm o funcție de abonare și una care întoarce valoarea curentă, iar React
 * redesenează componenta exact când valoarea se schimbă.
 *
 * STĂRILE
 * - `idle`: nu suntem logați, nu există conexiune (bara nu apare);
 * - `connecting`: prima conectare, abia am pornit (bara nu apare, ca să nu clipească la fiecare deschidere);
 * - `connected`: totul merge;
 * - `reconnecting`: am pierdut conexiunea și încercăm din nou (`attempt` = a câta încercare,
 *   `nextRetryAt` = când pleacă următoarea, ca timestamp în ms);
 * - `offline`: browserul zice că nu ai internet deloc; reîncercăm singuri când revine.
 */
import { useSyncExternalStore } from 'react';

/**
 * @typedef {object} ConnectionState
 * @property {'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline'} status
 * @property {number} attempt Câte încercări eșuate la rând (0 când e conectat).
 * @property {number | null} nextRetryAt Momentul următoarei încercări (`Date.now()`), dacă e programată.
 */

/** @type {ConnectionState} */
let state = { status: 'idle', attempt: 0, nextRetryAt: null };
const subscribers = new Set();

/**
 * Schimbă starea și anunță componentele. Creăm un obiect NOU, ca React să observe schimbarea.
 *
 * @param {Partial<ConnectionState>} patch
 */
export const setConnectionState = (patch) => {
  state = { ...state, ...patch };
  subscribers.forEach((fn) => fn());
};

/** @returns {ConnectionState} */
export const getConnectionState = () => state;

/**
 * @param {() => void} fn
 * @returns {() => void} Dezabonarea.
 */
const subscribe = (fn) => {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
};

/**
 * Hook: starea curentă a conexiunii live; componenta se redesenează la fiecare schimbare.
 *
 * @returns {ConnectionState}
 */
export const useConnectionState = () => useSyncExternalStore(subscribe, getConnectionState);
