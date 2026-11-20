/**
 * @fileoverview Cache-ul de date partajat de toată aplicația („live store”).
 *
 * PROBLEMA PE CARE O REZOLVĂ
 * Mai multe componente au nevoie de aceleași date: lista de mașini apare și în meniu, și pe pagina
 * principală, și în orar. Fără cache, fiecare ar face propria cerere la server, de mai multe ori.
 *
 * CUM FUNCȚIONEAZĂ (pe scurt)
 * - Fiecare set de date are o cheie (vezi `keys.js`) și o funcție `fetcher` care îl descarcă.
 * - O componentă chemă `subscribe(cheie, fetcher, onData)`: dacă datele există deja, le primește imediat;
 *   dacă nu, se face o singură cerere, chiar dacă zece componente cer aceeași cheie în același timp.
 * - `patch` modifică datele din cache fără nicio cerere: așa aplicăm schimbările primite pe WebSocket.
 * - `invalidate` aruncă datele vechi și le descarcă din nou (după ce noi am modificat ceva).
 * - Toți abonații unei chei sunt anunțați la fiecare schimbare, deci ecranul se actualizează singur.
 *
 * Acesta e „modelul observator”: componentele se abonează și sunt notificate; nu întreabă ele mereu.
 */

/** După cât timp (ms) considerăm datele „vechi” și le reîncărcăm la următorul abonament. */
const STALE_MS = 30 * 1000;

/**
 * Toate intrările din cache, după cheie.
 *
 * @type {Map<string, {
 *   key: string,
 *   fetcher: () => Promise<any>,
 *   listeners: Set<{ onData?: (data: any) => void, onError?: (error: unknown) => void }>,
 *   data: any,
 *   loaded: boolean,
 *   fetchedAt: number,
 *   inflight: Promise<void> | null,
 *   generation: number,
 *   pending?: Array<(data: any) => any>,
 * }>}
 */
const entries = new Map();

/**
 * Trimite datele curente ale unei intrări tuturor abonaților ei.
 *
 * @param {ReturnType<typeof entries.get>} entry
 */
const notifyData = (entry) => {
  entry.listeners.forEach((l) => l.onData?.(entry.data));
};

/**
 * Descarcă datele unei intrări, o singură dată chiar dacă e chemată de mai multe ori în paralel.
 *
 * `generation` rezolvă o problemă subtilă: dacă între timp cineva a chemat `invalidate`,
 * răspunsul vechi ajuns mai târziu nu mai trebuie să suprascrie datele noi.
 * `pending` păstrează modificările venite pe WebSocket în timp ce cererea era în curs,
 * ca să fie aplicate peste răspuns și să nu se piardă.
 *
 * @param {ReturnType<typeof entries.get>} entry
 * @returns {Promise<void>}
 */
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

/**
 * Abonează o componentă la un set de date.
 *
 * @param {string} key Cheia datelor (din `cacheKeys`).
 * @param {() => Promise<any>} fetcher Funcția care descarcă datele de la server.
 * @param {(data: any) => void} onData Chemată cu datele, acum (dacă există) și la fiecare schimbare.
 * @param {(error: unknown) => void} [onError] Chemată dacă descărcarea eșuează.
 * @returns {() => void} Funcția de dezabonare. Trebuie chemată când componenta dispare,
 *   de obicei ca valoare întoarsă din `useEffect`, altfel componenta ar primi date după ce nu mai există.
 *
 * @example
 * useEffect(() => {
 *   return subscribe(cacheKeys.camin('P20'), () => http.get('/camin/P20'), setCamin);
 * }, []);
 */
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

/**
 * Aruncă datele pentru cheile alese și le descarcă din nou (doar pe cele care au abonați).
 * Se folosește după ce am trimis o modificare la server, ca să vedem varianta reală.
 *
 * @param {(key: string) => boolean} predicate Spune ce chei să fie reîncărcate.
 * @returns {Promise<void[]>} Se termină când toate reîncărcările s-au terminat.
 */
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

/**
 * Modifică datele din cache local, fără cerere la server. Folosită de `socket.js` când serverul
 * anunță o schimbare (ex. „s-a creat programarea X”): o adăugăm direct în listă.
 *
 * @param {(key: string) => boolean} predicate Ce chei să modifice.
 * @param {(data: any) => any} updater Primește datele vechi și întoarce datele noi (fără să le modifice pe cele vechi).
 */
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

/**
 * Golește tot cache-ul. Chemată la logout sau când se schimbă utilizatorul ori căminul activ,
 * ca datele unei persoane să nu apară la alta.
 */
export function clearAll() {
  entries.clear();
}
