import axios from 'axios';
import { ApiError, STATUS_BY_CODE } from '@rares/api/errors';

const AXIOS = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

const unauthorizedListeners = new Set();

export const onUnauthorized = (fn) => {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
};

export async function send(request) {
  let data;
  try {
    const response = await request;
    data = response.data;
  } catch (error) {
    if (!error.response) throw new ApiError(0, 'NETWORK');

    const status = error.response.status;
    data = error.response.data;
    if (!data?.responseStatus) {
      if (status === 401 || status === 403) unauthorizedListeners.forEach((fn) => fn());
      throw new ApiError(status, `HTTP_${status}`);
    }
  }

  if (!data?.responseStatus) return null;

  if (data.responseStatus !== 'OK') {
    const code = data.responseStatus;
    throw new ApiError(STATUS_BY_CODE[code] ?? 400, code, data.body);
  }
  return data.body;
}

export default AXIOS;
