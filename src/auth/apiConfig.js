const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const developmentApiUrl = "http://localhost:8000";
const apiUrl = configuredApiUrl || developmentApiUrl;

let parsedApiUrl;
try {
    parsedApiUrl = new URL(apiUrl);
} catch {
    throw new Error("VITE_API_URL must be an absolute API origin.");
}

const isLoopbackHost = (
    parsedApiUrl.hostname === "localhost"
    || parsedApiUrl.hostname.endsWith(".localhost")
    || parsedApiUrl.hostname === "127.0.0.1"
    || parsedApiUrl.hostname === "[::1]"
);
const isOriginOnly = parsedApiUrl.pathname === "/" && !parsedApiUrl.search && !parsedApiUrl.hash;

if (
    !["http:", "https:"].includes(parsedApiUrl.protocol)
    || parsedApiUrl.username
    || parsedApiUrl.password
    || !isOriginOnly
) {
    throw new Error("VITE_API_URL must be a credential-free HTTP(S) origin without a path.");
}

if (import.meta.env.PROD && (!configuredApiUrl || parsedApiUrl.protocol !== "https:" || isLoopbackHost)) {
    throw new Error("Production builds require VITE_API_URL to be a public HTTPS API origin.");
}

export const API_URL = parsedApiUrl.origin;

export function resolveMediaUrl(url) {
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}