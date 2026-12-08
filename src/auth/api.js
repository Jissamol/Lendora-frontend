import axios from "axios";
import { clearAuthTokens, getAccessToken, getRefreshToken, refreshAccessToken } from "./auth.js";
import { API_URL, resolveMediaUrl } from "./apiConfig.js";

export { API_URL, resolveMediaUrl };

const api = axios.create({
    baseURL: API_URL,
});

function isPublicRoute(pathname) {
    return (
        pathname === "/"
        || pathname === "/login"
        || pathname === "/signup"
        || pathname === "/register"
        || pathname === "/verify-email"
        || pathname === "/resend-verification"
        || pathname === "/forgot-password"
        || pathname === "/reset-password"
        || pathname === "/resources"
        || pathname === "/community"
        || /^\/resources\/\d+$/.test(pathname)
        || /^\/profiles\/\d+$/.test(pathname)
    );
}

api.interceptors.request.use((config) => {
    if (config._skipAuth) {
        return config;
    }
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
            if (isPublicRoute(window.location.pathname) && request.method?.toLowerCase() === "get") {
                delete request.headers?.Authorization;
                request._skipAuth = true;
                return api(request);
            }
            if (window.location.pathname !== "/login") {
                window.location.assign("/login");
            }
            return Promise.reject(error);
        }

        const accessToken = await refreshAccessToken();
        if (accessToken) {
            request.headers.Authorization = `Bearer ${accessToken}`;
            return api(request);
        }

        clearAuthTokens();
        if (isPublicRoute(window.location.pathname) && request.method?.toLowerCase() === "get") {
            delete request.headers?.Authorization;
            request._skipAuth = true;
            return api(request);
        }
        if (window.location.pathname !== "/login") {
            window.location.assign("/login");
        }
        return Promise.reject(error);
    },
);

export default api;
