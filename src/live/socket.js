import { Client } from "@stomp/stompjs";
import { WS_URL } from "@/config/env";

const listeners = {};

export const onLive = (topic, fn) => {
  if (!listeners[topic]) listeners[topic] = new Set();
  listeners[topic].add(fn);
  return () => listeners[topic].delete(fn);
};

const emit = (topic, payload) => listeners[topic]?.forEach((fn) => fn(payload));

const readJson = (message) => {
  try {
    return JSON.parse(message.body);
  } catch {
    console.error("WebSocket: mesaj stricat", message.body);
    return null;
  }
};

let client = null;

export function connectLive({ camin, isAdmin, approved, onMe, onDeleted }) {
  disconnectLive();

  const topics = ["programari", "config", "mentenante", "holds"];
  if (isAdmin) topics.push("admin");
  let reconnect = false;

  const current = new Client({
    brokerURL: WS_URL,
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    onConnect: () => {
      current.subscribe("/user/queue/me", (message) => {
        const me = readJson(message);
        if (!me) return;
        if (me.deleted) onDeleted();
        else onMe(me);
      });

      if (!approved || !camin) return;

      topics.forEach((topic) => {
        current.subscribe(`/topic/camin/${camin}/${topic}`, (message) => {
          const payload = readJson(message);
          if (payload) emit(topic, payload);
        });
        if (reconnect) emit(topic, null);
      });
      reconnect = true;
    },

    onStompError: (frame) => console.error("WebSocket", frame.headers.message),
  });

  client = current;
  current.activate();
}

export function disconnectLive() {
  client?.deactivate();
  client = null;
}
