/**
 * @fileoverview Conexiunea „live” cu serverul (WebSocket + STOMP).
 *
 * DE CE AVEM NEVOIE DE LIVE?
 * HTTP funcționează doar „întreb → primesc răspuns”. Dacă alt student rezervă un slot, eu n-aș afla
 * până nu dau refresh. Un WebSocket e o conexiune care rămâne deschisă, iar serverul poate trimite
 * mesaje oricând: „s-a creat programarea X”, „adminul a schimbat programul”.
 *
 * CE E STOMP?
 * Un protocol simplu peste WebSocket, cu „topic-uri” la care te abonezi, ca la canalele unui chat.
 * Serverul publică pe `/topic/camin/P20/programari`; toți cei abonați primesc mesajul.
 * Biblioteca `@stomp/stompjs` se ocupă de conectare, reconectare automată și heartbeat.
 *
 * CE FACE ACEST FIȘIER CU MESAJELE?
 * Nu reîncarcă datele de la zero. Serverul trimite doar ce s-a schimbat (o „deltă”), iar noi aplicăm
 * schimbarea direct în cache cu `patch` (vezi `cache.js`). Toate componentele abonate la acele date
 * se actualizează singure.
 *
 * TOPIC-URI FOLOSITE (pentru căminul curent)
 * - `programari`: rezervări create, anulate, șterse, sau nume/cameră schimbate la un student;
 * - `config`: setările căminului (program, nr. mașini, zile în avans);
 * - `mentenante`: mentenanțe noi sau șterse;
 * - `holds`: ce sloturi selectează ceilalți în acest moment („Rezervat de …”);
 * - `admin` (doar admini): utilizatori noi, aprobați, mutați;
 * - `/user/queue/me`: coada personală; serverul trimite aici userul meu când s-a schimbat
 *   (ex. adminul m-a aprobat), ca bannerul de „neaprobat” să dispară fără refresh.
 */
import { Client } from '@stomp/stompjs';
import { WS_URL } from '@/config/env';
import { features } from '@/config/features';
import { invalidate, patch } from './cache';
import { cacheKeys } from './keys';
import { logError } from '@/utils/logger';

/**
 * Compară două id-uri ca text, pentru că unele vin ca număr, altele ca string.
 *
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
const sameId = (a, b) => String(a) === String(b);

/**
 * Cheie de sortare pentru o programare: data (an, lună, zi), ora de început, apoi mașina.
 *
 * @param {{ data?: string, program?: { startTime?: string }, machine?: string }} p Programarea, în formatul serverului.
 * @returns {string}
 */
const sortKey = (p) => {
  const [d, m, y] = String(p.data ?? '').split('/');
  return `${y}${m}${d}${p.program?.startTime ?? ''}${p.machine ?? ''}`;
};

/**
 * Construiește funcția care aplică o listă de schimbări peste lista de programări din cache.
 *
 * Tipuri de schimbări trimise de server:
 * - `UPSERT`: programarea e nouă sau modificată → o adăugăm / înlocuim;
 * - `DELETE`: programarea a fost ștearsă → o scoatem;
 * - `USER`: un student și-a schimbat numele sau camera → actualizăm toate programările lui.
 *
 * @param {Array<object>} changes Schimbările primite.
 * @param {boolean} activeOnly `true` pentru orar (acolo nu apar rezervările anulate),
 *   `false` pentru „Rezervările mele” (acolo vrem să vadă și ce i s-a anulat).
 * @returns {(list: Array<object> | undefined) => Array<object>} Funcție pentru `patch`.
 */
