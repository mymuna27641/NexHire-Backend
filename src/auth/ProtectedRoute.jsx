import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";
import { getHomePathForRole, getViewForRole, VIEW_PATHS } from "./roles";

export default function ProtectedRoute({ allowedViews = [] }) {
  const { isAuthenticated, user, clearSession } = useAuth();
  const location = useLocation();
  const currentView = getViewForRole(user?.role);
  const homePath = getHomePathForRole(user?.role);

  useEffect(() => {
    if (isAuthenticated && !currentView) {
      clearSession();
    }
  }, [isAuthenticated, currentView, clearSession]);

  if (!isAuthenticated) {
    return <Navigate to={VIEW_PATHS.login} replace state={{ from: location }} />;
  }

  if (!currentView) {
    return <Navigate to={VIEW_PATHS.login} replace />;
  }

  if (allowedViews.length > 0 && !allowedViews.includes(currentView)) {
    return <Navigate to={homePath || VIEW_PATHS.login} replace />;
  }

  return <Outlet />;
}
