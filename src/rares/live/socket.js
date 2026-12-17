/**
 * @fileoverview Conexiunea live (WebSocket + STOMP) cu serverul.
 *
 * Providerii (`CaminProvider`, `BookingsProvider`, `MaintenancesProvider`) și unele pagini se abonează cu
 * `onLive(topic, fn)`. Când serverul trimite ceva pe `/topic/camin/{camin}/{topic}`, `fn` primește mesajul.
 *
 * MESAJUL `null` = „REÎNCARCĂ TOT”
 * Cât timp conexiunea e căzută (wifi pierdut, server repornit), mesajele trimise de server se pierd.
 * La RE-conectare trimitem deci `null` fiecărui ascultător, care își cere datele din nou de la server.
 *
 * DE CE NU ȘI LA PRIMA CONECTARE?
 * La pornire, providerii își cer deja singuri datele, când se montează. Dacă am trimite `null` și la prima
 * conectare, aceleași date s-ar cere a doua oară (de ex. `/programari/P4` și `/camin/P4` de câte 2 ori).
 * Așa că `null` pleacă doar de la a doua conectare încolo a aceluiași client.
 *
 * RECONECTAREA
 * - Pauza dintre încercări se dublează: 1 s, 2 s, 4 s, 8 s ... până la 30 s („exponential backoff”).
 *   Dacă serverul e picat, nu-l bombardăm cu mii de cereri de la toți studenții deodată.
 * - Când conexiunea revine, pauza pornește iar de la 1 s.
 * - Dacă browserul anunță că a revenit internetul (`online`) sau userul se întoarce în tab după ce l-a
 *   lăsat în fundal (`visibilitychange`), încercăm IMEDIAT, fără să așteptăm pauza.
 * - Userul poate apăsa „Reîncearcă acum” în bara de jos (`retryLiveNow`).
 * - O conectare care nu răspunde în 8 s e abandonată și reîncercată (`connectionTimeout`).
 * Starea (conectat / reconectare / fără internet) ajunge în `live/connectionStatus.js`, de unde o citește
 * bara `ConnectionStatus`.
 */
import { Client, ReconnectionTimeMode } from '@stomp/stompjs';
import { WS_URL } from '@rares/config/env';
import { refreshSession } from '@rares/utils/Axios_config';
import { getConnectionState, setConnectionState } from './connectionStatus';

/** Prima pauză și pauza maximă între reîncercări, în milisecunde. */
const BASE_DELAY = 1000;
const MAX_DELAY = 30000;

const listeners = {};

/**
 * Abonează o funcție la un topic live.
 *
 * @param {string} topic `programari`, `config`, `mentenante`, `holds` sau `admin`.
 * @param {(payload: any) => void} fn Primește mesajul serverului, sau `null` după o reconectare.
 * @returns {() => void} Dezabonarea (de întors din `useEffect`).
 */
export const onLive = (topic, fn) => {
  if (!listeners[topic]) listeners[topic] = new Set();
  listeners[topic].add(fn);
  return () => listeners[topic].delete(fn);
};

const emit = (topic, payload) => listeners[topic]?.forEach((fn) => fn(payload));

/**
 * @param {{ body: string }} message
 * @returns {any | null} Mesajul ca obiect, sau `null` dacă nu e JSON valid.
 */
const readJson = (message) => {
  try {
    return JSON.parse(message.body);
  } catch {
    return null;
  }
};

/** @type {Client | null} */
let client = null;
/** Pauza până la următoarea încercare (o urmărim noi, la fel cum o calculează biblioteca STOMP). */
let delay = BASE_DELAY;
/** Funcția care scoate ascultătorii de `online` / `visibilitychange` ai conexiunii curente. */
let removeBrowserListeners = null;

/**
 * Încearcă reconectarea acum, fără să aștepte pauza. Nu face nimic dacă suntem deja conectați.
 */
export async function retryLiveNow() {
  const current = client;
  if (!current || getConnectionState().status === 'connected') return;
  delay = BASE_DELAY;
  setConnectionState({ nextRetryAt: null });
  // `deactivate` oprește încercarea programată; `activate` pornește una nouă imediat.
  await current.deactivate();
  if (client === current) current.activate();
}

