import axios from "axios";
import { clearAuthTokens, getAccessToken, getRefreshToken } from "./auth.js";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
    baseURL: API_URL,
});

let refreshRequest;

api.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const request = error.config;
        if (
            error.response?.status !== 401
            || !request
            || request._retry
            || request.url?.includes("/api/auth/refresh/")
        ) {
            return Promise.reject(error);
        }

        request._retry = true;
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
            clearAuthTokens();
            if (window.location.pathname !== "/login") {
                window.location.assign("/login");
            }
            return Promise.reject(error);
        }

        try {
            refreshRequest ||= axios.post(`${API_URL}/api/auth/refresh/`, {
                refresh: refreshToken,
            });
            const response = await refreshRequest;
            const accessToken = response.data.access;
            localStorage.setItem("accessToken", accessToken);
            if (response.data.refresh) {
                localStorage.setItem("refreshToken", response.data.refresh);
            }
            request.headers.Authorization = `Bearer ${accessToken}`;
            return api(request);
        } catch (refreshError) {
            clearAuthTokens();
            if (window.location.pathname !== "/login") {
                window.location.assign("/login");
            }
            return Promise.reject(refreshError);
        } finally {
            refreshRequest = undefined;
        }
    },
);

export default api;
