import { Client } from "@stomp/stompjs";
import { WS_URL } from "@/config/env";

const listeners = {
  programari: new Set(),
  config: new Set(),
  mentenante: new Set(),
  holds: new Set(),
  admin: new Set(),
};

export const onLive = (topic, fn) => {
  listeners[topic].add(fn);
  return () => listeners[topic].delete(fn);
};

const emit = (topic) => listeners[topic].forEach((fn) => fn());

let client = null;

export function connectLive({ camin, isAdmin, approved, onMe, onDeleted }) {
  disconnectLive();

  const topics = ["programari", "config", "mentenante", "holds"];
  if (isAdmin) topics.push("admin");

  const current = new Client({
    brokerURL: WS_URL,
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    onConnect: () => {
      current.subscribe("/user/queue/me", (message) => {
        const me = JSON.parse(message.body);
        if (me.deleted) onDeleted();
        else onMe(me);
      });

      if (!approved || !camin) return;

      topics.forEach((topic) => {
        current.subscribe(`/topic/camin/${camin}/${topic}`, () => emit(topic));
        emit(topic);
      });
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
