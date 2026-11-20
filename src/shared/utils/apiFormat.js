import { format } from 'date-fns';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isIsoDate = (value) => ISO_DATE_RE.test(String(value));

export const toApiDate = (date) => format(date, 'dd/MM/yyyy');

export const isoToApiDate = (value) => {
  const [y, m, d] = String(value).split('-');
  return `${d}/${m}/${y}`;
};

export const parseApiDate = (value) => {
  const [d, m, y] = String(value ?? '').split('/').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const timeToMinutes = (value) => {
  const [h = 0, m = 0, s = 0] = String(value ?? '').split(':').map(Number);
  if (h === 23 && m === 59 && s === 59) return 24 * 60;
  return h * 60 + m;
};

export const minutesToTime = (minutes) => {
  if (minutes >= 24 * 60) return '23:59:59';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
};

export const dateToTime = (date) => minutesToTime(date.getHours() * 60 + date.getMinutes());

export const atMinutes = (day, minutes) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);

export const toApiRange = ({ start, end }) => ({ startTime: dateToTime(start), endTime: dateToTime(end) });

export const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase();