const applyBookingChanges = (changes, activeOnly) => (list) => {
  const byId = new Map((list ?? []).map((p) => [String(p.id), p]));
  changes.forEach((change) => {
    if (change.action === 'USER') {
      byId.forEach((p, id) => {
        if (sameId(p.userId, change.userId)) {
          byId.set(id, {
            ...p,
            numeComplet: change.numeCompletUser ?? change.numeComplet,
            camera: change.camera,
            numarTelefon: change.numarTelefon ?? p.numarTelefon,
          });
        }
      });
      return;
    }
    const p = change.programare;
    if (!p) return;
    const id = String(p.id);
    if (change.action === 'DELETE' || (activeOnly && p.status !== 'OK')) byId.delete(id);
    else byId.set(id, p);
  });
  return [...byId.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
};

/** Înlocuiește (sau adaugă) un element în listă după `id`. */
const upsertById = (list, item) => [...(list ?? []).filter((x) => !sameId(x.id, item.id)), item];

/** Scoate un element din listă după `id`. */
const removeById = (list, item) => (list ?? []).filter((x) => !sameId(x.id, item.id));

/**
 * Învelește un handler: transformă textul mesajului în obiect JSON și prinde orice eroare,
 * ca un mesaj stricat să nu oprească toată conexiunea.
 *
 * @param {(payload: any) => void} fn
 * @returns {(message: { body: string }) => void}
 */
const jsonHandler = (fn) => (message) => {
  try {
    fn(JSON.parse(message.body));
  } catch (error) {
    logError('live:message', error);
  }
};

/**
 * Creează handler-ele pentru topic-urile unui cămin.
 *
 * @param {{ camin: string, userId: string, isAdmin: boolean }} options
 * @returns {Record<string, (payload: any) => void>} Topic → funcția care tratează mesajul.
 */
const bookingsListeners = new Set();

export const onBookingsChange = (fn) => {
  bookingsListeners.add(fn);
  return () => bookingsListeners.delete(fn);
};

const caminHandlers = ({ camin, userId, isAdmin }) => {
  const topic = (name) => `/topic/camin/${camin}/${name}`;
  const handlers = {
    [topic('programari')]: ({ changes }) => {
      if (!Array.isArray(changes) || changes.length === 0) return;
      patch((key) => key.startsWith(cacheKeys.upcomingPrefix(camin)), applyBookingChanges(changes, true));
      const mine = changes.filter((c) =>
        c.action === 'USER' ? sameId(c.userId, userId) : sameId(c.programare?.userId, userId)
      );
      if (mine.length) patch((key) => key === cacheKeys.myBookings(camin), applyBookingChanges(mine, false));
      bookingsListeners.forEach((fn) => fn());
    },

    [topic('config')]: (next) => {
      let moreDays = false;
      let wasLoaded = false;
      patch((key) => key === cacheKeys.camin(camin), (previous) => {
        wasLoaded = true;
        moreDays = Number(next?.nrMaxZile) > Number(previous?.nrMaxZile ?? 0);
        return next;
      });
      /* Dacă detaliile căminului nu s-au putut încărca (ex. căminul era inactiv), le cerem din nou:
         poate tocmai a fost reactivat. */
      if (!wasLoaded) invalidate((key) => key === cacheKeys.camin(camin));
      if (moreDays) invalidate((key) => key.startsWith(cacheKeys.upcomingPrefix(camin)));
    },

    [topic('mentenante')]: ({ action, mentenanta }) => {
      if (!mentenanta?.id) return;
      const apply = (list) => (action === 'DELETE' ? removeById(list, mentenanta) : upsertById(list, mentenanta));
      (mentenanta.machines ?? []).forEach((machine) => {
        patch((key) => key === cacheKeys.maintenance(camin, machine), apply);
      });
      patch((key) => key === cacheKeys.maintenanceAll(camin), apply);
    },
  };

  if (features.holds) {
    handlers[topic('holds')] = (hold) => {
      if (!hold?.userId) return;
      patch((key) => key === cacheKeys.holds(camin), (list) => {
        const rest = (list ?? []).filter((h) => !sameId(h.userId, hold.userId));
        return (hold.intervale ?? []).length > 0 ? [...rest, hold] : rest;
      });
    };
  }

  if (isAdmin) {
    handlers[topic('admin')] = ({ action, user }) => {
      if (!user) return;
      patch((key) => key === cacheKeys.users(camin), (list) =>
        action === 'REMOVE' ? removeById(list, user) : upsertById(list, user)
      );
    };
  }

  return handlers;
};

/** Clientul STOMP activ. Ținem unul singur pentru toată aplicația. */
let client = null;

/**
 * Deschide conexiunea live (închide întâi una veche, dacă există).
 *
 * Userul neaprobat (`approved: false`) primește doar coada personală `/user/queue/me`, pentru că
 * serverul nu-l lasă să se aboneze la topic-urile căminului. Așa poate afla live când e aprobat.
 *
 * La fiecare conectare (inclusiv după o reconectare) reîncărcăm tot cache-ul: cât timp conexiunea
 * a fost căzută, am putut rata mesaje.
 *
 * @param {object} options
 * @param {string | null} options.camin Căminul activ.
 * @param {string} options.userId Id-ul userului logat.
 * @param {boolean} options.isAdmin Dacă se abonează și la topic-ul de admin.
 * @param {boolean} options.approved Dacă userul e aprobat.
 * @param {(user: object) => void} [options.onMe] Chemată când serverul trimite userul actualizat.
 * @param {() => void} [options.onDeleted] Chemată când serverul anunță că acest cont a fost șters
 *   (mesaj `{ deleted: true }` pe aceeași coadă personală).
 */
export function connectLive({ camin, userId, isAdmin, approved, onMe, onDeleted }) {
  disconnectLive();

  const handlers = {
    '/user/queue/me': (payload) => (payload?.deleted ? onDeleted?.() : onMe?.(payload)),
    ...(approved && camin ? caminHandlers({ camin, userId, isAdmin }) : {}),
  };

  const current = new Client({
    brokerURL: WS_URL,
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      Object.entries(handlers).forEach(([destination, fn]) => current.subscribe(destination, jsonHandler(fn)));
      if (approved) invalidate(() => true);
    },
    onStompError: (frame) => logError('live:stomp', new Error(frame.headers?.message ?? 'STOMP error')),
  });

  client = current;
  current.activate();
}

/** Închide conexiunea live (la logout sau la schimbarea căminului). */
export function disconnectLive() {
  const previous = client;
  client = null;
  previous?.deactivate();
}
