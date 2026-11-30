import axios from "axios";

const AXIOS = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export default AXIOS;
