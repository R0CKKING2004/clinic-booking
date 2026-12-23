import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";
const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function sendToLogin() {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  window.location.reload();
}

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const url = original?.url || "";
    const skip = url.includes("login/") || url.includes("refresh/") || url.includes("password/");

    if (err.response?.status === 401 && original && !original._retried && !skip && localStorage.getItem("access")) {
      const refresh = localStorage.getItem("refresh");
      if (!refresh) {
        sendToLogin();
        return Promise.reject(err);
      }
      original._retried = true;
      try {
        if (!refreshing) {
          refreshing = axios.post(baseURL + "refresh/", { refresh }).finally(() => {
            refreshing = null;
          });
        }
        const res = await refreshing;
        localStorage.setItem("access", res.data.access);
        if (res.data.refresh) localStorage.setItem("refresh", res.data.refresh);
        return api(original);
      } catch (e) {
        sendToLogin();
        return Promise.reject(err);
      }
    }
    return Promise.reject(err);
  }
);

export default api;
