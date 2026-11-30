import axios from "axios";

const AXIOS = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/v1`,
  headers: {
    "Content-Type": "application/json",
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
    if (!error.response) throw { status: 0 };

    const status = error.response.status;
    data = error.response.data;
    if (!data?.responseStatus) {
      if (status === 401 || status === 403) unauthorizedListeners.forEach((fn) => fn());
      throw { status };
    }
  }

  if (data.responseStatus !== "OK") {
    throw { code: data.responseStatus, details: data.body };
  }
  return data.body;
}

export default AXIOS;
