import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import { AppProvider } from '../../context/AppContext'
import Layout from '../../components/recruiter/Layout'

import '../../styles/recruiter.css'
import '../../styles/typography.css'

const Dashboard = lazy(() => import('./Dashboard'))
const JobPostings = lazy(() => import('./JobPostings'))
const Applicants = lazy(() => import('./Applicants'))
const ApplicantDetail = lazy(() => import('./ApplicantDetail'))
const AIRankings = lazy(() => import('./AIRankings'))
const Analytics = lazy(() => import('./Analytics'))
const Profile = lazy(() => import('./Profile'))

function RecruiterDataRoutes() {
  return (
    <AppProvider>
      <Outlet />
    </AppProvider>
  )
}

function WorkspaceLoader() {
  return <div className="route-loader">Loading...</div>
}

export default function RecruiterPanel({ user, onLogout }) {
  return (
    <div className="recruiter-panel">
      <Suspense fallback={<WorkspaceLoader />}>
        <Routes>
          <Route element={<Layout user={user} onLogout={onLogout} />}>
            <Route element={<RecruiterDataRoutes />}>
              <Route index element={<Dashboard />} />
              <Route path="jobs" element={<JobPostings />} />
              <Route path="applicants" element={<Applicants />} />
              <Route path="applicants/:applicantId" element={<ApplicantDetail />} />
              <Route path="rankings" element={<AIRankings />} />
              <Route path="analytics" element={<Analytics />} />
            </Route>
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/recruiter/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </div>
  )
}
