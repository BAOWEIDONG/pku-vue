import { runtimeConfig } from "@/config/runtime";

export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "ApiError";
    this.status = options.status || 0;
    this.code = options.code || "API_ERROR";
    this.requestId = options.requestId || "";
    this.details = options.details || null;
  }
}

let unauthorizedHandler = null;
let csrfPromise = null;

const userAgent = String(
  (typeof navigator !== "undefined" && navigator.userAgent) || ""
);
const wechatVersion =
  /MicroMessenger\/([\d.]+)/i.exec(userAgent)?.[1] || "";

function createRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${runtimeConfig.apiBaseUrl}/${String(path || "").replace(/^\/+/, "")}`;
}

function readCookie(name) {
  const prefix = `${name}=`;
  return String(document.cookie || "")
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
    ?.slice(prefix.length) || "";
}

function readToken() {
  if (runtimeConfig.authMode !== "bearer") return "";
  try {
    return localStorage.getItem(runtimeConfig.tokenStorageKey) || "";
  } catch {
    return "";
  }
}

export function setAccessToken(token) {
  if (runtimeConfig.authMode !== "bearer") return;
  try {
    if (token) localStorage.setItem(runtimeConfig.tokenStorageKey, String(token));
    else localStorage.removeItem(runtimeConfig.tokenStorageKey);
  } catch {
    // Ignore storage restrictions in WeChat private mode.
  }
}

export function onUnauthorized(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export function buildPath(template, params = {}) {
  return String(template || "").replace(/:([A-Za-z0-9_]+)/g, (match, key) => {
    if (!Object.prototype.hasOwnProperty.call(params, key)) {
      throw new ApiError(`接口路径缺少参数：${key}`, {
        code: "MISSING_PATH_PARAM"
      });
    }
    return encodeURIComponent(params[key]);
  });
}

export function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value == null || value === "") return;
    if (Array.isArray(value)) {
      value.filter(Boolean).forEach((item) => query.append(key, String(item)));
      return;
    }
    query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

async function ensureCsrf(force = false) {
  if (runtimeConfig.authMode !== "cookie") return "";
  const cookieToken = readCookie(runtimeConfig.csrfCookieName);
  if (cookieToken && !force) return decodeURIComponent(cookieToken);
  if (csrfPromise && !force) return csrfPromise;
  csrfPromise = request("/auth/csrf", {
    method: "GET",
    skipCsrf: true,
    timeoutMs: runtimeConfig.timeoutMs
  }).finally(() => {
    csrfPromise = null;
  });
  const response = await csrfPromise;
  return String(response?.token || readCookie(runtimeConfig.csrfCookieName) || "");
}

export async function request(path, options = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs || runtimeConfig.timeoutMs);
  const externalSignal = options.signal;
  const relayAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", relayAbort, { once: true });
  }

  const method = String(
    options.method || (options.body == null ? "GET" : "POST")
  ).toUpperCase();
  const mutating = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers({
    Accept: "application/json",
    "X-Request-Id": createRequestId(),
    "X-Client-Version": runtimeConfig.clientVersion,
    "X-Client-Platform": /MicroMessenger/i.test(userAgent)
      ? "wechat"
      : "browser",
    ...(wechatVersion ? { "X-WeChat-Version": wechatVersion } : {}),
    ...(options.headers || {})
  });

  try {
    if (mutating && runtimeConfig.authMode === "cookie" && !options.skipCsrf) {
      const csrf = await ensureCsrf();
      if (csrf) headers.set(runtimeConfig.csrfHeaderName, csrf);
    }
    const token = readToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let body = options.body;
    if (body != null && !(body instanceof FormData) && typeof body !== "string") {
      headers.set("Content-Type", "application/json; charset=utf-8");
      body = JSON.stringify(body);
    }

    const response = await fetch(resolveUrl(path), {
      method,
      headers,
      body,
      credentials:
        runtimeConfig.authMode === "cookie" ? "include" : "same-origin",
      cache: options.cache || "no-store",
      signal: controller.signal
    });
    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => "");
    const code =
      payload && typeof payload === "object" ? payload.code : undefined;
    const requestId =
      payload?.requestId ||
      response.headers.get("X-Request-Id") ||
      headers.get("X-Request-Id");

    if (
      !response.ok ||
      (code != null && code !== 0 && code !== "0")
    ) {
      const error = new ApiError(
        payload?.message || payload?.errorMessage || `请求失败（HTTP ${response.status}）`,
        {
          status: response.status,
          code: code || `HTTP_${response.status}`,
          requestId,
          details: payload?.details || null
        }
      );
      if (response.status === 401) {
        setAccessToken("");
        if (!options.skipUnauthorized) unauthorizedHandler?.(error);
      }
      if (
        response.status === 403 &&
        mutating &&
        runtimeConfig.authMode === "cookie" &&
        !options.skipCsrf &&
        !options.csrfRetried
      ) {
        await ensureCsrf(true);
        return request(path, { ...options, csrfRetried: true });
      }
      throw error;
    }

    if (
      payload &&
      typeof payload === "object" &&
      Object.prototype.hasOwnProperty.call(payload, "data")
    ) {
      return payload.data;
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const aborted = error?.name === "AbortError";
    throw new ApiError(
      aborted
        ? timedOut
          ? "请求超时，请稍后重试。"
          : "请求已取消。"
        : "网络异常，请检查网络后重试。",
      {
        code: aborted
          ? timedOut
            ? "REQUEST_TIMEOUT"
            : "REQUEST_CANCELLED"
          : "NETWORK_ERROR"
      }
    );
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", relayAbort);
  }
}

export const http = Object.freeze({
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),
  post: (path, body, options = {}) =>
    request(path, { ...options, method: "POST", body }),
  put: (path, body, options = {}) =>
    request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options = {}) =>
    request(path, { ...options, method: "PATCH", body }),
  delete: (path, options = {}) =>
    request(path, { ...options, method: "DELETE" })
});
