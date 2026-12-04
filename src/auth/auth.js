const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

let activeRefresh = null;

export function getAccessToken() {
    return localStorage.getItem("accessToken");
}

export function getRefreshToken() {
    return localStorage.getItem("refreshToken");
}

export function clearAuthTokens() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
    window.dispatchEvent(new Event("lendora:auth-cleared"));
}

async function sendLogoutRequest(accessToken, refreshToken) {
    return fetch(`${API_URL}/api/auth/logout/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ refresh: refreshToken }),
    });
}

export async function logout() {
    const refreshToken = getRefreshToken();

    if (refreshToken) {
        try {
            let response = await sendLogoutRequest(getAccessToken(), refreshToken);
            if (response.status === 401) {
                const nextAccessToken = await refreshAccessToken();
                const nextRefreshToken = getRefreshToken();
                if (nextAccessToken && nextRefreshToken) {
                    await sendLogoutRequest(nextAccessToken, nextRefreshToken);
                }
            }
        } catch {
            // Ignore network errors while clearing local session state.
        }
    }

    clearAuthTokens();
}

export async function refreshAccessToken() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;

    if (!activeRefresh) {
        activeRefresh = (async () => {
            try {
                const response = await fetch(`${API_URL}/api/auth/refresh/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ refresh: refreshToken }),
                });

                if (!response.ok) {
                    clearAuthTokens();
                    return null;
                }

                const data = await response.json();
                localStorage.setItem("accessToken", data.access);
                if (data.refresh) {
                    localStorage.setItem("refreshToken", data.refresh);
                }
                return data.access;
            } catch {
                clearAuthTokens();
                return null;
            } finally {
                activeRefresh = null;
            }
        })();
    }

    return activeRefresh;
}

export async function authFetch(path, options = {}) {
    let accessToken = getAccessToken();

    async function send(token) {
        return fetch(`${API_URL}${path}`, {
            ...options,
            headers: {
                ...options.headers,
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        });
    }

    let response = await send(accessToken);
    if (response.status === 401) {
        accessToken = await refreshAccessToken();
        if (!accessToken) return response;
        response = await send(accessToken);
    }
    return response;
}
