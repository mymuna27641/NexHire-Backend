import { useCallback, useEffect, useMemo, useState } from "react";
import { logoutUser } from "./authApi";
import { AuthContext } from "./AuthContextBase";
import { isDemoToken } from "./demoAuth";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("accessToken"));
  const [user, setUser] = useState(readStoredUser);

  const clearSession = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(({ accessToken, refreshToken, user: nextUser }) => {
    localStorage.setItem("accessToken", accessToken);
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
    if (nextUser) localStorage.setItem("user", JSON.stringify(nextUser));

    setToken(accessToken);
    setUser(nextUser || null);
  }, []);

  const setCurrentUser = useCallback((nextUser) => {
    if (!nextUser) return;

    localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    const accessToken = localStorage.getItem("accessToken");

    clearSession();

    try {
      if (refreshToken && !isDemoToken(refreshToken) && !isDemoToken(accessToken)) {
        await logoutUser(refreshToken, accessToken);
      }
    } catch (error) {
      console.error("Logout failed:", error.message);
    }
  }, [clearSession]);

  useEffect(() => {
    const handleAuthExpired = () => {
      clearSession();
    };

    window.addEventListener("nexhire:auth-expired", handleAuthExpired);

    return () => {
      window.removeEventListener("nexhire:auth-expired", handleAuthExpired);
    };
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      clearSession,
      setCurrentUser,
    }),
    [token, user, login, logout, clearSession, setCurrentUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
