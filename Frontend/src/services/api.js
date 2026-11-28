import axios from "axios";

const rawUrl =
  import.meta.env.VITE_BACKEND_URL ||
  "https://event-sphere-project-ecru.vercel.app";

const cleanUrl = rawUrl.replace(/\/+$/, "").replace(/\/api$/, "");

const API = axios.create({
  baseURL: `${cleanUrl}/api`,
});

API.interceptors.request.use((config) => {
  const saved = sessionStorage.getItem("userInfo");
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && parsed.token) {
      config.headers.Authorization = "Bearer " + parsed.token;
    }
  }
  return config;
});

export default API;