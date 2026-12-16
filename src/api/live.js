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
 * - Dacă o conexiune care mergea cade (net picat, server repornit), ne reconectăm automat după 3 secunde și
 *   emitem un eveniment global, ca paginile deschise să-și reîncarce datele pe care le-ar fi putut rata.
 * - Dacă serverul închide conexiunea imediat (ex. abonarea e refuzată), mărim pauza dintre încercări
 *   (3 s, 6 s, 12 s ... până la 60 s), ca să nu-l bombardăm cu cereri, și nu reîncărcăm lista degeaba.
 *
 * SESIUNE EXPIRATĂ
 * Cookie-ul de acces e valabil doar 15 minute. Dacă panoul stă deschis mai mult, serverul închide conexiunea
 * live („Session closed”), iar o reconectare cu același cookie ar fi refuzată din nou. De aceea, înainte de
 * fiecare reconectare cerem cookie-uri noi (`refreshSession`), exact ca cererile HTTP. Prima respingere nu o
 * mai afișăm ca eroare: o arătăm doar dacă se repetă și după reînnoirea sesiunii.
 */
import { Client, ReconnectionTimeMode } from '@stomp/stompjs';
import { WS_URL } from '@/config/env';
import { reportFailure } from '@/api/failures';
import { refreshSession } from '@/api/client';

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
 * Deschide conexiunea globală și ascultă topicurile necesare panoului.
 *
 * @param {Array<{ destination: string, onMessage: (payload: object) => void }>} subscriptions
 * @returns {() => void} Funcția care închide conexiunea.
 */
function connectLive(subscriptions) {
  let connectionWasEstablished = false;
  let lostConnection = false;
  let disconnectingAfterError = false;
  /** Prima conectare folosește cookie-ul primit la login; doar reconectările cer întâi o sesiune nouă. */
  let isFirstConnect = true;
  /** O respingere a serverului de la ultima conectare reușită a fost deja „iertată” (vezi SESIUNE EXPIRATĂ). */
  let rejectionForgiven = false;

  const client = new Client({
    brokerURL: WS_URL,
    reconnectDelay: BASE_DELAY,
    maxReconnectDelay: MAX_DELAY,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    // Rulează înainte de fiecare încercare de conectare. La reconectări reînnoim sesiunea; dacă nu merge,
    // încercăm totuși: eroarea reală (dacă mai e una) apare atunci în `onStompError`.
    beforeConnect: async () => {
      if (isFirstConnect) {
        isFirstConnect = false;
        return;
      }
      await refreshSession().catch(() => {});
    },
    onConnect: () => {
      connectionWasEstablished = true;
      disconnectingAfterError = false;
      rejectionForgiven = false;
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
      if (lostConnection) window.dispatchEvent(new Event(LIVE_EVENTS.RECONNECTED));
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
      // Prima respingere vine de obicei din sesiunea expirată: reconectarea o reînnoiește, deci nu o afișăm.
      if (!rejectionForgiven) {
        rejectionForgiven = true;
        return;
      }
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

export const LIVE_EVENTS = {
  CAMINE: 'superadmin:live-camine',
  POPUPS: 'superadmin:live-popups',
  ONLINE: 'superadmin:live-online',
  RECONNECTED: 'superadmin:live-reconnected',
};

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

/**
 * Conectează super adminul la toate topicurile live imediat după autentificare.
 * Utilizatorii cu acces acordat ascultă doar schimbările pop-up-urilor, ca înainte.
 *
 * @param {boolean} full Are utilizatorul acces de super admin complet?
 * @returns {() => void}
 */
export function connectSuperAdminLive(full) {
  const subscriptions = [
    {
      destination: POPUPS_TOPIC,
      onMessage: (payload) => {
        if (payload?.action === 'UPSERT' || payload?.action === 'DELETE') emit(LIVE_EVENTS.POPUPS);
      },
    },
  ];

  if (full) {
    subscriptions.push(
      {
        destination: CAMINE_TOPIC,
        onMessage: (payload) => {
          if (payload?.action === 'UPSERT' && payload.camin?.caminName) {
            emit(LIVE_EVENTS.CAMINE, { action: 'UPSERT', camin: payload.camin });
          }
          if (payload?.action === 'DELETE' && payload.caminName) {
            emit(LIVE_EVENTS.CAMINE, { action: 'DELETE', caminName: payload.caminName });
          }
        },
      },
      {
        destination: ONLINE_TOPIC,
        onMessage: (payload) => {
          if (typeof payload?.total === 'number') {
            emit(LIVE_EVENTS.ONLINE, { total: payload.total, camine: payload.camine ?? {} });
          }
        },
      },
    );
  }

  return connectLive(subscriptions);
}
