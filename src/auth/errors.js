export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
    const data = error?.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    if (data && typeof data === "object") {
        const firstError = Object.values(data).flat(Infinity).find((value) => typeof value === "string");
        if (firstError) return firstError;
    }
    return error?.message || fallback;
}

export async function readJsonSafely(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        return null;
    }
    try {
        return await response.json();
    } catch {
        return null;
    }
}
