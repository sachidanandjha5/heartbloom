import axios from "axios";

const configuredBase = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: configuredBase,
  withCredentials: true,
  timeout: 12000,
  headers: { "Content-Type": "application/json" },
});

let onUnauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const reqUrl = err?.config?.url || "";
    const isAuthAttempt = reqUrl.includes("/auth/login") || reqUrl.includes("/auth/register") || reqUrl.includes("/auth/me");
    if (err?.response?.status === 401 && !isAuthAttempt && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    return Promise.reject(err);
  }
);

export function extractErrorMessage(err, fallback = "Something went wrong.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && !Array.isArray(detail) && detail.message) return detail.message;
  if (Array.isArray(detail)) return detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  if (err?.message) return err.message;
  return fallback;
}

export const authApi = {
  register: (payload) => apiClient.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) => apiClient.post("/api/auth/login", payload).then((r) => r.data),
  logout: () => apiClient.post("/api/auth/logout").then((r) => r.data),
  getMe: () => apiClient.get("/api/auth/me").then((r) => r.data),
};

export const predictionApi = {
  runPrediction: (payload) => apiClient.post("/api/predict", payload).then((r) => r.data),
  list: () => apiClient.get("/api/predictions").then((r) => r.data),
  getById: (id) => apiClient.get(`/api/predictions/${id}`).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/predictions/${id}`).then((r) => r.data),
};

export const profileApi = {
  get: () => apiClient.get("/api/profile").then((r) => r.data),
  update: (payload) => apiClient.put("/api/profile", payload).then((r) => r.data),
};
