const STALE_MS = 30 * 1000;

const entries = new Map();

const notifyData = (entry) => {
  entry.listeners.forEach((l) => l.onData?.(entry.data));
};

const load = (entry) => {
  if (entry.inflight) return entry.inflight;
  const generation = entry.generation;
  const promise = entry
    .fetcher()
    .then((data) => {
      if (entries.get(entry.key) !== entry || generation !== entry.generation) return;
      const pending = entry.pending ?? [];
      entry.pending = [];
      entry.data = pending.reduce((acc, fn) => fn(acc), data);
      entry.loaded = true;
      entry.fetchedAt = Date.now();
      notifyData(entry);
    })
    .catch((error) => {
      if (entries.get(entry.key) !== entry) return;
      entry.listeners.forEach((l) => l.onError?.(error));
    })
    .finally(() => {
      if (entry.inflight === promise) entry.inflight = null;
    });
  entry.inflight = promise;
  return promise;
};

export function subscribe(key, fetcher, onData, onError) {
  let entry = entries.get(key);
  if (!entry) {
    entry = {
      key,
      fetcher,
      listeners: new Set(),
      data: undefined,
      loaded: false,
      fetchedAt: 0,
      inflight: null,
      generation: 0,
    };
    entries.set(key, entry);
  }

  const listener = { onData, onError };
  entry.listeners.add(listener);

  if (entry.loaded) {
    const snapshot = entry.data;
    queueMicrotask(() => {
      if (entry.listeners.has(listener)) onData?.(snapshot);
    });
  }
  if (!entry.loaded || Date.now() - entry.fetchedAt > STALE_MS) load(entry);

  return () => {
    entry.listeners.delete(listener);
  };
}

export function invalidate(predicate) {
  const tasks = [];
  [...entries.values()].forEach((entry) => {
    if (!predicate(entry.key)) return;
    entry.generation += 1;
    entry.inflight = null;
    if (entry.listeners.size > 0) tasks.push(load(entry));
    else entries.delete(entry.key);
  });
  return Promise.all(tasks);
}

export function patch(predicate, updater) {
  entries.forEach((entry) => {
    if (!predicate(entry.key)) return;
    if (entry.inflight) {
      entry.pending = [...(entry.pending ?? []), updater];
      return;
    }
    if (!entry.loaded) return;
    entry.data = updater(entry.data);
    entry.fetchedAt = Date.now();
    notifyData(entry);
  });
}

export function clearAll() {
  entries.clear();
}
