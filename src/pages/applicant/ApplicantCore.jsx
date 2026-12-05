import { lazy, Suspense } from "react";
import { Navigate, Outlet, Routes, Route, useLocation } from "react-router-dom";

import Layout from "../../components/applicant/Layout";

import { JobsProvider } from "../../context/job-portal/JobsContext";

import "../../styles/applicant.css";
import "../../styles/job-portal.css";
import "../../styles/cv-analysis.css";
import "../../styles/theme.css";
import "../../styles/typography.css";

const Dashboard = lazy(() => import("./Dashboard"));
const Profile = lazy(() => import("./Profile"));
const Settings = lazy(() => import("./Settings"));
const TestSystem = lazy(() => import("../test-system/TestSystem"));
const BrowseJobs = lazy(() => import("../job-portal/BrowseJobs"));
const JobDetails = lazy(() => import("../job-portal/JobDetails"));
const Applications = lazy(() => import("../job-portal/Applications"));
const SavedJobs = lazy(() => import("../job-portal/SavedJobs"));
const Recommendations = lazy(() => import("../job-portal/Recommendations"));
const CVUpload = lazy(() => import("../cv-analysis/Upload"));
const CVReview = lazy(() => import("../cv-analysis/History"));
const CVSettings = lazy(() => import("../cv-analysis/Settings"));

function CVReviewRedirect() {
  const location = useLocation();

  return <Navigate to={`/cv-review${location.search}`} replace />;
}

function JobsRouteGroup() {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
}

function WorkspaceLoader() {
  return <div className="route-loader">Loading...</div>;
}

export default function ApplicantCore({ user, onLogout }) {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <Routes>
        <Route element={<Layout user={user} onLogout={onLogout} />}>
          <Route index element={<Navigate to="/dashboard/" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="leaderboard" element={<Navigate to="/dashboard/" replace />} />
          <Route path="notifications" element={<Navigate to="/dashboard/" replace />} />

          <Route element={<JobsRouteGroup />}>
            <Route path="tests" element={<TestSystem />} />
            <Route path="jobs" element={<BrowseJobs />} />
            <Route path="jobs/:id" element={<JobDetails />} />
            <Route path="applications" element={<Applications />} />
            <Route path="saved-jobs" element={<SavedJobs />} />
            <Route path="recommendations" element={<Recommendations />} />
          </Route>

          <Route path="cv-analysis" element={<Navigate to="/cv-upload" replace />} />
          <Route path="cv-upload" element={<CVUpload />} />
          <Route path="cv-analysis-result" element={<CVReviewRedirect />} />
          <Route path="cv-review" element={<CVReview />} />
          <Route path="cv-settings" element={<CVSettings />} />
          <Route path="*" element={<Navigate to="/dashboard/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
