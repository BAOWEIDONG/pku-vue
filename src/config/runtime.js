function numberEnv(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const env = import.meta.env || {};

export const runtimeConfig = Object.freeze({
  apiMode: String(env.VITE_API_MODE || "demo").toLowerCase() === "api" ? "api" : "demo",
  apiBaseUrl: String(env.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, ""),
  authMode: String(env.VITE_AUTH_MODE || "cookie").toLowerCase() === "bearer"
    ? "bearer"
    : "cookie",
  timeoutMs: numberEnv(env.VITE_API_TIMEOUT_MS, 15000),
  clientVersion: String(env.VITE_CLIENT_VERSION || "20261127-1"),
  amapKey: String(env.VITE_AMAP_KEY || "").trim(),
  csrfHeaderName: "X-XSRF-TOKEN",
  csrfCookieName: "XSRF-TOKEN",
  tokenStorageKey: "pku_vue_api_token"
});

export function isApiMode() {
  return runtimeConfig.apiMode === "api";
}

export function isDemoMode() {
  return runtimeConfig.apiMode === "demo";
}
