import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error("VITE_API_URL must be configured for production builds");
}

if (import.meta.env.PROD && configuredApiUrl) {
  let parsedApiUrl;
  try {
    parsedApiUrl = new URL(configuredApiUrl);
  } catch {
    throw new Error("VITE_API_URL must be an absolute HTTPS backend URL in production");
  }

  if (
    parsedApiUrl.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(parsedApiUrl.hostname)
  ) {
    throw new Error("VITE_API_URL must point to a deployed HTTPS backend in production");
  }
}

const apiRoot = configuredApiUrl || "http://localhost:5000";
const normalizedRoot = apiRoot.replace(/\/+$/, "").replace(/\/api$/i, "");

const API = axios.create({
  baseURL: `${normalizedRoot}/api`,
  headers: {
    "Content-Type": "application/json"
  }
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default API;
