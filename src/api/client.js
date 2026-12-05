export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://nexhire-wohr.onrender.com/api/v1"
).replace(/\/+$/, "");

const DEFAULT_REQUEST_TIMEOUT_MS = 60000;
const REQUEST_TIMEOUT_MESSAGE =
  "The server is taking too long to respond. Please try again in a moment.";
const NETWORK_ERROR_MESSAGE =
  "Could not reach the server. Please check that the backend is running and try again.";
const DEMO_ACCESS_PREFIX = "demo-access-";

let refreshPromise = null;

const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
};

const createClientError = (message, details = {}) => {
  const error = new Error(message);
  error.status = 0;
  Object.assign(error, details);
  return error;
};

async function fetchWithTimeout(url, init = {}, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  const canAbort = typeof AbortController !== "undefined";
  const shouldTimeout =
    canAbort && typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0;
  const controller = canAbort ? new AbortController() : null;
  const externalSignal = init.signal;
  let timeoutId;
  let externalAbortHandler;

  if (controller && externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalAbortHandler = () => controller.abort();
      externalSignal.addEventListener("abort", externalAbortHandler, { once: true });
    }
  }

  if (controller && shouldTimeout) {
    timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  }

  try {
    return await fetch(url, {
      ...init,
      signal: controller?.signal || externalSignal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw createClientError(REQUEST_TIMEOUT_MESSAGE, {
        code: "REQUEST_TIMEOUT",
        timeoutMs,
        cause: error,
      });
    }

    throw createClientError(NETWORK_ERROR_MESSAGE, {
      code: "NETWORK_ERROR",
      cause: error,
    });
  } finally {
    if (timeoutId) window.clearTimeout(timeoutId);
    if (externalSignal && externalAbortHandler) {
      externalSignal.removeEventListener("abort", externalAbortHandler);
    }
  }
}

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem("refreshToken");

  if (!refreshToken) {
    throw new Error("Missing refresh token.");
  }

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/auth/refresh/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    },
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.detail || data?.message || "Session refresh failed.");
  }

  const accessToken = data?.access || data?.access_token;
  const nextRefreshToken = data?.refresh || data?.refresh_token;

  if (!accessToken) {
    throw new Error("Session refresh did not return an access token.");
  }

  localStorage.setItem("accessToken", accessToken);
  if (nextRefreshToken) localStorage.setItem("refreshToken", nextRefreshToken);

  return accessToken;
}

function getRefreshPromise() {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function fetchApi(endpoint, options = {}) {
  const accessToken = localStorage.getItem("accessToken");
  if (accessToken?.startsWith(DEMO_ACCESS_PREFIX)) {
    throw createClientError("Demo mode is using local sample data.", {
      code: "DEMO_MODE",
    });
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  return fetchWithTimeout(
    `${API_BASE_URL}${endpoint}`,
    {
      method: options.method || "GET",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
      body: options.body
        ? isFormData
          ? options.body
          : JSON.stringify(options.body)
        : undefined,
      signal: options.signal,
    },
    options.timeoutMs,
  );
}

async function parseResponse(response) {
  const data =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const validationMessage =
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      !data.detail &&
      !data.message &&
      !data.error
        ? Object.entries(data)
            .map(([field, value]) => {
              const label = field.replace(/_/g, " ");
              const messages = Array.isArray(value) ? value : [value];
              return `${label}: ${messages.join(" ")}`;
            })
            .join(" ")
        : null;
    const message =
      data?.detail ||
      data?.message ||
      data?.error ||
      validationMessage ||
      (data ? JSON.stringify(data) : null) ||
      `Request failed (${response.status})`;

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function apiRequest(endpoint, options = {}) {
  const response = await fetchApi(endpoint, options);

  if (
    response.status === 401 &&
    !options.skipAuthRefresh &&
    localStorage.getItem("refreshToken") &&
    endpoint !== "/auth/refresh/"
  ) {
    try {
      await getRefreshPromise();
      return parseResponse(await fetchApi(endpoint, options));
    } catch (error) {
      clearAuthStorage();
      window.dispatchEvent(new Event("nexhire:auth-expired"));
      throw error;
    }
  }

  return parseResponse(response);
}

export const unwrapList = (data) =>
  Array.isArray(data) ? data : data?.results ?? [];

export function qs(params = {}) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );

  return entries.length
    ? `?${new URLSearchParams(Object.fromEntries(entries)).toString()}`
    : "";
}
