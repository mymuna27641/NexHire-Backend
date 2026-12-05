import { apiRequest } from "../api/client";

const AUTH_REQUEST_TIMEOUT_MS = 25000;

// POST /auth/login/
export function loginUser(credentials) {
  return apiRequest("/auth/login/", {
    method: "POST",
    body: credentials,
    timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
  });
}

// POST /auth/register/
export function registerUser(userData) {
  return apiRequest("/auth/register/", {
    method: "POST",
    body: userData,
    timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
  });
}

// GET /auth/me/
export function getCurrentUser() {
  return apiRequest("/auth/me/", {
    method: "GET",
    timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
  });
}

// PUT /auth/me/
export function updateCurrentUser(userData) {
  return apiRequest("/auth/me/", {
    method: "PUT",
    body: userData,
  });
}

// POST /auth/refresh/
export function refreshAccessToken() {
  const refreshToken = localStorage.getItem("refreshToken");

  return apiRequest("/auth/refresh/", {
    method: "POST",
    body: {
      refresh: refreshToken,
    },
    skipAuthRefresh: true,
  });
}

// POST /auth/logout/
export async function logoutUser(refreshTokenOverride, accessTokenOverride) {
  const refreshToken = refreshTokenOverride || localStorage.getItem("refreshToken");

  const data = await apiRequest("/auth/logout/", {
    method: "POST",
    body: {
      refresh: refreshToken,
    },
    headers: accessTokenOverride
      ? {
          Authorization: `Bearer ${accessTokenOverride}`,
        }
      : undefined,
    skipAuthRefresh: true,
  });

  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  return data;
}