/**
 * Deschide conexiunea live pentru userul și căminul date. Închide întâi conexiunea veche, dacă există.
 *
 * @param {object} options
 * @param {string | null} options.camin Căminul activ.
 * @param {boolean} options.isAdmin Primește și topicul `admin`.
 * @param {boolean} options.approved Doar userii aprobați primesc datele căminului.
 * @param {(me: object) => void} options.onMe Userul actualizat de server (rol, aprobare...).
 * @param {() => void} options.onDeleted Contul a fost șters.
 * @param {(camin: string) => void} options.onCaminDeleted Căminul userului a fost șters de super admin.
 *   Serverul trimite atunci pe `/user/queue/me` mesajul `{ caminDeleted: true, camin: "P4" }`.
 */
export function connectLive({ camin, isAdmin, approved, onMe, onDeleted, onCaminDeleted, onUnapproveAll }) {
  disconnectLive();

  const topics = ['programari', 'config', 'mentenante', 'holds'];
  if (isAdmin) topics.push('admin');
  let connectedBefore = false;
  /** Prima conectare folosește cookie-ul primit la login; doar reconectările cer întâi o sesiune nouă. */
  let isFirstConnect = true;
  delay = BASE_DELAY;
  setConnectionState({ status: 'connecting', attempt: 0, nextRetryAt: null });

  const current = new Client({
    brokerURL: WS_URL,
    reconnectDelay: BASE_DELAY,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: MAX_DELAY,
    connectionTimeout: 8000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    // Înainte de fiecare reconectare reînnoim sesiunea: cookie-ul de acces ține doar 15 minute, iar după o
    // pauză mai lungă serverul ar refuza conexiunea live cu cookie-ul vechi. Dacă refresh-ul eșuează,
    // încercăm totuși; cererile HTTP vor observa sesiunea expirată și vor duce userul la login.
    beforeConnect: async () => {
      if (isFirstConnect) {
        isFirstConnect = false;
        return;
      }
      await refreshSession().catch(() => {});
    },

    onConnect: () => {
      const isReconnect = connectedBefore;
      connectedBefore = true;
      delay = BASE_DELAY;
      setConnectionState({ status: 'connected', attempt: 0, nextRetryAt: null });

      current.subscribe('/user/queue/me', (message) => {
        const me = readJson(message);
        if (!me) return;
        if (me.deleted) onDeleted();
        else if (me.caminDeleted) onCaminDeleted(me.camin);
        else onMe(me);
      });

      if (!approved || !camin) return;

      current.subscribe(`/topic/camin/${camin}/users`, (message) => {
        const payload = readJson(message);
        if (payload?.action === 'UNAPPROVE_ALL') onUnapproveAll?.();
      });

      topics.forEach((topic) => {
        current.subscribe(`/topic/camin/${camin}/${topic}`, (message) => {
          const payload = readJson(message);
          if (payload) emit(topic, payload);
        });
        if (isReconnect) emit(topic, null);
      });
    },

    onWebSocketClose: () => {
      // Închiderea cerută de noi (logout, alt cămin) nu e o „pierdere” de conexiune.
      if (client !== current || !current.active) return;
      const { attempt } = getConnectionState();
      setConnectionState({
        status: navigator.onLine ? 'reconnecting' : 'offline',
        attempt: attempt + 1,
        nextRetryAt: Date.now() + delay,
      });
      delay = Math.min(delay * 2, MAX_DELAY);
    },

    onStompError: (frame) => {
      if (import.meta.env.DEV) console.warn('WebSocket', frame.headers.message);
    },
  });

  const onOnline = () => retryLiveNow();
  const onOffline = () => setConnectionState({ status: 'offline', nextRetryAt: null });
  const onVisible = () => {
    if (document.visibilityState === 'visible') retryLiveNow();
  };
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisible);
  removeBrowserListeners = () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisible);
  };

  client = current;
  current.activate();
}

/**
 * Închide conexiunea live (la logout sau înainte de una nouă).
 */
export function disconnectLive() {
  removeBrowserListeners?.();
  removeBrowserListeners = null;
  const old = client;
  client = null;
  old?.deactivate();
  setConnectionState({ status: 'idle', attempt: 0, nextRetryAt: null });
}
