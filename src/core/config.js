const env = import.meta.env ?? {};

const trimSlash = (value) => String(value ?? '').trim().replace(/\/+$/, '');

export const IS_DEV = Boolean(env.DEV);

export const API_ORIGIN = trimSlash(env.VITE_API_URL);

export const API_PREFIX = `${API_ORIGIN}/api/v1`;

const wsOrigin = () => {
  if (API_ORIGIN) return API_ORIGIN.replace(/^http/i, 'ws');
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${window.location.host}`;
};

export const WS_URL = `${wsOrigin()}/ws`;

export const SUPERADMIN_URL = trimSlash(env.VITE_SUPERADMIN_URL) || 'http://localhost:5174';

export const CAMINE = [
  ...Array.from({ length: 27 }, (_, i) => `P${i + 1}`),
  'LEU1',
  'LEU2',
];

const envCamin = String(env.VITE_CAMIN_NAME ?? '').trim().toUpperCase();

export const DEFAULT_CAMIN = CAMINE.includes(envCamin) ? envCamin : '';

export const DORM_SELECT_URL = env.VITE_DORM_SELECT_URL ?? '';

export const GMAIL_LIMIT_HINT =
  'Gmail trimite maxim ~100 de destinatari pe mesaj și ~500 pe zi (Google Workspace: ~2000 pe zi). Peste limită, emailurile către studenți nu mai pleacă până a doua zi.';
