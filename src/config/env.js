/**
 * @fileoverview Configurația panoului, citită din variabilele de mediu Vite (`.env`, prefix `VITE_`).
 *
 * În producție panoul stă pe `admin.spalatorie.osfiir.ro`, iar API-ul pe `spalatorie.osfiir.ro`.
 * `VITE_API_URL=https://spalatorie.osfiir.ro` face ca cererile să meargă la același backend ca aplicația
 * principală, deci browserul trimite același cookie și sesiunea e comună.
 * În dezvoltare `VITE_API_URL` rămâne gol, iar Vite trimite `/api` mai departe la backend (proxy).
 */

const env = import.meta.env ?? {};

/**
 * @param {unknown} value
 * @returns {string} Fără spații și fără `/` la final.
 */
const trimSlash = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\/+$/, '');

/** Adresa backendului; gol = același domeniu ca panoul (în dezvoltare, prin proxy-ul Vite). */
const API_ORIGIN = trimSlash(env.VITE_API_URL);

/** Prefixul endpoint-urilor REST. */
export const API_PREFIX = `${API_ORIGIN}/api/v1`;

/**
 * Adresa conexiunii live (STOMP peste WebSocket). Folosește `ws://`/`wss://` în loc de `http://`/`https://`.
 * Dacă backendul e pe alt domeniu (producție), schimbăm doar schema; altfel folosim domeniul paginii.
 */
export const WS_URL = API_ORIGIN
  ? `${API_ORIGIN.replace(/^http/i, 'ws')}/ws`
  : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

/** Adresa aplicației principale (unde duce „Administrează”). */
export const MAIN_APP_URL = trimSlash(env.VITE_MAIN_APP_URL) || 'http://localhost:5173';
