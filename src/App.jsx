import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute";
import { useAuth } from "./auth/useAuth";

const Auth = lazy(() => import("./auth/Auth"));
const ApplicantCore = lazy(() => import("./pages/applicant/ApplicantCore"));
const RecruiterPanel = lazy(() => import("./pages/recruiter/RecruiterPanel"));

function RouteLoader() {
  return <div className="route-loader">Loading...</div>;
}

function ApplicantWorkspace() {
  const { logout, user } = useAuth();

  return <ApplicantCore user={user} onLogout={logout} />;
}

function RecruiterWorkspace() {
  const { logout, user } = useAuth();

  return <RecruiterPanel user={user} onLogout={logout} />;
}

export default function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route path="/" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />

        <Route element={<ProtectedRoute allowedViews={["recruiter"]} />}>
          <Route path="/recruiter/*" element={<RecruiterWorkspace />} />
        </Route>

        <Route element={<ProtectedRoute allowedViews={["applicant"]} />}>
          <Route path="/*" element={<ApplicantWorkspace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
