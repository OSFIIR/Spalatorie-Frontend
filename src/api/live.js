/**
 * @fileoverview Conexiunea live a panoului de super admin (STOMP peste WebSocket).
 *
 * Panoul ascultă topicurile `/topic/superadmin/camine`, `/topic/superadmin/popups` și
 * `/topic/superadmin/online` (câți utilizatori sunt conectați acum).
 * La schimbările de pop-up primim doar acțiunea și ID-ul, apoi pagina cere lista actualizată prin HTTP.
 *
 * Backendul lasă doar super adminii să se aboneze la acest topic. Conexiunea folosește același cookie de
 * sesiune ca cererile HTTP, trimis automat de browser.
 *
 * RECONECTARE
 * - Dacă o conexiune care mergea cade (net picat, server repornit), ne reconectăm după 3 secunde și chemăm
 *   `onReconnect`, ca pagina să-și reîncarce lista o dată (am putut rata mesaje între timp).
 * - Dacă serverul închide conexiunea imediat (ex. abonarea e refuzată), mărim pauza dintre încercări
 *   (3 s, 6 s, 12 s ... până la 60 s), ca să nu-l bombardăm cu cereri, și nu reîncărcăm lista degeaba.
 */
import { Client, ReconnectionTimeMode } from '@stomp/stompjs';
import { WS_URL } from '@/config/env';
import { reportFailure } from '@/api/failures';

/** Topicul cu schimbările căminelor, doar pentru super admini. */
const CAMINE_TOPIC = '/topic/superadmin/camine';
/** Topicul cu schimbările pop-up-urilor, doar pentru super admini. */
const POPUPS_TOPIC = '/topic/superadmin/popups';
/** Topicul cu numărul de utilizatori conectați acum, doar pentru super admini. */
const ONLINE_TOPIC = '/topic/superadmin/online';

/** Pauza inițială și maximă între reconectări, în milisecunde. */
const BASE_DELAY = 3000;
const MAX_DELAY = 60000;

/**
 * Deschide conexiunea și ascultă topicurile necesare paginii.
 *
 * @param {Array<{ destination: string, onMessage: (payload: object) => void }>} subscriptions
 * @param {() => void} [onReconnect] Chemată la reconectarea după o conexiune care a mers.
 * @returns {() => void} Funcția care închide conexiunea (de pus în cleanup-ul unui `useEffect`).
 */
function connectLive(subscriptions, onReconnect) {
  let connectionWasEstablished = false;
  let lostConnection = false;
  let disconnectingAfterError = false;

  const client = new Client({
    brokerURL: WS_URL,
    reconnectDelay: BASE_DELAY,
    maxReconnectDelay: MAX_DELAY,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      connectionWasEstablished = true;
      disconnectingAfterError = false;
      subscriptions.forEach(({ destination, onMessage }) => {
        client.subscribe(destination, (message) => {
          try {
            onMessage(JSON.parse(message.body));
          } catch (error) {
            console.error('[live:message]', error);
            reportFailure({
              method: 'LIVE',
              path: destination,
              status: 0,
              message: 'Mesaj live care nu a putut fi citit.',
            });
          }
        });
      });
      if (lostConnection) onReconnect?.();
      lostConnection = false;
    },
    onWebSocketClose: () => {
      if (connectionWasEstablished) lostConnection = true;
      connectionWasEstablished = false;
      disconnectingAfterError = false;
    },
    onWebSocketError: () => {
      reportFailure({
        method: 'LIVE',
        path: subscriptions.map(({ destination }) => destination).join(', '),
        status: 0,
        message: 'Conexiunea WebSocket a eșuat; se încearcă reconectarea.',
      });
      if (!disconnectingAfterError) {
        disconnectingAfterError = true;
        client.forceDisconnect();
      }
    },
    // Serverul a refuzat ceva pe conexiunea live, de obicei abonarea la un topic (lipsă sau interzis).
    onStompError: (frame) => {
      const message = frame.headers?.message ?? 'STOMP error';
      console.error('[live:stomp]', message);
      reportFailure({
        method: 'LIVE',
        path: subscriptions.map(({ destination }) => destination).join(', '),
        status: 0,
        message: `Conexiunea live a fost refuzată: ${message}`,
      });
    },
  });

  client.activate();
  return () => client.deactivate();
}

/**
 * Deschide conexiunea pentru schimbările căminelor.
 *
 * @param {object} handlers
 * @param {(camin: object) => void} handlers.onCamin Chemată cu căminul creat sau modificat.
 * @param {(caminName: string) => void} [handlers.onCaminDeleted] Chemată cu numele căminului șters.
 *   Serverul trimite atunci `{ action: "DELETE", caminName: "P4" }`.
 * @param {() => void} [handlers.onReconnect] Chemată la reconectarea după o conexiune care a mers.
 * @returns {() => void}
 */
export function connectCamineLive({ onCamin, onCaminDeleted, onReconnect }) {
  return connectLive(
    [
      {
        destination: CAMINE_TOPIC,
        onMessage: (payload) => {
          if (payload?.action === 'UPSERT' && payload.camin?.caminName) onCamin(payload.camin);
          if (payload?.action === 'DELETE' && payload.caminName) onCaminDeleted?.(payload.caminName);
        },
      },
    ],
    onReconnect,
  );
}

/**
 * Deschide conexiunea pentru schimbările pop-up-urilor.
 *
 * @param {object} handlers
 * @param {() => void} handlers.onPopupChange Chemată când un pop-up este creat, modificat sau șters.
 * @param {() => void} [handlers.onReconnect] Chemată la reconectarea după o conexiune care a mers.
 * @returns {() => void}
 */
export function connectPopupLive({ onPopupChange, onReconnect }) {
  return connectLive(
    [
      {
        destination: POPUPS_TOPIC,
        onMessage: (payload) => {
          if (payload?.action === 'UPSERT' || payload?.action === 'DELETE') onPopupChange();
        },
      },
    ],
    onReconnect,
  );
}

/**
 * Deschide conexiunea pentru numărul de utilizatori conectați acum în aplicație.
 *
 * Backendul trimite pe topic, la câteva secunde și doar când se schimbă ceva, un mesaj de forma
 * `{ total: 12, camine: { "C1": 5, "C2": 7 } }`: câți utilizatori au aplicația deschisă în total
 * și câți în fiecare cămin.
 *
 * @param {object} handlers
 * @param {(online: { total: number, camine: Record<string, number> }) => void} handlers.onOnline
 * @param {() => void} [handlers.onReconnect] Chemată la reconectarea după o conexiune care a mers.
 * @returns {() => void}
 */
export function connectOnlineLive({ onOnline, onReconnect }) {
  return connectLive(
    [
      {
        destination: ONLINE_TOPIC,
        onMessage: (payload) => {
          if (typeof payload?.total === 'number') onOnline({ total: payload.total, camine: payload.camine ?? {} });
        },
      },
    ],
    onReconnect,
  );
}
