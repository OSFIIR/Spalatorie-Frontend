import { Client } from '@stomp/stompjs';
import { WS_URL } from '@/core/config';
import { features } from '@/core/features';
import { invalidate, patch } from './cache';
import { cacheKeys } from './keys';
import { logError } from '@/core/logger';

const sameId = (a, b) => String(a) === String(b);

const sortKey = (p) => {
  const [d, m, y] = String(p.data ?? '').split('/');
  return `${y}${m}${d}${p.program?.startTime ?? ''}${p.machine ?? ''}`;
};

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

const upsertById = (list, item) => [...(list ?? []).filter((x) => !sameId(x.id, item.id)), item];
const removeById = (list, item) => (list ?? []).filter((x) => !sameId(x.id, item.id));

const jsonHandler = (fn) => (message) => {
  try {
    fn(JSON.parse(message.body));
  } catch (error) {
    logError('live:message', error);
  }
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
    },

    [topic('config')]: (next) => {
      let moreDays = false;
      patch((key) => key === cacheKeys.camin(camin), (previous) => {
        moreDays = Number(next?.nrMaxZile) > Number(previous?.nrMaxZile ?? 0);
        return next;
      });
      if (moreDays) invalidate((key) => key.startsWith(cacheKeys.upcomingPrefix(camin)));
    },

    [topic('mentenante')]: ({ action, mentenanta }) => {
      (mentenanta?.machines ?? []).forEach((machine) => {
        patch((key) => key === cacheKeys.maintenance(camin, machine), (list) =>
          action === 'DELETE' ? removeById(list, mentenanta) : upsertById(list, mentenanta)
        );
      });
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

let client = null;

export function connectLive({ camin, userId, isAdmin, approved, onMe }) {
  disconnectLive();

  const handlers = {
    '/user/queue/me': (user) => onMe?.(user),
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

export function disconnectLive() {
  const previous = client;
  client = null;
  previous?.deactivate();
}
