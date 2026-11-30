import axios from "axios";

const AXIOS = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export async function send(request) {
  let data;
  try {
    const response = await request;
    data = response.data;
  } catch (error) {
    if (!error.response) throw error;
    data = error.response.data;
    if (!data.responseStatus) throw { status: error.response.status };
  }

  if (data.responseStatus !== "OK") {
    throw { code: data.responseStatus, details: data.body };
  }
  return data.body;
}

export default AXIOS;
